"use client";

// 홍보 대상 > 명단 가져오기
// 1) CSV 파일: 통신판매사업자·박람회 참가사·협회 회원사 명단 등. 열을 골라 걸러서 한꺼번에 넣습니다.
// 2) 공고 PDF·붙여 넣은 글: 정부지원사업 선정 결과처럼 표가 문서에 들어 있는 경우 Claude가 기업을 뽑습니다.
import { useMemo, useState } from "react";
import { api, errorText } from "@/lib/api";
import type { Group } from "@/lib/outreach";

type Row = { name: string; phone?: string; email?: string; website?: string; address?: string; evidence?: string };
type Field = "name" | "phone" | "email" | "website" | "address";
const FIELDS: { key: Field; label: string; hints: RegExp }[] = [
  { key: "name", label: "이름", hints: /상호|업체명|기업명|회사명|기관명|병원명|사업장명|법인명|브랜드|name|company/i },
  { key: "phone", label: "전화", hints: /전화|연락처|tel|phone/i },
  { key: "email", label: "메일", hints: /전자우편|이메일|메일|e-?mail/i },
  { key: "website", label: "홈페이지", hints: /홈페이지|도메인|웹사이트|url|site|homepage/i },
  { key: "address", label: "주소", hints: /주소|소재지|address/i },
];

// 따옴표·줄바꿈을 지원하는 CSV 읽기
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const delim = (text.split("\n")[0].match(/\t/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? "\t" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

// 공공데이터 CSV는 대부분 EUC-KR(CP949)입니다. UTF-8로 안 읽히면 EUC-KR로 읽습니다.
async function readText(file: File) {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("euc-kr").decode(buf);
  }
}

const toB64 = (buf: ArrayBuffer) => {
  let s = "";
  const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

async function importAll(groupId: string, rows: Row[], source: string, onProgress: (n: number) => void) {
  let added = 0;
  let skipped = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const r = await api<{ added: number; skipped: number }>(`/outreach/groups/${groupId}/import`, {
      method: "POST",
      body: { rows: rows.slice(i, i + 200), source },
    });
    added += r.added;
    skipped += r.skipped;
    onProgress(Math.min(i + 200, rows.length));
  }
  return { added, skipped };
}

export default function OutreachImport({ group, onDone }: { group: Group; onDone: (msg: string) => void }) {
  const [tab, setTab] = useState<"csv" | "doc">("csv");
  return (
    <div className="card form ot-import">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "csv"} onClick={() => setTab("csv")}>
          CSV 명단 파일
        </button>
        <button role="tab" aria-selected={tab === "doc"} onClick={() => setTab("doc")}>
          공고 PDF·붙여 넣기
        </button>
      </div>
      {tab === "csv" ? <CsvImport group={group} onDone={onDone} /> : <DocImport group={group} onDone={onDone} />}
    </div>
  );
}

function CsvImport({ group, onDone }: { group: Group; onDone: (msg: string) => void }) {
  const [file, setFile] = useState("");
  const [head, setHead] = useState<string[]>([]);
  const [data, setData] = useState<string[][]>([]);
  const [map, setMap] = useState<Record<Field, number>>({ name: -1, phone: -1, email: -1, website: -1, address: -1 });
  const [info, setInfo] = useState<number[]>([]);
  const [filterCol, setFilterCol] = useState(-1);
  const [filterText, setFilterText] = useState("");
  const [addrText, setAddrText] = useState("");
  const [statusCol, setStatusCol] = useState(-1);
  const [onlySite, setOnlySite] = useState(false);
  const [onlyMail, setOnlyMail] = useState(false);
  const [max, setMax] = useState(200);
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function load(f: File) {
    setErr("");
    const rows = parseCsv(await readText(f));
    if (rows.length < 2) return setErr("CSV에서 줄을 읽지 못했습니다. 첫 줄이 제목 줄인 CSV(쉼표 구분)로 저장해 주세요.");
    const h = rows[0];
    setHead(h);
    setData(rows.slice(1));
    const m = { name: -1, phone: -1, email: -1, website: -1, address: -1 } as Record<Field, number>;
    for (const fl of FIELDS) m[fl.key] = h.findIndex((x) => fl.hints.test(x));
    setMap(m);
    setStatusCol(h.findIndex((x) => /상태/.test(x)));
    setInfo(
      h
        .map((x, i) => (/품목|업종|업태|분야|사업명|선정|신고일자|구분/.test(x) ? i : -1))
        .filter((i) => i >= 0)
        .slice(0, 2),
    );
    setFile(f.name);
    setSource(f.name.replace(/\.[^.]+$/, ""));
  }

  const rows = useMemo(() => {
    if (map.name < 0) return [];
    const words = filterText
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const addrs = addrText
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const at = (r: string[], i: number) => (i >= 0 ? r[i] || "" : "");
    const out: Row[] = [];
    for (const r of data) {
      const name = at(r, map.name);
      if (!name) continue;
      if (words.length && filterCol >= 0 && !words.some((w) => at(r, filterCol).includes(w))) continue;
      if (words.length && filterCol < 0 && !words.some((w) => r.join(" ").includes(w))) continue;
      if (addrs.length && !addrs.some((w) => at(r, map.address).includes(w))) continue;
      if (statusCol >= 0 && /폐업|취소|말소|휴업|직권/.test(at(r, statusCol))) continue;
      const website = at(r, map.website);
      const email = at(r, map.email);
      if (onlySite && !website) continue;
      if (onlyMail && !/@/.test(email)) continue;
      out.push({
        name,
        phone: at(r, map.phone),
        email: /@/.test(email) ? email : "",
        website,
        address: at(r, map.address),
        evidence: [source, ...info.map((i) => at(r, i) && `${head[i]}: ${at(r, i)}`)].filter(Boolean).join(" · ").slice(0, 300),
      });
    }
    return out;
  }, [data, head, map, info, filterCol, filterText, addrText, statusCol, onlySite, onlyMail, source]);
  const take = rows.slice(0, max);

  async function go() {
    setBusy("0");
    setErr("");
    try {
      const r = await importAll(group.id, take, source || "명단 파일", (n) => setBusy(String(n)));
      onDone(`명단에서 ${r.added}곳을 넣었습니다.${r.skipped ? ` (이미 있는 ${r.skipped}곳 제외)` : ""}`);
      setData([]);
      setHead([]);
      setFile("");
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  const colSelect = (v: number, set: (n: number) => void, none = "없음") => (
    <select value={v} onChange={(e) => set(Number(e.target.value))}>
      <option value={-1}>{none}</option>
      {head.map((h, i) => (
        <option key={i} value={i}>
          {h}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <p className="small muted">
        첫 줄이 제목 줄인 CSV를 올리세요. 엑셀은 &quot;다른 이름으로 저장 → CSV&quot;로 바꾸면 됩니다. 공공데이터 CSV(EUC-KR)도 그대로 읽습니다.
        <br />
        통신판매사업자(온라인 셀러) 명단은 공공데이터포털에서 &quot;통신판매사업자&quot;를 검색해 시도별 CSV를 받으면 됩니다. 폐업·휴업 줄은 자동으로 뺍니다.
      </p>
      <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
      {err && <p className="notice">{err}</p>}
      {head.length > 0 && (
        <>
          <p className="small">
            <strong>{file}</strong> · {data.length.toLocaleString("ko-KR")}줄
          </p>
          <div className="form-2">
            {FIELDS.map((fl) => (
              <label key={fl.key}>
                <span className="small muted">{fl.label} 열</span>
                {colSelect(map[fl.key], (n) => setMap({ ...map, [fl.key]: n }))}
              </label>
            ))}
            <label>
              <span className="small muted">근거에 덧붙일 열 (예: 취급품목)</span>
              {colSelect(info[0] ?? -1, (n) => setInfo(n >= 0 ? [n, ...info.slice(1)] : info.slice(1)))}
            </label>
          </div>
          <div className="form-2">
            <label>
              <span className="small muted">이 열에 이 말이 들어간 줄만 (쉼표로 여러 개)</span>
              <div className="row">
                {colSelect(filterCol, setFilterCol, "모든 열")}
                <input placeholder="예: 화장품, 건강식품" value={filterText} onChange={(e) => setFilterText(e.target.value)} style={{ flex: 1 }} />
              </div>
            </label>
            <label>
              <span className="small muted">주소에 들어갈 말 (쉼표로 여러 개)</span>
              <input placeholder="예: 서울, 성남시, 고양시" value={addrText} onChange={(e) => setAddrText(e.target.value)} />
            </label>
          </div>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={onlySite} onChange={(e) => setOnlySite(e.target.checked)} />
              홈페이지 있는 곳만
            </label>
            <label className="check">
              <input type="checkbox" checked={onlyMail} onChange={(e) => setOnlyMail(e.target.checked)} />
              메일 있는 곳만
            </label>
            <label className="check">
              최대
              <input type="number" min={1} max={2000} value={max} onChange={(e) => setMax(Number(e.target.value))} style={{ width: 80 }} />곳
            </label>
            <label className="check" style={{ flex: 1 }}>
              출처 이름
              <input value={source} onChange={(e) => setSource(e.target.value)} style={{ flex: 1 }} />
            </label>
          </div>
          <p className="small">
            조건에 맞는 곳 <strong>{rows.length.toLocaleString("ko-KR")}</strong>곳 중 {take.length.toLocaleString("ko-KR")}곳을 넣습니다.
            {map.name < 0 && <span className="muted"> 이름 열을 골라 주세요.</span>}
          </p>
          {take.length > 0 && (
            <ul className="small muted ot-import-preview">
              {take.slice(0, 5).map((r, i) => (
                <li key={i}>{[r.name, r.phone, r.email, r.website, r.address].filter(Boolean).join(" · ")}</li>
              ))}
            </ul>
          )}
          <div className="row">
            <button className="btn" disabled={!!busy || !take.length} onClick={go}>
              {busy ? `넣는 중... ${busy}/${take.length}` : `${take.length.toLocaleString("ko-KR")}곳 넣기`}
            </button>
          </div>
        </>
      )}
    </>
  );
}

function DocImport({ group, onDone }: { group: Group; onDone: (msg: string) => void }) {
  const [text, setText] = useState("");
  const [pdf, setPdf] = useState<{ name: string; b64: string } | null>(null);
  const [hint, setHint] = useState("");
  const [found, setFound] = useState<(Row & { on: boolean })[] | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function pick(f: File) {
    setErr("");
    if (f.size > 4 * 1024 * 1024) return setErr("PDF는 4MB 이하만 올릴 수 있습니다. 필요한 쪽만 잘라서 올리거나 표를 복사해 붙여 넣어 주세요.");
    setPdf({ name: f.name, b64: toB64(await f.arrayBuffer()) });
  }
  async function extract() {
    setBusy("extract");
    setErr("");
    try {
      const r = await api<{ places: Row[]; title: string; notes: string }>(`/outreach/groups/${group.id}/extract`, {
        method: "POST",
        body: pdf ? { pdf: pdf.b64, hint } : { text, hint },
      });
      setFound(r.places.map((p) => ({ ...p, on: true })));
      setTitle(r.title || pdf?.name || "공고 명단");
      if (!r.places.length) setErr(r.notes || "문서에서 기업을 찾지 못했습니다.");
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }
  async function go() {
    if (!found) return;
    setBusy("import");
    setErr("");
    try {
      const rows = found.filter((x) => x.on).map(({ on: _, ...r }) => r);
      const r = await importAll(group.id, rows, title, () => {});
      onDone(`"${title}"에서 ${r.added}곳을 넣었습니다.${r.skipped ? ` (이미 있는 ${r.skipped}곳 제외)` : ""}`);
      setFound(null);
      setPdf(null);
      setText("");
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <p className="small muted">
        정부지원사업 선정 결과, 박람회 참가사, 협회 회원사처럼 문서 속 표에 기업이 나열된 경우에 씁니다. PDF를 올리거나 표를 복사해 붙여 넣으면 Claude가 기업
        이름과 문서에 적힌 연락처만 뽑습니다(약 $0.1~0.5). 한글(HWP) 파일은 PDF로 저장해서 올려 주세요.
      </p>
      <input type="file" accept="application/pdf,.pdf" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
      {pdf ? (
        <p className="small">
          {pdf.name}{" "}
          <button className="btn ghost small" onClick={() => setPdf(null)}>
            빼기
          </button>
        </p>
      ) : (
        <textarea rows={6} placeholder="또는 공고 표를 그대로 복사해 붙여 넣으세요" value={text} onChange={(e) => setText(e.target.value)} />
      )}
      <input placeholder="고를 조건 (선택, 예: 서울·경기 소재, 화장품·식품 분야만)" value={hint} onChange={(e) => setHint(e.target.value)} />
      {err && <p className="notice">{err}</p>}
      <div className="row">
        <button className="btn" disabled={!!busy || (!pdf && text.trim().length < 20)} onClick={extract}>
          {busy === "extract" ? "Claude가 읽는 중... (최대 2분)" : "Claude로 기업 뽑기"}
        </button>
      </div>
      {found && found.length > 0 && (
        <>
          <label>
            <span className="small muted">출처 이름</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <p className="small">
            {found.length}곳을 찾았습니다. 넣지 않을 곳은 체크를 빼세요.{" "}
            <button className="btn ghost small" onClick={() => setFound(found.map((x) => ({ ...x, on: !found.every((y) => y.on) })))}>
              전체 선택/해제
            </button>
          </p>
          <div className="ot-import-list">
            {found.map((x, i) => (
              <label key={i} className="check small">
                <input type="checkbox" checked={x.on} onChange={() => setFound(found.map((y, j) => (j === i ? { ...y, on: !y.on } : y)))} />
                <span>
                  <strong>{x.name}</strong> <span className="muted">{[x.evidence, x.website, x.phone, x.email].filter(Boolean).join(" · ")}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="row">
            <button className="btn" disabled={!!busy || !found.some((x) => x.on)} onClick={go}>
              {busy === "import" ? "넣는 중..." : `${found.filter((x) => x.on).length}곳 넣기`}
            </button>
          </div>
        </>
      )}
    </>
  );
}
