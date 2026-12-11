import { type CSSProperties, useLayoutEffect, useRef } from "react";
import type { Health } from "@/lib/fleet";

const W = 100;
const SLIDE_MS = 900;

// The first point sits one step off the left edge so that, when a new sample
// lands, the whole line can slide left by one step instead of jumping.
export function Sparkline({
  className,
  data,
  delay,
  height: H = 24,
  max,
}: {
  className: string;
  data: number[];
  delay: number;
  height?: number;
  max: number;
}) {
  const n = data.length;
  const step = W / Math.max(1, n - 2);
  const points = data.map(
    (v, i) =>
      [(i - 1) * step, H - 1.5 - (Math.min(v, max) / max) * (H - 3)] as const
  );
  const line = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(" ");
  const last = points.at(-1) ?? [W, H];

  const group = useRef<SVGGElement>(null);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const el = group.current;
    if (!el) return;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    el.style.transition = "none";
    el.style.transform = `translateX(${step}px)`;
    el.getBoundingClientRect();
    el.style.transition = `transform ${SLIDE_MS}ms var(--ease-strong)`;
    el.style.transform = "translateX(0)";
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- re-run on every new sample
  }, [data]);

  return (
    <svg
      aria-hidden="true"
      className={`spark ${className}`}
      preserveAspectRatio="none"
      style={{ height: H, animationDelay: `${delay}ms` }}
      viewBox={`0 0 ${W} ${H}`}
    >
      <g ref={group}>
        <path
          className="area"
          d={`${line} L${last[0]} ${H} L${-step} ${H} Z`}
        />
        <path className="line" d={line} vectorEffect="non-scaling-stroke" />
        <circle
          className="tip"
          cx={last[0]}
          cy={last[1]}
          r={1.6}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

const GAUGE_CELLS = 17;

export function Gauge({ total, used }: { total: number; used: number }) {
  const frac = total ? used / total : 0;
  const on = Math.round(Math.max(0, Math.min(1, frac)) * GAUGE_CELLS);
  return (
    <span
      aria-label={`${Math.round(frac * 100)} percent`}
      className="gauge"
      role="img"
    >
      <span className="on">{"█".repeat(on)}</span>
      <span className="off">
        {Array.from({ length: GAUGE_CELLS - on }, (_, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            ░
          </span>
        ))}
      </span>
    </span>
  );
}

const word = (h: Health) => (h === "none" ? "no data" : h);

export const minutesAgo = (n: number) => (n ? `${n}m ago` : "now");

// The last cell is now: any after the last sample are the silence since.
export function Strip({ cells, delay }: { cells: Health[]; delay: number }) {
  const off = cells.filter((c) => c !== "up").length;
  return (
    <span
      aria-label={
        off === 0
          ? "answered every check"
          : `${off} of ${cells.length} checks off`
      }
      className="strip"
      role="img"
    >
      {cells.map((h, i) => (
        <i
          data-h={h === "up" ? undefined : h}
          key={`${i}-${h}`}
          style={{ animationDelay: `${delay + i * 8}ms` }}
          title={`${minutesAgo(cells.length - 1 - i)} · ${word(h)}`}
        />
      ))}
    </span>
  );
}

export function Lamp({ health }: { health: Health }) {
  return <i className="lamp" data-health={health} />;
}
