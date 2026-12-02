// Kontenjan doluluk göstergesi: çubuk, "147 / 160 çift", yüzde ve kalan yer.
export default function Occupancy({
  used,
  capacity,
  compact = false,
}: {
  used: number;
  capacity: number;
  compact?: boolean;
}) {
  const pct = Math.min(100, Math.round((used / capacity) * 100));
  const left = Math.max(0, capacity - used);
  const level = left === 0 ? "full" : pct >= 90 ? "high" : pct >= 70 ? "mid" : "low";
  const note =
    left === 0 ? "Kontenjan doldu" : left <= 10 ? `Son ${left} yer!` : `${left} yer kaldı`;

  return (
    <div className={`occ occ-${level}${compact ? " occ-compact" : ""}`}>
      <div className="occ-head">
        <span className="occ-count">
          <strong>{used}</strong> / {capacity} çift
        </span>
        <span className="occ-pct">%{pct} dolu</span>
      </div>
      <div
        className="occ-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={used}
        aria-label="Kontenjan doluluğu"
      >
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="occ-note">{note}</span>
    </div>
  );
}
