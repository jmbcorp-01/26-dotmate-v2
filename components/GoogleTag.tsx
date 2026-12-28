import { ads } from "@/lib/site";

// 구글 광고가 준 태그를 모든 페이지 <head>에 넣습니다.
// adsId(AW-...)가 있으면 전환 측정을 위한 gtag 설정도 함께 넣습니다.
export default function GoogleTag() {
  if (!ads.tagId && !ads.adsId) return null;
  const lines = [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    "window.gtag=gtag;",
    "gtag('js',new Date());",
    ads.adsId ? `gtag('config','${ads.adsId}');` : "",
  ].join("");
  return (
    <>
      {ads.tagId && <script async src={`https://www.googletagmanager.com/gtm.js?id=${ads.tagId}`} />}
      {ads.adsId && <script async src={`https://www.googletagmanager.com/gtag/js?id=${ads.adsId}`} />}
      <script dangerouslySetInnerHTML={{ __html: lines }} />
    </>
  );
}

// 상담·의뢰 접수가 성공했을 때만 부릅니다.
export function trackLead(kind: string) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event: "generate_lead", lead_kind: kind });
  if (ads.adsConversion && typeof w.gtag === "function") {
    w.gtag("event", "conversion", { send_to: ads.adsConversion, value: 1.0, currency: "KRW" });
  }
}
