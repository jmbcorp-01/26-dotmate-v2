import { stageImg, type Seat } from "./data";

// 좌석 좌표(거리·좌우·층)로 무대가 어떻게 보이는지 계산해 보여 줍니다.
const IMG_RATIO = 768 / 1344; // 무대 사진 세로/가로
const BOX_RATIO = 10 / 16; // 미리보기 세로/가로
const CENTER = { x: 0.5, y: 0.42 }; // 사진 속 무대 중심

export default function SeatView({ seat, className = "" }: { seat: Seat; className?: string }) {
  const f1 = seat.floor === 1;
  const z = f1 ? 2.35 - ((seat.dist - 3) / 16.2) * 1.2 : 1.32 - (seat.row - 1) * 0.03;
  const cy = f1 ? 0.4 + ((seat.dist - 3) / 16.2) * 0.08 : 0.55;
  const width = z * 100;
  const left = 50 - CENTER.x * width - seat.lat * 16 * z;
  const top = cy * 100 - ((CENTER.y * z * IMG_RATIO) / BOX_RATIO) * 100;
  const rotY = seat.lat * 24;
  const rotX = f1 ? -3 + (seat.dist - 3) * 0.1 : 9;
  const flat = seat.reasons.some((r) => r.includes("평지"));
  const rail = seat.reasons.some((r) => r.includes("난간"));
  const side = seat.view === "side";

  return (
    <div className={`view-stage aspect-[16/10] rounded-[4px] ${className}`}>
      <div className="view-cam absolute inset-0">
      <img
        src={stageImg}
        alt=""
        style={{
          width: `${width}%`,
          left: `${left}%`,
          top: `${top}%`,
          transform: `rotateY(${rotY}deg) rotateX(${rotX}deg)`,
          filter: "saturate(.85) brightness(.92)",
        }}
      />
      </div>
      {/* 앞사람 머리 */}
      {f1 && (
        <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <filter id="soft"><feGaussianBlur stdDeviation={flat ? 1.1 : 0.6} /></filter>
          </defs>
          <g fill="#050505" filter="url(#soft)" opacity={flat ? 0.96 : 0.85}>
            {flat ? (
              <>
                <ellipse cx={72 - seat.lat * 8} cy="104" rx="17" ry="27" />
                <rect x={52 - seat.lat * 8} y="112" width="40" height="20" />
                <ellipse cx={118 - seat.lat * 8} cy="110" rx="15" ry="23" />
                <ellipse cx={30 - seat.lat * 8} cy="112" rx="14" ry="21" />
              </>
            ) : seat.row > 3 ? (
              <>
                <ellipse cx={60 - seat.lat * 6} cy="108" rx="9" ry="12" />
                <ellipse cx={100 - seat.lat * 6} cy="109" rx="9" ry="12" />
              </>
            ) : null}
          </g>
        </svg>
      )}
      {/* 2층 난간 */}
      {!f1 && (
        <div className="absolute left-0 right-0 bottom-0" style={{ height: rail ? "24%" : "7%" }}>
          <div className="absolute inset-x-0 top-0 h-[3px] bg-[#8a6a3a]/80" />
          <div className="absolute inset-0 top-[3px] bg-gradient-to-b from-[#2a1d12] to-[#0b0806]" />
        </div>
      )}
      {/* 측면: 무대 벽이 한쪽을 가림 */}
      {side && (
        <div
          className="absolute top-0 bottom-0 w-[36%]"
          style={{
            [seat.lat < 0 ? "left" : "right"]: 0,
            background: `linear-gradient(${seat.lat < 0 ? "to right" : "to left"}, #120d09 0%, #1d140d 78%, rgba(20,14,9,0.6) 92%, rgba(0,0,0,0))`,
            boxShadow: seat.lat < 0 ? "inset -2px 0 0 rgba(150,110,60,.35)" : "inset 2px 0 0 rgba(150,110,60,.35)",
          }}
        />
      )}
      <div className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,.55)] pointer-events-none" />
    </div>
  );
}
