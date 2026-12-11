import { services } from "@/lib/services";

// 서비스명 표기 (예: 쇼핑몰 개발). 예전 ".AX 커머스" 표기는 2026-12 사이트 방향 전환 때 뺐습니다.
export const svcLabel = (name: string) => {
  const s = services.find((x) => x.name === name);
  return s ? `${s.system} 개발` : name;
};

export default function AxName({ name, className }: { name: string; className?: string }) {
  return <span className={`ax-name ${className ?? ""}`}>{svcLabel(name)}</span>;
}
