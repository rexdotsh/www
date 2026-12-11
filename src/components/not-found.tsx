import { Link } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useRef } from "react";
import BackLink from "@/components/back-link";
import TintStrips from "@/components/tint-strips";
import { reducedMotion } from "@/lib/utils";

const GRID = [
  [1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1],
  [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
  [1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1],
  [0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1],
  [0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1],
];

const ROWS = GRID.length;
const COLS = GRID[0].length;
const REPEL_RADIUS = 120;
const REPEL_STRENGTH = 4000;

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return (s - 1) / 2_147_483_646;
  };
}

const SCATTER_OFFSETS = (() => {
  const rand = seededRandom(404);
  return Array.from({ length: ROWS * COLS }, () => ({
    x: (rand() - 0.5) * 600,
    y: (rand() - 0.5) * 400,
  }));
})();

function forEachCell(
  fn: (el: HTMLSpanElement, r: number, c: number) => void,
  cells: (HTMLSpanElement | null)[]
) {
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (!GRID[r][c]) continue;
      const el = cells[r * COLS + c];
      if (el) fn(el, r, c);
    }
  }
}

function Bloom() {
  return (
    <svg
      aria-hidden="true"
      className="lost-bloom"
      viewBox="0 0 19 22"
      shapeRendering="crispEdges"
    >
      <path
        fill="var(--muted)"
        d="M9 22v-6H6v-1H4v-2H3v-2h3v1h2v1h1V8h1v10h1v-2h2v-1h4v2h-1v2h-2v1h-4v2Z"
      />
      <path
        fill="var(--rose-1)"
        d="M5 1h2v1h1V1h2V0h4v2h1v4h-1v2h-2v1H7V8H6V6H5Z"
      />
      <path
        fill="var(--rose-3)"
        d="M5 1h2v1h1v2h2v1h2v1h1v2h-2V7H9V6H7V5H5zm5-1h4v1h-3v1h-1v1H9V1h1z"
      />
      <path fill="var(--rose-0)" d="M11 2h2v1h-2zm-4 6h5v1H7z" />
    </svg>
  );
}

export default function NotFoundPage({ to = "/" }: { to?: "/" | "/blog" }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const mousePos = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const repel = () => {
    frame.current = 0;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const cellW = rect.width / COLS;
    const cellH = rect.height / ROWS;
    const mp = mousePos.current;

    forEachCell((el, r, c) => {
      const dx = rect.left + c * cellW + cellW / 2 - (mp?.x ?? 0);
      const dy = rect.top + r * cellH + cellH / 2 - (mp?.y ?? 0);
      const dist = Math.hypot(dx, dy);

      if (mp && dist < REPEL_RADIUS) {
        const force = Math.min(42, REPEL_STRENGTH / (dist * dist + 1));
        const angle = Math.atan2(dy, dx);
        el.style.transform = `translate(${Math.cos(angle) * force}px, ${Math.sin(angle) * force}px)`;
        el.style.opacity = `${Math.max(0.2, dist / REPEL_RADIUS)}`;
      } else {
        el.style.transform = "translate(0px, 0px)";
        el.style.opacity = "1";
      }
    }, cellRefs.current);
  };

  const setPointer = (pos: { x: number; y: number } | null) => {
    mousePos.current = pos;
    if (!frame.current && !reducedMotion()) {
      frame.current = requestAnimationFrame(repel);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- visual effect
    <main
      className="fixed inset-0 overflow-x-hidden overflow-y-auto paper text-ink"
      onMouseLeave={() => setPointer(null)}
      onMouseMove={(e) => setPointer({ x: e.clientX, y: e.clientY })}
      onTouchEnd={() => setPointer(null)}
      onTouchMove={(e) =>
        setPointer({ x: e.touches[0].clientX, y: e.touches[0].clientY })
      }
    >
      <div className="flex min-h-full flex-col items-center justify-center pt-32 pb-10">
        <div
          aria-label="404"
          className="relative w-[min(448px,85vw)]"
          ref={containerRef}
          role="img"
          style={{ aspectRatio: `${COLS} / ${ROWS}` }}
        >
          {GRID.flatMap((row, r) =>
            row.map((cell, c) => {
              if (!cell) return null;
              const idx = r * COLS + c;
              const { x, y } = SCATTER_OFFSETS[idx];
              return (
                <span
                  className="lost-pixel absolute bg-rose bg-clip-content p-px"
                  key={idx}
                  ref={(el) => {
                    cellRefs.current[idx] = el;
                  }}
                  style={
                    {
                      left: `${(c / COLS) * 100}%`,
                      top: `${(r / ROWS) * 100}%`,
                      width: `${(1 / COLS) * 100}%`,
                      height: `${(1 / ROWS) * 100}%`,
                      "--scatter": `${x}px ${y}px`,
                    } as CSSProperties
                  }
                >
                  {r === 0 && c === 8 ? <Bloom /> : null}
                </span>
              );
            })
          )}
        </div>
        <h1 className="rise mt-10 font-serif-display text-4xl">
          {to === "/" ? "page" : "post"} not found
          <span className="text-rose">.</span>
        </h1>
        <nav
          aria-label="other pages"
          className="rise mt-4 flex items-center gap-6 font-mono text-muted text-xs"
        >
          <BackLink className="py-3" to={to}>
            {to === "/" ? "home" : "writing"}
          </BackLink>
          {to === "/" ? (
            <Link className="py-3 hover:text-rose" to="/blog">
              writing
            </Link>
          ) : (
            <Link className="py-3 hover:text-rose" to="/">
              home
            </Link>
          )}
          <Link className="py-3 hover:text-rose" to="/status">
            workshop
          </Link>
        </nav>
      </div>
      <TintStrips />
    </main>
  );
}
