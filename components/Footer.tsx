import Link from "next/link";
import { services } from "@/lib/services";
import { site, fullAddress } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <img src="/logo-white.png" alt="닷메이트" width={72} height={20} />
            <nav className="footer-nav" aria-label="하단 메뉴">
              {services.map((s) => (
                <Link key={s.slug} href={`/services/${s.slug}/`}>
                  {s.system} 개발
                </Link>
              ))}
              <Link href="/industry/">업종별 시스템</Link>
              <Link href="/portfolio/">포트폴리오</Link>
              <Link href="/company/">회사 소개</Link>
              <Link href="/diagnosis/">무료 시스템 진단</Link>
              <Link href="/start/">상담하기</Link>
            </nav>
          </div>
          <dl className="footer-info">
            <div>
              <dt>회사명</dt>
              <dd>닷메이트</dd>
            </div>
            <div>
              <dt>대표</dt>
              <dd>{site.ceo}</dd>
            </div>
            <div>
              <dt>사업자등록번호</dt>
              <dd>328-31-00498</dd>
            </div>
            <div>
              <dt>설립</dt>
              <dd>2017년</dd>
            </div>
            <div>
              <dt>주소</dt>
              <dd>{fullAddress}</dd>
            </div>
            <div>
              <dt>대표전화</dt>
              <dd>
                <a href={`tel:${site.phone.replace(/-/g, "")}`}>{site.phone}</a>
              </dd>
            </div>
            <div>
              <dt>문의</dt>
              <dd>
                <a href="mailto:dotmate@dotmate.co.kr">dotmate@dotmate.co.kr</a>
              </dd>
            </div>
          </dl>
        </div>
        <div className="footer-bottom">
          <Link href="/privacy/">개인정보 처리방침</Link>
          <span>© {new Date().getFullYear()} dotmate. 먼저 보고, 그다음에 정하세요.</span>
        </div>
      </div>
    </footer>
  );
}
