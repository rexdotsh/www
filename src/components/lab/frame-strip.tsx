import { useRef, useState } from "react";
import Segmented from "@/components/lab/segmented";
import { useInView } from "@/lib/use-in-view";

type Mode = "both" | "avatar" | "rest";

const MODES = {
  both: {
    fps: 36,
    janky: 0.64,
    cpu: 279,
    note: "A looping avatar and a wiggling button",
  },
  avatar: {
    fps: 12.4,
    janky: 0.036,
    cpu: 123,
    note: "The avatar rests after 6 s; the button still wiggles",
  },
  rest: {
    fps: 0,
    janky: 0,
    cpu: 23,
    note: "Both rest; any touch starts them again",
  },
} as const;

const WINDOW_S = 3;
const SLOTS = WINDOW_S * 60;
const BUDGET_MS = 1000 / 60;
const CEILING_MS = 50;

// Deterministic, so the server and the client draw the same frames.
function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function framesFor(mode: Mode) {
  const { fps, janky } = MODES[mode];
  const random = rng(fps * 1000 + 7);
  const count = Math.round(fps * WINDOW_S);
  const jankyCount = Math.round(count * janky);
  const jankySet = new Set<number>();
  while (jankySet.size < jankyCount) {
    jankySet.add(Math.floor(random() * count));
  }
  return Array.from({ length: count }, (_, index) => {
    const slot = Math.min(
      SLOTS - 1,
      Math.floor(((index + random() * 0.6) / count) * SLOTS)
    );
    const ms = jankySet.has(index) ? 18 + random() * 30 : 5 + random() * 10;
    return { slot, ms };
  });
}

const FRAMES = {
  both: framesFor("both"),
  avatar: framesFor("avatar"),
  rest: framesFor("rest"),
};

export default function FrameStrip() {
  const [mode, setMode] = useState<Mode>("both");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const { cpu, fps, janky, note } = MODES[mode];
  const frames = FRAMES[mode];

  const strip = (copy: number) =>
    frames.map(({ ms, slot }, index) => (
      <span
        className="lab-frame"
        data-janky={ms > BUDGET_MS ? "" : undefined}
        key={`${copy}-${index}`}
        style={{
          left: `${((slot + copy * SLOTS) / (SLOTS * 2)) * 100}%`,
          height: `${(Math.min(ms, CEILING_MS) / CEILING_MS) * 100}%`,
        }}
      />
    ));

  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">an idle tab, nobody touching it</span>
        <Segmented
          label="what is animating"
          onChange={setMode}
          options={[
            ["both", "before"],
            ["avatar", "avatar fixed"],
            ["rest", "both fixed"],
          ]}
          value={mode}
        />
      </div>
      <div
        aria-label={`${fps} frames a second, ${Math.round(janky * 100)}% of them over budget, ${cpu} ms of cpu a second`}
        className="lab-frames"
        data-running={inView && fps > 0 ? "" : undefined}
        ref={ref}
        role="img"
      >
        <span
          className="lab-budget"
          style={{ bottom: `${(BUDGET_MS / CEILING_MS) * 100}%` }}
        >
          <span>16.7 ms</span>
        </span>
        {fps > 0 ? (
          <span className="lab-frames-strip" key={mode}>
            {strip(0)}
            {strip(1)}
          </span>
        ) : (
          <span className="lab-frames-rest">no frames to draw</span>
        )}
      </div>
      <div className="lab-stats" aria-live="polite">
        <span>
          <b>{fps}</b> fps
        </span>
        <span>
          <b>{Math.round(janky * 1000) / 10}%</b> janky
        </span>
        <span>
          <b>{cpu}</b> ms cpu / s
          <span className="lab-meter" aria-hidden="true">
            <span style={{ width: `${(cpu / 300) * 100}%` }} />
          </span>
        </span>
      </div>
      <figcaption className="lab-caption">
        {note}. Each bar is a frame and its height is how long it took; rose
        bars missed the 16.7 ms budget. The numbers are measured on the Android
        emulator; the bars are drawn to match them.
      </figcaption>
    </figure>
  );
}
