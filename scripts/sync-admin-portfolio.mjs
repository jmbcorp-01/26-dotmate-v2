// 관리자에서 "홈페이지에 올리기"를 켠 사례를 lib/portfolio.ts에 옮깁니다.
// 1) Lambda dotmate-sales-api를 {"job":"portfolio-dump"}로 호출해 받은 JSON을 파일로 저장
// 2) node scripts/sync-admin-portfolio.mjs dump.json
// 이미지(uploads/portfolio/...)는 public/portfolio/admin/ 아래로 내려받아 사이트 경로로 바꿉니다.
// lib/portfolio.ts의 "관리자에서 올린 사례" 표시 사이를 통째로 다시 씁니다. 손으로 쓴 사례와 slug가 겹치면 건너뜁니다.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dump = JSON.parse(readFileSync(process.argv[2], "utf8"));
const file = join(root, "lib/portfolio.ts");
const START = "  // <관리자에서 올린 사례: scripts/sync-admin-portfolio.mjs가 씁니다>\n";
const END = "  // </관리자에서 올린 사례>\n";
let src = readFileSync(file, "utf8");
if (!src.includes(START)) src = src.replace("];\n\n/** 최신순 정렬 */", `${START}${END}];\n\n/** 최신순 정렬 */`);
const before = src.slice(0, src.indexOf(START));
const manual = new Set([...before.matchAll(/^\s+slug: "([^"]+)"/gm)].map((m) => m[1]));

const imgDir = join(root, "public/portfolio/admin");
mkdirSync(imgDir, { recursive: true });
async function local(url, name) {
  if (!url || !url.startsWith("https://dotmate.co.kr/uploads/")) return url;
  const ext = url.split(".").pop().split("?")[0];
  const out = join(imgDir, `${name}.${ext}`);
  if (!existsSync(out)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`이미지를 받지 못했습니다: ${url} (${r.status})`);
    writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  }
  return `/portfolio/admin/${name}.${ext}`;
}

const DROP = ["pk", "sk", "createdAt", "createdBy", "updatedAt", "updatedBy", "source", "basics", "publish", "hidden"];
const cases = [];
for (const raw of dump.items ?? []) {
  if (manual.has(raw.slug)) continue;
  const p = Object.fromEntries(Object.entries(raw).filter(([k, v]) => !DROP.includes(k) && v !== null && v !== undefined));
  if (p.image) p.image = await local(p.image, p.slug);
  const shots = p.mvpCase?.build?.screens;
  if (shots) for (let i = 0; i < shots.length; i++) shots[i].src = shots[i].src === raw.image ? p.image : await local(shots[i].src, `${p.slug}-${i + 1}`);
  if (Array.isArray(p.gallery)) for (let i = 0; i < p.gallery.length; i++) p.gallery[i].src = await local(p.gallery[i].src, `${p.slug}-g${i + 1}`);
  cases.push(p);
}
cases.sort((a, b) => a.slug.localeCompare(b.slug));
const body = cases.map((c) => "  " + JSON.stringify(c, null, 2).replace(/\n/g, "\n  ") + ",\n").join("");
src = before + START + body + src.slice(src.indexOf(END));
writeFileSync(file, src);
console.log(`관리자 사례 ${cases.length}건: ${cases.map((c) => c.slug).join(", ")}`);
