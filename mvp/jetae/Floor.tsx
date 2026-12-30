import { useEffect, useMemo, useState } from "react";
import { useStored } from "../shared/store";
import { CCPS, WORKERS, hm, judge, virtualNow, type Action, type Check, type Lang } from "./data";
import { LANGS, T } from "./i18n";
import type { Ctx } from "./App";

const ACTIONS: Record<string, Action[]> = {
  heat: ["reheat", "hold", "discard"],
  cool: ["hold", "discard"],
  wash: ["adjust"],
  fridge: ["adjust", "hold"],
  metal: ["hold"],
};

function useClock() {
  const [t, setT] = useState(virtualNow());
  useEffect(() => {
    const id = setInterval(() => setT(virtualNow()), 20000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export default function Floor({ ctx }: { ctx: Ctx }) {
  const [wid, setWid] = useStored<string | null>("jetae:worker", () => null);
  const [lang, setLang] = useStored<Lang>("jetae:lang", () => "ko");
  const now = useClock();
  const worker = WORKERS.find((w) => w.id === wid);
  const t = T[lang];

  const pending = useMemo(() => ctx.checks.filter((c) => c.status === "pending").sort((a, b) => a.due - b.due), [ctx.checks]);
  const done = ctx.checks.filter((c) => c.status === "done");
  const current = pending.find((c) => c.due <= now + 20);
  const upcoming = pending.filter((c) => c !== current).slice(0, 5);
  const [flash, setFlash] = useState<string | null>(null);

  if (!worker)
    return (
      <div className="max-w-[980px] mx-auto px-6 py-14">
        <div className="flex items-end justify-between">
          <h1 className="text-[34px] font-bold tight">{t.who}</h1>
          <LangPills lang={lang} setLang={setLang} />
        </div>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 gap-3">
          {WORKERS.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                setWid(w.id);
                setLang(w.lang);
              }}
              className="text-left bg-card hair rounded-2xl p-5 hover:shadow-[inset_0_0_0_2px_var(--color-ink)] transition"
            >
              <div className="w-12 h-12 rounded-full bg-line-2 grid place-items-center text-[17px] font-semibold">{w.name.slice(0, 1)}</div>
              <div className="mt-4 text-[19px] font-semibold">{w.name}</div>
              <div className="mt-1 text-[13px] text-ink-3">
                {w.role} · {LANGS.find((l) => l.id === w.lang)!.label}
              </div>
            </button>
          ))}
        </div>
        <p className="mt-6 text-[13px] text-ink-3">이름을 누르면 그 사람의 언어로 화면이 바뀝니다. 비밀번호 없이, 출근 때 한 번만 고르면 됩니다.</p>
      </div>
    );

  const save = (c: Check, patch: Partial<Check>) => {
    ctx.setChecks((p) => p.map((x) => (x.id === c.id ? { ...x, ...patch, status: "done", at: now, by: worker.id } : x)));
    setFlash(c.id);
    setTimeout(() => setFlash(null), 1800);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-6">
      <header className="flex flex-wrap items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-ink text-white grid place-items-center font-semibold">{worker.name.slice(0, 1)}</div>
        <div>
          <div className="text-[17px] font-semibold leading-tight">{worker.name}</div>
          <button onClick={() => setWid(null)} className="text-[12.5px] text-ink-3 underline underline-offset-2">
            {t.change}
          </button>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <LangPills lang={lang} setLang={setLang} />
          <div className="text-[30px] font-semibold num tight">{hm(now)}</div>
        </div>
      </header>

      <div className="mt-6 grid lg:grid-cols-[1fr_340px] gap-5">
        <section>
          {flash && (
            <div className="rise mb-4 rounded-2xl bg-green-soft text-green px-5 py-3 text-[15px] font-semibold flex items-center gap-2">
              <Tick /> {t.savedAs}
            </div>
          )}
          {current ? (
            <CheckCard key={current.id} c={current} now={now} lang={lang} onSave={(p) => save(current, p)} />
          ) : (
            <div className="bg-card hair rounded-3xl p-10 text-center">
              <div className="text-[22px] font-semibold">{t.allDone}</div>
              {upcoming[0] && (
                <div className="mt-2 text-ink-3 text-[15px]">
                  {t.next}: {t.ccp[upcoming[0].kind]} · {hm(upcoming[0].due)}
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <div className="bg-card hair rounded-3xl p-5">
            <div className="label">{t.next}</div>
            <ul className="mt-3 divide-y divide-line-2">
              {upcoming.map((c) => (
                <li key={c.id} className="py-3 flex items-center gap-3">
                  <div className="text-[15px] font-semibold num w-12">{hm(c.due)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14.5px] font-medium truncate">{t.ccp[c.kind]}</div>
                    <div className="text-[12.5px] text-ink-3 truncate">
                      {c.batch} · {c.product}
                    </div>
                  </div>
                  <div className="text-[12.5px] text-ink-3 num">{t.inMin(Math.max(0, c.due - now))}</div>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-card hair rounded-3xl p-5">
            <div className="flex items-baseline justify-between">
              <div className="label">{t.done}</div>
              <div className="text-[22px] font-semibold num">
                {done.length}
                <span className="text-ink-3 text-[15px]"> / {ctx.checks.length}</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-[5px]">
              {ctx.checks
                .slice()
                .sort((a, b) => a.due - b.due)
                .map((c) => (
                  <span
                    key={c.id}
                    title={`${hm(c.due)} ${CCPS[c.kind].name}`}
                    className={`w-[18px] h-[18px] rounded-[5px] ${
                      c.status === "pending" ? "bg-line-2" : c.ok === false ? "bg-red" : c.at! - c.due > 15 ? "bg-amber" : "bg-green"
                    }`}
                  />
                ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function LangPills({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex bg-card hair rounded-full p-1">
      {LANGS.map((l) => (
        <button
          key={l.id}
          onClick={() => setLang(l.id)}
          className={`px-3 h-8 rounded-full text-[13px] ${lang === l.id ? "bg-ink text-white font-semibold" : "text-ink-2"}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function CheckCard({ c, now, lang, onSave }: { c: Check; now: number; lang: Lang; onSave: (p: Partial<Check>) => void }) {
  const t = T[lang];
  const ccp = CCPS[c.kind];
  const [v, setV] = useState("");
  const [fe, setFe] = useState<boolean | null>(null);
  const [sus, setSus] = useState<boolean | null>(null);
  const [step, setStep] = useState<"measure" | "action">("measure");
  const [action, setAction] = useState<Action | null>(null);
  const [re, setRe] = useState("");
  const [photo, setPhoto] = useState(false);
  const late = now - c.due;

  const num = parseFloat(v);
  const isMetal = c.kind === "metal";
  const ready = isMetal ? fe !== null && sus !== null : v !== "" && !isNaN(num);
  const ok = isMetal ? fe === true && sus === true : ready && judge(c.kind, num);
  const needRe = action === "reheat" || action === "adjust";
  const reOk = needRe && re !== "" && judge(c.kind, parseFloat(re));

  const submit = () => {
    if (!ready) return;
    if (ok) onSave(isMetal ? { pass: true, ok: true } : { value: num, ok: true });
    else setStep("action");
  };
  const submitAction = () => {
    if (!action || (needRe && !reOk)) return;
    onSave({
      ...(isMetal ? { pass: false } : { value: num }),
      ok: false,
      action,
      recheck: needRe ? parseFloat(re) : undefined,
      actionNote: photo ? "사진 1장 첨부" : undefined,
      verified: false,
    });
  };

  return (
    <div className="bg-card hair rounded-3xl overflow-hidden">
      <div className="px-7 pt-6 pb-5 border-b border-line-2">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="font-semibold text-green">{t.now}</span>
          <span className="text-ink-3">·</span>
          <span className="text-ink-3 num">
            {ccp.code} · {hm(c.due)}
          </span>
          {late > 0 && <span className="ml-auto text-red font-semibold">{t.late(late)}</span>}
        </div>
        <h2 className="mt-2 text-[34px] font-bold tight leading-[1.15]">{t.ccp[c.kind]}</h2>
        <div className="mt-1 text-[17px] text-ink-2">
          {c.batch} · {c.product}
        </div>
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-bg px-3.5 py-2 text-[14px]">
          <span className="text-ink-3">{t.limit}</span>
          <span className="font-semibold">{t.lim?.[c.kind] ?? ccp.limit}</span>
        </div>
      </div>

      {step === "measure" ? (
        <div className="p-7 grid md:grid-cols-[1fr_300px] gap-7">
          {isMetal ? (
            <div className="md:col-span-2 space-y-3">
              {[
                [t.fe, fe, setFe],
                [t.sus, sus, setSus],
              ].map(([label, val, set]: any) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="flex-1 text-[18px] font-medium">{label}</div>
                  <button onClick={() => set(true)} className={`h-16 w-40 rounded-2xl text-[17px] font-semibold ${val === true ? "bg-green text-white" : "hair bg-card"}`}>
                    {t.detected}
                  </button>
                  <button onClick={() => set(false)} className={`h-16 w-40 rounded-2xl text-[17px] font-semibold ${val === false ? "bg-red text-white" : "hair bg-card"}`}>
                    {t.missed}
                  </button>
                </div>
              ))}
              <SaveBar ready={ready} ok={ok} t={t} onClick={submit} />
            </div>
          ) : (
            <>
              <div className="flex flex-col">
                <div className="label">{t.enter}</div>
                <div className={`mt-2 text-[96px] leading-none font-semibold num tight ${v === "" ? "text-line" : ready ? (ok ? "text-green" : "text-red") : ""}`}>
                  {v === "" ? "0.0" : v}
                  <span className="text-[34px] text-ink-3 ml-2 font-medium">{ccp.unit}</span>
                </div>
                <div className="mt-auto pt-6">
                  <SaveBar ready={ready} ok={ok} t={t} onClick={submit} />
                </div>
              </div>
              <Pad v={v} setV={setV} />
            </>
          )}
        </div>
      ) : (
        <div className="p-7 rise">
          <div className="rounded-2xl bg-red-soft text-red px-5 py-4 flex items-center gap-3">
            <span className="text-[17px] font-semibold">{t.bad}</span>
            {!isMetal && (
              <span className="ml-auto text-[26px] font-semibold num">
                {v}
                {ccp.unit}
              </span>
            )}
          </div>
          <div className="mt-6 label">{t.pick}</div>
          <div className="mt-2 grid grid-cols-3 gap-3">
            {ACTIONS[c.kind].map((a) => (
              <button
                key={a}
                onClick={() => setAction(a)}
                className={`h-20 rounded-2xl text-[17px] font-semibold ${action === a ? "bg-ink text-white" : "hair bg-card"}`}
              >
                {t.act[a]}
              </button>
            ))}
            <button onClick={() => setPhoto(!photo)} className={`h-20 rounded-2xl text-[15px] font-medium ${photo ? "bg-green-soft text-green" : "hair bg-card text-ink-2"}`}>
              {photo ? "✓ " : "+ "}
              {t.photo}
            </button>
          </div>
          {needRe && (
            <div className="mt-6 grid md:grid-cols-[1fr_300px] gap-7">
              <div>
                <div className="label">{t.recheck}</div>
                <div className={`mt-2 text-[72px] leading-none font-semibold num tight ${re === "" ? "text-line" : reOk ? "text-green" : "text-red"}`}>
                  {re === "" ? "0.0" : re}
                  <span className="text-[28px] text-ink-3 ml-2 font-medium">{ccp.unit}</span>
                </div>
              </div>
              <Pad v={re} setV={setRe} />
            </div>
          )}
          <button
            onClick={submitAction}
            disabled={!action || (needRe && !reOk)}
            className="mt-6 w-full h-16 rounded-2xl bg-ink text-white text-[18px] font-semibold disabled:opacity-25"
          >
            {t.saveAction}
          </button>
        </div>
      )}
    </div>
  );
}

function SaveBar({ ready, ok, t, onClick }: { ready: boolean; ok: boolean; t: (typeof T)["ko"]; onClick: () => void }) {
  return (
    <div className="flex items-center gap-4">
      <div className={`text-[15px] font-semibold ${!ready ? "text-ink-3" : ok ? "text-green" : "text-red"}`}>{ready ? (ok ? t.ok : t.bad) : ""}</div>
      <button onClick={onClick} disabled={!ready} className="ml-auto h-16 px-10 rounded-2xl bg-green text-white text-[19px] font-semibold disabled:opacity-25">
        {t.save}
      </button>
    </div>
  );
}

function Pad({ v, setV }: { v: string; setV: (s: string) => void }) {
  const press = (k: string) => {
    if (k === "⌫") return setV(v.slice(0, -1));
    if (k === "." && (v.includes(".") || v === "")) return;
    if (v.length >= 5) return;
    setV(v + k);
  };
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((k) => (
        <button key={k} className="key" onClick={() => press(k)}>
          {k}
        </button>
      ))}
    </div>
  );
}

export function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
      <path d="M4 10.5 8 14.5 16 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
