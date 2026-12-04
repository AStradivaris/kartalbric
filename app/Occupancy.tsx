// Kontenjan doluluk göstergesi: çubuk, "147 / 160 çift", yüzde ve kalan yer.
// mainSlots verilirse çubukta asil/yedek sınırı işaretlenir.
export default function Occupancy({
  used,
  capacity,
  mainSlots = null,
  compact = false,
}: {
  used: number;
  capacity: number;
  mainSlots?: number | null;
  compact?: boolean;
}) {
  const main = mainSlots && mainSlots < capacity ? mainSlots : null;
  const pct = Math.min(100, Math.round((used / capacity) * 100));
  const left = Math.max(0, capacity - used);
  const inReserve = main !== null && used >= main;
  const level = left === 0 ? "full" : inReserve || pct >= 90 ? "high" : pct >= 70 ? "mid" : "low";

  let note: string;
  if (left === 0) note = "Kontenjan doldu";
  else if (inReserve) note = `Asil liste doldu · ${left} yedek yer kaldı`;
  else if (main !== null) note = `Asil listede ${main - used} yer kaldı`;
  else note = left <= 10 ? `Son ${left} yer!` : `${left} yer kaldı`;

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
        {main !== null && <i className="occ-mark" style={{ left: `${(100 * main) / capacity}%` }} />}
      </div>
      {main !== null && (
        <div className="occ-legend">
          <span>Asil: {main} çift</span>
          <span>Yedek: {capacity - main} çift</span>
        </div>
      )}
      <span className="occ-note">{note}</span>
    </div>
  );
}
