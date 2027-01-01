// 닷메이트 MVP를 실제로 누르고 스크롤하는 화면을 녹화합니다 (유튜브 영상의 demo 장면 재료).
// 사용: node record-demos.cjs <저장 폴더> [clip id ...]   → <id>.mp4 (30fps, 소리 없음) + <id>.json
// 로고는 포트폴리오 규칙대로 흐리게 처리하고, 화면 전환 버튼(고객/관리)은 숨깁니다.
const { chromium } = require("playwright");
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// 동작: ["scroll", y, 밀리초] · ["click", 글자 또는 CSS] · ["wait", 밀리초] · ["tab", 글자](전환 버튼을 녹화 없이 미리 누름)
const CLIPS = {
  "settle": { app: "moa-ops", d: 1, steps: [["wait", 900], ["scroll", 360, 1500], ["wait", 500], ["click", "정산 대사"], ["wait", 1500], ["scroll", 320, 1300], ["wait", 1500]] },
  "quote": { app: "hangyeol", d: 1, steps: [["wait", 900], ["scroll", 420, 1500], ["wait", 400], ["click", "CNC 선반"], ["wait", 700], ["scroll", 800, 1400], ["wait", 1700]] },
  "floor": { app: "chisu", d: 1, steps: [["wait", 1200], ["click", "L-01"], ["wait", 1800], ["click", "견적 근거"], ["wait", 2500]] },
  "knowhow": { app: "namgim", d: 1, steps: [["wait", 1400], ["scroll", 420, 1500], ["wait", 700], ["click", "금형 카드"], ["wait", 2600]] },
  "counter": { app: "daon", d: 1, steps: [["wait", 800], ["click", "양품 +1"], ["wait", 500], ["click", "양품 +10"], ["wait", 500], ["click", "양품 +10"], ["wait", 800], ["click", "불량 등록"], ["wait", 2400]] },
  "board": { app: "daon", d: 1, pre: "사무실 현황판", steps: [["wait", 1800], ["scroll", 300, 1800], ["wait", 2800]] },
  "partner": { app: "saegil", d: 1, steps: [["wait", 900], ["scroll", 380, 1500], ["wait", 500], ["scroll", 0, 900], ["click", "출하 등록"], ["wait", 2600]] },
  "ticket": { app: "boim", d: 1, steps: [["wait", 900], ["scroll", 900, 2200], ["wait", 600], ["scroll", 0, 900], ["click", "회차·좌석 보기"], ["wait", 1000], ["scroll", 620, 1600], ["wait", 1800]] },
  "brand": { app: "haedam", d: 1, steps: [["wait", 900], ["scroll", 1000, 2200], ["wait", 500], ["scroll", 2300, 2600], ["wait", 1200]] },
  "booking": { app: "solbaram", d: 1, steps: [["wait", 800], ["scroll", 720, 1700], ["wait", 600], ["click", "a[href='#/p/tofu']"], ["wait", 2600]] },
  "art": { app: "yeobaek", d: 1, steps: [["wait", 800], ["scroll", 800, 2000], ["wait", 700], ["scroll", 1030, 800], ["wait", 2000]] },
  "language": { app: "jetae", d: 1, steps: [["wait", 900], ["click", "Tiếng Việt"], ["wait", 1100], ["click", "English"], ["wait", 1100], ["click", "박순자"], ["wait", 2400]] },
  "inspect": { app: "taesung", steps: [["wait", 900], ["scroll", 300, 1300], ["wait", 400], ["scroll", 0, 700], ["click", "유압 프레스 200T"], ["wait", 2800]] },
  "order": { app: "saecham", steps: [["wait", 800], ["click", "button:has-text('담기') >> nth=1"], ["wait", 600], ["click", "button:has-text('담기') >> nth=2"], ["wait", 700], ["scroll", 260, 1100], ["wait", 2000]] },
  "repair": { app: "ongyeol", steps: [["wait", 900], ["scroll", 180, 900], ["wait", 400], ["scroll", 0, 600], ["click", "AS 접수하기"], ["wait", 3000]] },
  "campus": { app: "gaon", steps: [["wait", 900], ["click", "출석 QR 열기"], ["wait", 3600]] },
  "defect": { app: "sejin", steps: [["wait", 700], ["scroll", 260, 1100], ["click", "치수 불량"], ["wait", 600], ["click", "고객 클레임"], ["wait", 800], ["scroll", 520, 1100], ["wait", 1500]] },
};

const ease = "k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2";
async function record(browser, id, c, out) {
  const d = !!c.d;
  const vw = d ? 1280 : 390, vh = d ? 800 : 780, dpr = d ? 1.25 : 2;
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: !d, hasTouch: !d, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  const p = await ctx.newPage();
  // 새 크롬은 scrollTo가 Promise를 돌려줘, 옛 MVP 코드(useEffect(() => scrollTo()))가 멈춥니다. 녹화 때는 예전처럼 동작하게 합니다.
  await p.addInitScript(() => { const f = window.scrollTo.bind(window); window.scrollTo = (...a) => void f(...a); });
  await p.goto(`https://dotmate.co.kr/mvp/${c.app}/`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
  if (c.pre) await p.getByText(c.pre, { exact: false }).last().click();
  await p.evaluate((d) => {
    const st = document.createElement("style");
    st.textContent = `[data-logo]{filter:blur(5px)} ::-webkit-scrollbar{display:none} html{scroll-behavior:auto!important} .rec-hide{visibility:hidden!important}
      #rec-cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transition:transform .55s cubic-bezier(.45,.05,.2,1)}`;
    document.head.append(st);
    const cur = document.createElement("div");
    cur.id = "rec-cur";
    cur.innerHTML = d
      ? '<svg width="30" height="36" viewBox="0 0 20 24" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))"><path d="M2 1l15 12.5-7 .8 4 7.6-3 1.5-3.900-7.700L2 20z" fill="#111" stroke="#fff" stroke-width="1.400"/></svg>'
      : '<i style="display:block;width:44px;height:44px;margin:-22px;border-radius:50%;background:rgba(20,20,25,.28);border:2px solid rgba(255,255,255,.85);box-shadow:0 2px 8px rgba(0,0,0,.25)"></i>';
    document.body.append(cur);
    window.recMove = (x, y) => (cur.style.transform = `translate(${x}px,${y}px)`);
    window.recMove(innerWidth * 0.72, innerHeight * 0.72);
    // 화면 오른쪽 아래의 "고객/관리" 전환 버튼은 영상에 필요 없어 숨깁니다
    window.recHide = () => {
      for (const e of document.querySelectorAll("body *")) {
        const s = getComputedStyle(e), r = e.getBoundingClientRect();
        if (e.id !== "rec-cur" && s.position === "fixed" && r.height > 20 && r.height < 70 && r.width < 320 && r.bottom > innerHeight * 0.8 && e.querySelectorAll("button").length === 2) e.classList.add("rec-hide");
      }
    };
    window.recHide();
    setInterval(window.recHide, 60);
  }, d);
  await p.waitForTimeout(700);
  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  cdp.on("Page.screencastFrame", (f) => {
    frames.push([f.metadata.timestamp, f.data]);
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: vw * dpr, maxHeight: vh * dpr, everyNthFrame: 1 });
  const t0 = Date.now() / 1000;
  const clicks = []; // 카메라가 누른 곳을 따라가도록 [초, x비율, y비율]을 함께 남깁니다
  for (const [op, a, b] of c.steps) {
    if (op === "wait") await p.waitForTimeout(a);
    else if (op === "scroll")
      await p.evaluate(
        ([y, ms, e]) =>
          new Promise((ok) => {
            const f = new Function("k", "return " + e);
            const big = [...document.querySelectorAll("*")].filter((x) => x.scrollHeight > x.clientHeight + 120 && /auto|scroll/.test(getComputedStyle(x).overflowY)).sort((x, z) => z.clientHeight - x.clientHeight)[0];
            const el = document.scrollingElement.scrollHeight > innerHeight + 60 ? document.scrollingElement : big || document.scrollingElement;
            const s = el.scrollTop, t = performance.now();
            const go = (n) => { const k = Math.min(1, (n - t) / ms); el.scrollTop = s + (y - s) * f(k); k < 1 ? requestAnimationFrame(go) : ok(); };
            requestAnimationFrame(go);
          }),
        [a, b, ease],
      );
    else if (op === "click") {
      const l = /^(button|a\[|\.|#)/.test(a) ? p.locator(a).first() : p.getByText(a, { exact: false }).locator("visible=true").first();
      await l.scrollIntoViewIfNeeded();
      const r = await l.boundingBox();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      await p.evaluate(([x, y]) => window.recMove(x, y), [x, y]);
      await p.waitForTimeout(620);
      await p.evaluate(() => document.querySelector("#rec-cur").firstChild.animate([{ scale: 1 }, { scale: 0.72 }, { scale: 1 }], 260));
      await p.waitForTimeout(110);
      clicks.push([+(Date.now() / 1000 - t0).toFixed(2), +(x / vw).toFixed(3), +(y / vh).toFixed(3)]);
      if (d) await p.mouse.click(x, y); else await p.touchscreen.tap(x, y);
    }
  }
  await p.waitForTimeout(60);
  const end = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await ctx.close();
  // 받은 화면을 30fps로 고르게 펴서 mp4로
  const dir = fs.mkdtempSync("/tmp/rec-");
  let k = 0, lst = "";
  const n = Math.round((end - t0) * 30);
  frames.forEach(([, data], i) => fs.writeFileSync(path.join(dir, `${i}.jpg`), Buffer.from(data, "base64")));
  for (let i = 0; i < n; i++) {
    const t = t0 + i / 30;
    while (k + 1 < frames.length && frames[k + 1][0] <= t) k++;
    lst += `file '${dir}/${k}.jpg'\nduration ${1 / 30}\n`;
  }
  fs.writeFileSync(path.join(dir, "l.txt"), lst);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-r", "30", "-f", "concat", "-safe", "0", "-i", path.join(dir, "l.txt"), "-vf", `scale=${vw * dpr}:${vh * dpr}:flags=lanczos,format=yuv420p`, "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", path.join(out, `${id}.mp4`)], { encoding: "utf8" });
  fs.rmSync(dir, { recursive: true });
  fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ phone: !d, sec: +(n / 30).toFixed(2), clicks }));
  return `${id} ${(n / 30).toFixed(1)}s 받은 화면 ${frames.length}장 ${r.stderr.slice(0, 200)}`;
}

(async () => {
  const [out, ...only] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const q = Object.entries(CLIPS).filter(([id]) => !only.length || only.includes(id));
  const browser = await chromium.launch();
  await Promise.all([0, 1, 2].map(async () => {
    while (q.length) {
      const [id, c] = q.shift();
      console.log(await record(browser, id, c, out).catch((e) => `${id} 실패: ${String(e.message).split("\n")[0]}`));
    }
  }));
  await browser.close();
})();
