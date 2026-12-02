import { fmt } from "../lib/constants";

/** Progress ring for one macro: what was eaten today vs the target. */
export default function MacroRing({ label, value = 0, target = 0, unit, color, size = 104 }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? value / target : 0;
  const over = pct > 1.05;
  const dash = Math.min(pct, 1) * c;
  const left = Math.max(target - value, 0);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-oat)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={over ? "#b42318" : color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c}`}
            style={{ transition: "stroke-dasharray .6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-xl font-bold leading-none">{fmt(value)}</span>
          <span className="mt-0.5 text-[11px] text-muted">
            / {fmt(target)} {unit}
          </span>
        </div>
      </div>
      <span className="mt-2 text-sm font-semibold">{label}</span>
      <span className={`text-xs ${over ? "text-red-700" : "text-muted"}`}>
        {over ? `${fmt(value - target)} ${unit} over` : `${fmt(left)} ${unit} left`}
      </span>
    </div>
  );
}
