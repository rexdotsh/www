import { useState } from "react";
import Segmented from "@/components/lab/segmented";

type Clock = "pts" | "dts";

const END_S = 8;
const SWITCH_S = 3;
const SHIFT_S = 1.09;
const TAPS = [
  { at: 0, kind: "open", first: 0.038, last: 0.45 },
  { at: 2, kind: "back", first: 0.16, last: 0.5 },
  { at: 4, kind: "open", first: 0.038, last: 0.45 },
  { at: 6, kind: "back", first: 0.16, last: 0.5 },
] as const;

// The simulator only writes a frame when the screen changes.
const FRAMES = TAPS.flatMap((tap) => {
  const frames: number[] = [];
  for (let t = tap.first; t <= tap.last; t += 1 / 60) {
    frames.push(tap.at + t);
  }
  return frames;
});

const stamp = (t: number, clock: Clock) =>
  clock === "dts" && t > SWITCH_S ? t - SHIFT_S : t;
const x = (t: number) => `${(t / END_S) * 100}%`;
const reading = (seconds: number) =>
  seconds < 1 ? `${Math.round(seconds * 1000)} ms` : `${seconds.toFixed(2)} s`;

export default function TapToFrame() {
  const [clock, setClock] = useState<Clock>("pts");
  const stamped = FRAMES.map((t) => stamp(t, clock));
  const matches = TAPS.map((tap) => {
    const after = stamped.filter((t) => t >= tap.at);
    return after.length > 0 ? Math.min(...after) : null;
  });

  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">tap → first changed frame</span>
        <Segmented
          label="frame times"
          onChange={setClock}
          options={[
            ["pts", "presentation times"],
            ["dts", "decode times"],
          ]}
          value={clock}
        />
      </div>
      <div
        className="lab-tap"
        role="img"
        aria-label={`taps read ${matches.map((m, i) => (m === null ? "no response" : reading(m - TAPS[i].at))).join(", ")}`}
      >
        <span
          aria-hidden="true"
          className="lab-tap-switch"
          data-on={clock === "dts" ? "" : undefined}
          style={{ left: x(SWITCH_S) }}
        >
          <span>ffmpeg falls back to dts</span>
        </span>
        {TAPS.map((tap, index) => {
          const match = matches[index];
          return (
            <span aria-hidden="true" key={tap.at}>
              <span className="lab-tap-mark" style={{ left: x(tap.at) }}>
                <span>{tap.kind}</span>
              </span>
              {match === null ? (
                <span
                  className="lab-tap-read"
                  data-bad=""
                  style={{ left: x(tap.at) }}
                >
                  no response
                </span>
              ) : (
                <>
                  <span
                    className="lab-tap-span"
                    data-bad={match - tap.at > 0.6 ? "" : undefined}
                    style={{
                      left: x(tap.at),
                      width: `calc(${x(match)} - ${x(tap.at)})`,
                    }}
                  />
                  <span
                    className="lab-tap-read"
                    data-bad={match - tap.at > 0.6 ? "" : undefined}
                    style={{ left: x(tap.at) }}
                  >
                    {reading(match - tap.at)}
                  </span>
                </>
              )}
            </span>
          );
        })}
        <span aria-hidden="true" className="lab-tap-frames">
          {FRAMES.map((t, index) => (
            <span
              className="lab-tap-frame"
              data-moved={stamp(t, clock) !== t ? "" : undefined}
              key={index}
              style={{ left: x(stamp(t, clock)) }}
            />
          ))}
        </span>
        <span aria-hidden="true" className="lab-tap-axis">
          {[0, 2, 4, 6, 8].map((t) => (
            <span key={t} style={{ left: x(t) }}>
              {t} s
            </span>
          ))}
        </span>
      </div>
      <figcaption className="lab-caption">
        A toy recording: four taps, and a frame (the grey ticks) only when the
        screen changes. With decode times, every frame after the switch lands
        1.09 s early, so the open's own frames sit before its tap and the next
        change gets matched instead. In the real recording the switch came 13 s
        in; opens read 1.66–1.74 s and the last taps were refused.
      </figcaption>
    </figure>
  );
}
