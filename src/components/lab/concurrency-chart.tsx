import { useState } from "react";
import Segmented from "@/components/lab/segmented";
import { SCALE, sfx } from "@/lib/sfx";

interface Bench {
  busiest: number;
  device: string;
  diffs: number[];
  hi: number;
  load: number;
  lo: number;
  note?: string;
  verdict: string;
}

// A/A benches from the lab, 5 Dec: one iOS release build on both sides, cold
// start to the splash-hide mark, 8 pairs each, the busy-host guard lifted.
const LEVELS: Record<string, Bench[]> = {
  "1": [
    {
      device: "iPhone 17",
      verdict: "same",
      lo: -0.36,
      hi: 0.82,
      diffs: [1.61, -0.1, -0.81, 0.19, 0.52, -0.18, -0.25, 0.42],
      load: 3.4,
      busiest: 8.2,
    },
    {
      device: "iPhone 17",
      verdict: "unclear",
      lo: -0.2,
      hi: 5.58,
      diffs: [3.63, 10.6, 1.19, -0.38, 0.32, -0.99, 0.75, 0.53],
      load: 3.6,
      busiest: 6.7,
      note: "another agent's app was busy during pairs 1–2",
    },
  ],
  "2": [
    {
      device: "iPhone 17",
      verdict: "same",
      lo: -0.96,
      hi: 0.57,
      diffs: [-1.52, 0.09, -0.48, -0.26, 1.31, -1.24, -0.1, 0.54],
      load: 6.2,
      busiest: 7.6,
    },
    {
      device: "iPhone 17 Pro",
      verdict: "same",
      lo: -0.78,
      hi: 0.48,
      diffs: [-0.67, 1.24, -0.62, -0.55, -0.03, -1.05, 0.51, -0.77],
      load: 6.2,
      busiest: 7.6,
    },
  ],
  "3": [
    {
      device: "iPhone 17",
      verdict: "same",
      lo: -0.93,
      hi: 0.73,
      diffs: [-1.76, -0.2, 0.02, -0.62, 1.21, 0.03, -0.48, 1.33],
      load: 7.7,
      busiest: 10.3,
    },
    {
      device: "iPhone 17 Pro",
      verdict: "same",
      lo: -0.55,
      hi: 1.79,
      diffs: [-1.54, 1.17, 2.21, -0.01, -0.91, 2.53, 0.79, 1.25],
      load: 7.7,
      busiest: 10.3,
    },
    {
      device: "iPhone Air",
      verdict: "underpowered",
      lo: -6.04,
      hi: 2.15,
      diffs: [3.41, 2.1, -12.68, 1.31, -0.24, 0.52, 0.16, 1.37],
      load: 7.8,
      busiest: 9,
    },
  ],
  "4": [
    {
      device: "iPhone 17",
      verdict: "underpowered",
      lo: -3.79,
      hi: 6.08,
      diffs: [-7.63, -5.45, 1.77, 0.6, 4.61, 4.76, 0.01, 11.07],
      load: 9,
      busiest: 11.3,
    },
    {
      device: "iPhone 17 Pro",
      verdict: "unclear",
      lo: -2.65,
      hi: 5.58,
      diffs: [-5.69, -0.18, 0.58, 0.41, 5.87, -1.57, -0.56, 10.75],
      load: 9.2,
      busiest: 13.4,
    },
    {
      device: "iPhone 17e",
      verdict: "unclear",
      lo: -0.08,
      hi: 4.09,
      diffs: [0.36, 0.59, -1.35, 3.8, 0.6, 1.57, 1.19, 7.13],
      load: 9.7,
      busiest: 13.4,
    },
    {
      device: "iPhone Air",
      verdict: "underpowered",
      lo: -4.35,
      hi: 2.49,
      diffs: [4.22, -0.95, -8.65, -0.07, -1.73, 1.12, 3.93, -2.6],
      load: 9.1,
      busiest: 11.1,
    },
  ],
  build: [
    {
      device: "iPhone 17",
      verdict: "underpowered",
      lo: -8.72,
      hi: 4.03,
      diffs: [-1.19, 11.04, -0.87, 0.29, -0.74, -16.25, -4.02, -5.04],
      load: 8,
      busiest: 11.6,
    },
    {
      device: "iPhone 17 Pro",
      verdict: "underpowered",
      lo: -8.71,
      hi: 3.41,
      diffs: [-1.9, 9.43, -1.25, 0.02, 0.45, -15.97, -1.98, -6.18],
      load: 8,
      busiest: 11.6,
    },
  ],
  between: [
    {
      device: "iPhone 17",
      verdict: "same",
      lo: -0.5,
      hi: 0.3,
      diffs: [-0.18, -0.22, -0.05, -0.63, 0.77, 0.09, -0.73, 0.09],
      load: 6.5,
      busiest: 7.1,
    },
    {
      device: "iPhone 17 Pro",
      verdict: "same",
      lo: -0.56,
      hi: 0.33,
      diffs: [-0.73, 0.58, -0.14, 0.59, -0.09, -0.18, 0.05, -1.0],
      load: 6.5,
      busiest: 7,
    },
  ],
};

type Extra = "none" | "build" | "between";

const SPAN = 17;
const x = (pct: number) =>
  `${((Math.max(-SPAN, Math.min(SPAN, pct)) + SPAN) / (SPAN * 2)) * 100}%`;
const width = (bench: Bench) => bench.hi - bench.lo;

export default function ConcurrencyChart() {
  const [level, setLevel] = useState(2);
  const [extra, setExtra] = useState<Extra>("none");
  const key = level === 2 && extra !== "none" ? extra : String(level);
  const benches = LEVELS[key];
  const summary = (["1", "2", "3", "4"] as const).map((k) =>
    LEVELS[k].map(width)
  );

  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">timed benches at once on one mac</span>
      </div>
      <div className="lab-slider">
        <label htmlFor="lab-concurrency">
          concurrent benches <b>{level}</b>
        </label>
        <input
          id="lab-concurrency"
          max={4}
          min={1}
          onChange={(event) => {
            const next = Number(event.target.value);
            sfx("tick", SCALE[next]);
            setLevel(next);
          }}
          step={1}
          type="range"
          value={level}
        />
        <span aria-hidden="true" className="lab-slider-bars">
          {summary.map((widths, index) => (
            <span data-on={index + 1 === level ? "" : undefined} key={index}>
              {widths.map((value, bench) => (
                <i key={bench} style={{ bottom: `${(value / 10) * 100}%` }} />
              ))}
              <b>{index + 1}</b>
            </span>
          ))}
        </span>
      </div>
      <div
        className="lab-extra"
        data-off={level === 2 ? undefined : ""}
        inert={level !== 2}
      >
        <span>with a native build</span>
        <Segmented
          label="a native build during the benches"
          onChange={setExtra}
          options={[
            ["none", "none"],
            ["build", "beside"],
            ["between", "between pairs"],
          ]}
          value={extra}
        />
      </div>
      <div className="lab-benches" aria-live="polite">
        {benches.map((bench, index) => (
          <div className="lab-bench" key={`${key}-${index}`}>
            <span className="lab-bench-name">
              {bench.device}
              <span data-verdict={bench.verdict}>
                {bench.verdict} · {width(bench).toFixed(1)} pts
              </span>
            </span>
            <span aria-hidden="true" className="lab-bench-track">
              <span
                className="lab-same"
                style={{ left: x(-2), right: `calc(100% - ${x(2)})` }}
              />
              <span className="lab-zero" style={{ left: x(0) }} />
              <span
                className="lab-diffs-interval"
                style={{
                  left: x(bench.lo),
                  width: `calc(${x(bench.hi)} - ${x(bench.lo)})`,
                }}
              />
              {bench.diffs.map((diff, pair) => (
                <span
                  className="lab-diffs-dot"
                  key={pair}
                  style={{ left: x(diff) }}
                />
              ))}
            </span>
            {bench.note ? (
              <span className="lab-bench-note">{bench.note}</span>
            ) : null}
          </div>
        ))}
        <span aria-hidden="true" className="lab-diffs-ticks">
          <span style={{ left: x(-15) }}>−15%</span>
          <span style={{ left: x(0) }}>0</span>
          <span style={{ left: x(15) }}>+15%</span>
        </span>
      </div>
      <div className="lab-stats">
        <span>
          other processes <b>{benches[0].load}</b> cores on average, up to{" "}
          <b>{Math.max(...benches.map((bench) => bench.busiest))}</b> of 18
        </span>
      </div>
      <figcaption className="lab-caption">
        Every bench is an A/A, so the right answer is always zero. Dots are the
        eight pairs, the band is the 95% interval and the dots by the slider are
        each bench's interval width at every level, from 0 to 10 points. No
        level gave a false verdict; they stopped deciding.
      </figcaption>
    </figure>
  );
}
