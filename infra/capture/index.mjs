// MVP 화면 캡처 Lambda (dotmate-capture). dotmate-sales-api가 관리자 요청으로 호출합니다.
// 입력 { url, bucket, prefix, base } → MVP 주소를 데스크톱(1440x900)·모바일(390x844) 크기로 열어 JPEG로 찍고
// 홈페이지 버킷 {prefix} 아래에 저장한 뒤 { ok, images: [{ src, alt }] }를 돌려줍니다.
// 필요한 권한: s3:PutObject on dotmate-co-kr-web/uploads/portfolio/* (역할은 dotmate-sales-api-role을 같이 씀)
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const s3 = new S3Client({ region: "ap-northeast-2" });
const SHOTS = [
  { alt: "데스크톱 화면", width: 1440, height: 900, scale: 1, mobile: false },
  { alt: "모바일 화면", width: 390, height: 844, scale: 2, mobile: true },
];

export const handler = async ({ url, bucket, prefix, base }) => {
  if (!/^https:\/\/[^\s"'<>]+$/.test(url || "") || !/^uploads\/portfolio\/[a-z0-9-]+\/$/.test(prefix || "")) return { ok: false, error: "bad_input" };
  const browser = await puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true,
    defaultViewport: null,
  });
  try {
    const images = [];
    for (const s of SHOTS) {
      const page = await browser.newPage();
      await page.setViewport({ width: s.width, height: s.height, deviceScaleFactor: s.scale, isMobile: s.mobile, hasTouch: s.mobile });
      try {
        await page.goto(url, { waitUntil: "networkidle2", timeout: 25_000 });
      } catch (e) {
        // 끝까지 조용해지지 않는 페이지도 보이는 대로 찍습니다
        if (!(await page.evaluate(() => document.body?.innerText?.length ?? 0).catch(() => 0))) {
          await page.close();
          return { ok: false, error: "page_failed" };
        }
      }
      await new Promise((r) => setTimeout(r, 1500));
      const body = await page.screenshot({ type: "jpeg", quality: 82 });
      await page.close();
      const key = `${prefix}cap-${randomUUID().slice(0, 12)}.jpg`;
      await s3.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: "image/jpeg", CacheControl: "public, max-age=31536000, immutable" }),
      );
      images.push({ src: `${base}/${key}`, alt: s.alt });
    }
    return { ok: true, images };
  } finally {
    await browser.close();
  }
};
