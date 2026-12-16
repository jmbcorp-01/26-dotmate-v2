// 포트폴리오 이미지 저장: 홈페이지 버킷 uploads/portfolio/{slug}/ 아래에 올리고 https://dotmate.co.kr 주소를 돌려줍니다.
// - 업로드: 관리자 화면이 줄인 이미지(base64)를 받아 저장
// - 캡처: MVP 주소를 캡처 Lambda(dotmate-capture)로 열어 데스크톱·모바일 화면을 찍어 저장
// 필요한 권한(역할 dotmate-sales-api-role): s3:PutObject on dotmate-co-kr-web/uploads/portfolio/*, lambda:InvokeFunction on dotmate-capture
import { randomUUID } from "node:crypto";

const REGION = "ap-northeast-2";
export const MEDIA_BUCKET = process.env.MEDIA_BUCKET || "dotmate-co-kr-web";
export const MEDIA_BASE = process.env.MEDIA_BASE || "https://dotmate.co.kr";
const CAPTURE_FN = process.env.CAPTURE_FN || "dotmate-capture";
export const mediaPrefix = (slug) => `uploads/portfolio/${slug}/`;

const TYPES = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": { ext: "webp", magic: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
};

let s3;
let lambda;

export function makeMedia({ HttpError }) {
  async function upload(slug, data, type) {
    const t = TYPES[type];
    if (!t || typeof data !== "string") throw new HttpError(400, "bad_image");
    const buf = Buffer.from(data, "base64");
    if (buf.length < 100 || buf.length > 4_000_000) throw new HttpError(413, "image_too_large");
    if (!t.magic(buf)) throw new HttpError(400, "bad_image");
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    s3 ??= new S3Client({ region: REGION });
    const key = `${mediaPrefix(slug)}${randomUUID().slice(0, 12)}.${t.ext}`;
    try {
      await s3.send(
        new PutObjectCommand({ Bucket: MEDIA_BUCKET, Key: key, Body: buf, ContentType: type, CacheControl: "public, max-age=31536000, immutable" }),
      );
    } catch (e) {
      console.error("media put", e?.name);
      throw new HttpError(503, e?.name === "AccessDenied" ? "upload_not_allowed" : "upload_failed");
    }
    return { url: `${MEDIA_BASE}/${key}` };
  }

  async function capture(slug, url) {
    const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
    lambda ??= new LambdaClient({ region: REGION });
    let r;
    try {
      r = await lambda.send(
        new InvokeCommand({
          FunctionName: CAPTURE_FN,
          Payload: Buffer.from(JSON.stringify({ url, bucket: MEDIA_BUCKET, prefix: mediaPrefix(slug), base: MEDIA_BASE })),
        }),
      );
    } catch (e) {
      console.error("capture invoke", e?.name);
      throw new HttpError(503, e?.name === "AccessDeniedException" || e?.name === "ResourceNotFoundException" ? "capture_not_ready" : "capture_failed");
    }
    const out = JSON.parse(Buffer.from(r.Payload || []).toString("utf8") || "{}");
    if (r.FunctionError || !out.ok) {
      console.error("capture error", r.FunctionError, out?.error);
      throw new HttpError(502, out?.error === "page_failed" ? "capture_page_failed" : "capture_failed");
    }
    return { images: out.images };
  }

  return { upload, capture };
}
