import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/back-link";
import TintStrips from "@/components/tint-strips";
import { reducedMotion } from "@/lib/utils";

const GRID = [
  "#  #  ####  #  #",
  "#  #  #  #  #  #",
  "####  #  #  ####",
  "   #  #  #     #",
  "   #  ####     #",
];

const ROWS = GRID.length;
const COLS = GRID[0].length;
const REPEL_RADIUS = 120;
const REPEL_STRENGTH = 4000;

const CELLS = (() => {
  let s = 404;
  const rand = () => {
    s = (s * 16_807) % 2_147_483_647;
    return (s - 1) / 2_147_483_646;
  };
  return GRID.flatMap((row, r) =>
    Array.from(row, (ch, c) => ({
      ch,
      r,
      c,
      x: (rand() - 0.5) * 600,
      y: (rand() - 0.5) * 400,
    }))
  ).filter(({ ch }) => ch === "#");
})();

const GLYPHS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";

function ScrambleLink({ text, to }: { text: string; to: "/" | "/blog" }) {
  const [display, setDisplay] = useState(text);
  const ref = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => () => clearInterval(ref.current), []);

  const stop = () => {
    clearInterval(ref.current);
    setDisplay(text);
  };

  const start = () => {
    let t = 0;
    stop();
    ref.current = setInterval(() => {
      if (t >= text.length) return stop();
      setDisplay(
        Array.from(text, (ch, i) =>
          ch === " " || i < t
            ? ch
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        ).join("")
      );
      t += 1 / 3;
    }, 30);
  };

  return (
    <BackLink
      className="rise mt-6 font-mono text-muted text-xs"
      onMouseEnter={start}
      onMouseLeave={stop}
      style={{ animationDelay: "900ms" }}
      to={to}
    >
      {display}
    </BackLink>
  );
}

export default function NotFoundPage({ to = "/" }: { to?: "/" | "/blog" }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mousePos = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  const cellsRef = useRef<NodeListOf<HTMLSpanElement> | null>(null);

  useEffect(() => {
    const cells = containerRef.current?.querySelectorAll("span");
    if (!cells) return;

    const assembleTimeout = setTimeout(() => {
      for (const el of cells) {
        el.style.transition =
          "transform 0.8s var(--ease-spring), opacity 0.6s ease-out";
        el.style.transform = "translate(0px, 0px)";
        el.style.opacity = "1";
      }
    }, 100);

    const interactiveTimeout = setTimeout(() => {
      cellsRef.current = cells;
      for (const el of cells) {
        el.style.transition = "transform 0.3s ease-out, opacity 0.3s ease-out";
      }
    }, 1000);

    return () => {
      cellsRef.current = null;
      clearTimeout(assembleTimeout);
      clearTimeout(interactiveTimeout);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const repel = () => {
    frame.current = 0;
    const container = containerRef.current;
    const cells = cellsRef.current;
    if (!container || !cells) return;

    const rect = container.getBoundingClientRect();
    const cellW = rect.width / COLS;
    const cellH = rect.height / ROWS;
    const mp = mousePos.current;

    for (const [i, { r, c }] of CELLS.entries()) {
      const el = cells[i];
      const dx = rect.left + c * cellW + cellW / 2 - (mp?.x ?? 0);
      const dy = rect.top + r * cellH + cellH / 2 - (mp?.y ?? 0);
      const dist = Math.hypot(dx, dy);

      if (mp && dist < REPEL_RADIUS) {
        const force = REPEL_STRENGTH / (dist * dist + 1);
        const angle = Math.atan2(dy, dx);
        el.style.transform = `translate(${Math.cos(angle) * force}px, ${Math.sin(angle) * force}px)`;
        el.style.opacity = `${Math.max(0.2, dist / REPEL_RADIUS)}`;
      } else {
        el.style.transform = "translate(0px, 0px)";
        el.style.opacity = "1";
      }
    }
  };

  const setPointer = (pos: { x: number; y: number } | null) => {
    mousePos.current = pos;
    if (cellsRef.current && !frame.current && !reducedMotion()) {
      frame.current = requestAnimationFrame(repel);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- visual effect
    <main
      className="fixed inset-0 overflow-hidden paper text-ink"
      onMouseLeave={() => setPointer(null)}
      onMouseMove={(e) => setPointer({ x: e.clientX, y: e.clientY })}
      onTouchEnd={() => setPointer(null)}
      onTouchMove={(e) =>
        setPointer({ x: e.touches[0].clientX, y: e.touches[0].clientY })
      }
    >
      <div className="flex h-full flex-col items-center justify-center">
        <div
          aria-label="404"
          className="relative w-[min(448px,85vw)]"
          ref={containerRef}
          role="img"
          style={{ aspectRatio: `${COLS} / ${ROWS}` }}
        >
          {CELLS.map(({ r, c, x, y }, i) => (
            <span
              className="absolute bg-rose bg-clip-content p-px"
              key={i}
              style={{
                left: `${(c / COLS) * 100}%`,
                top: `${(r / ROWS) * 100}%`,
                width: `${(1 / COLS) * 100}%`,
                height: `${(1 / ROWS) * 100}%`,
                transform: `translate(${x}px, ${y}px)`,
                opacity: 0,
                willChange: "transform, opacity",
              }}
            />
          ))}
        </div>
        <p
          className="rise mt-12 font-mono text-faint text-xs italic"
          style={{ animationDelay: "800ms" }}
        >
          ( no such page. the rose checked. )
        </p>
        <ScrambleLink text={to === "/" ? "home" : "writing"} to={to} />
      </div>
      <TintStrips />
    </main>
  );
}
