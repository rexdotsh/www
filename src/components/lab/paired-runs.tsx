import { useRef, useState } from "react";
import Segmented from "@/components/lab/segmented";
import { useInView } from "@/lib/use-in-view";

type Mode = "alone" | "build";

// Two A/A benches from the lab (the same release build on both sides), iPhone 17
// simulator, cold start to the splash-hide mark, median of 2 launches per block.
const RUNS = {
  alone: {
    pairs: [
      [2022.4, 2055.0],
      [2016.1, 2014.0],
      [2031.3, 2014.9],
      [2041.6, 2045.5],
      [2006.4, 2016.8],
      [2014.6, 2011.0],
      [2017.2, 2012.2],
      [1991.7, 2000.1],
    ],
    interval: [-0.36, 0.82],
    estimate: 0.17,
    verdict: "same (±2%)",
    note: "Alone on the Mac: other processes held 3.4 cores on average",
  },
  build: {
    pairs: [
      [2360.5, 2332.5],
      [2184.7, 2425.8],
      [2210.0, 2190.8],
      [2194.3, 2200.6],
      [2200.4, 2184.2],
      [2631.9, 2204.3],
      [2288.5, 2196.5],
      [2918.3, 2771.2],
    ],
    interval: [-8.72, 4.03],
    estimate: -2.35,
    verdict: "underpowered (~78 pairs needed)",
    note: "Beside a native Android build at background priority, and a second bench",
  },
} as const;

const MS_MIN = 1950;
const MS_MAX = 3050;
const PCT = 20;
const y = (ms: number) => `${((ms - MS_MIN) / (MS_MAX - MS_MIN)) * 100}%`;
const x = (pct: number) => `${((pct + PCT) / (PCT * 2)) * 100}%`;
const signed = (value: number) =>
  `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(1)}%`;

export default function PairedRuns() {
  const [mode, setMode] = useState<Mode>("alone");
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, true);
  const run = RUNS[mode];
  const diffs = run.pairs.map(([a, b]) => (b / a - 1) * 100);

  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">an a/a: the same build on both sides</span>
        <Segmented
          label="what else ran on the mac"
          onChange={setMode}
          options={[
            ["alone", "alone"],
            ["build", "beside a build"],
          ]}
          value={mode}
        />
      </div>
      <div
        className="lab-pairs"
        data-seen={seen ? "" : undefined}
        key={mode}
        ref={ref}
      >
        <div className="lab-pairs-plot">
          <span aria-hidden="true" className="lab-pairs-scale">
            <span style={{ bottom: y(2000) }}>2.0 s</span>
            <span style={{ bottom: y(2500) }}>2.5 s</span>
            <span style={{ bottom: y(3000) }}>3.0 s</span>
          </span>
          {run.pairs.map(([a, b], index) => {
            const headFirst = index % 2 === 1;
            return (
              <span
                aria-label={`pair ${index + 1}, ${headFirst ? "b then a" : "a then b"}: a ${Math.round(a)} ms, b ${Math.round(b)} ms`}
                className="lab-pair"
                key={index}
                role="img"
                style={{ animationDelay: `${index * 160}ms` }}
              >
                <span
                  className="lab-pair-line"
                  style={{
                    bottom: y(Math.min(a, b)),
                    height: `calc(${y(Math.max(a, b))} - ${y(Math.min(a, b))})`,
                  }}
                />
                <span
                  className="lab-pair-dot"
                  data-side="a"
                  style={{ bottom: y(a), left: headFirst ? "62%" : "38%" }}
                />
                <span
                  className="lab-pair-dot"
                  data-side="b"
                  style={{ bottom: y(b), left: headFirst ? "38%" : "62%" }}
                />
                <span className="lab-pair-order">
                  {headFirst ? "ba" : "ab"}
                </span>
              </span>
            );
          })}
        </div>
        <div className="lab-diffs">
          <span className="lab-diffs-label">b vs a, per pair</span>
          <span aria-hidden="true" className="lab-diffs-track">
            <span
              className="lab-same"
              style={{ left: x(-2), right: `calc(100% - ${x(2)})` }}
            />
            <span className="lab-zero" style={{ left: x(0) }} />
            <span
              className="lab-diffs-interval"
              style={{
                left: x(run.interval[0]),
                width: `calc(${x(run.interval[1])} - ${x(run.interval[0])})`,
              }}
            />
            {diffs.map((diff, index) => (
              <span
                className="lab-diffs-dot"
                key={index}
                style={{ left: x(diff), animationDelay: `${index * 160}ms` }}
              />
            ))}
          </span>
          <span aria-hidden="true" className="lab-diffs-ticks">
            <span style={{ left: x(-PCT) }}>−20%</span>
            <span style={{ left: x(0) }}>0</span>
            <span style={{ left: x(PCT) }}>+20%</span>
          </span>
        </div>
      </div>
      <div className="lab-stats" aria-live="polite">
        <span>
          <b>{signed(run.estimate)}</b> [{signed(run.interval[0])} …{" "}
          {signed(run.interval[1])}]
        </span>
        <span>{run.verdict}</span>
        <span>
          pairs {signed(Math.min(...diffs))} … {signed(Math.max(...diffs))}
        </span>
      </div>
      <figcaption className="lab-caption">
        {run.note}. Each column is one pair, a then b or b then a; the band
        under it is doubletake's 95% interval for the difference. The true
        difference is zero in both.
      </figcaption>
    </figure>
  );
}
