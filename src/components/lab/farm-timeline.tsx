import { useRef, useState } from "react";
import { DAY_MIN, type Setup, simulate } from "@/components/lab/farm-sim";
import Segmented from "@/components/lab/segmented";
import { useInView } from "@/lib/use-in-view";

const RUNS = {
  shared: simulate("shared"),
  "one-slot": simulate("one-slot"),
  "two-slots": simulate("two-slots"),
};

const MEASURED: Record<Setup, string> = {
  shared: "36–61% of 72 agent-hours in the audit",
  "one-slot": "60% with five agents",
  "two-slots": "30% with three agents, 35% with five",
};

const LEGEND = [
  ["think", "model + code"],
  ["build", "build"],
  ["device", "device"],
  ["bench", "timed bench"],
  ["wait", "waiting"],
] as const;

export default function FarmTimeline() {
  const [setup, setSetup] = useState<Setup>("shared");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, true);
  const run = RUNS[setup];

  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">six agents, one mac, twelve hours</span>
        <Segmented
          label="setup"
          onChange={setSetup}
          options={[
            ["shared", "shared devices"],
            ["one-slot", "own device"],
            ["two-slots", "+ 2 timed slots"],
          ]}
          value={setup}
        />
      </div>
      <div
        aria-label={`toy replay: agents spend ${Math.round(run.waitShare * 100)}% of their time waiting`}
        className="lab-farm"
        data-play={inView ? "" : undefined}
        key={setup}
        ref={ref}
        role="img"
      >
        {run.lanes.map((lane) => (
          <div className="lab-farm-lane" key={lane.name}>
            <span className="lab-farm-name">
              {lane.name}
              <span>{setup === "shared" ? lane.device : "own"}</span>
            </span>
            <span className="lab-farm-track">
              {lane.segments.map((segment) => (
                <span
                  data-state={segment.state}
                  key={segment.start}
                  style={{
                    left: `${(segment.start / DAY_MIN) * 100}%`,
                    width: `${((segment.end - segment.start) / DAY_MIN) * 100}%`,
                  }}
                />
              ))}
              <span className="lab-farm-cover" />
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="lab-legend">
        {LEGEND.map(([state, text]) => (
          <span key={state}>
            <i data-state={state} />
            {text}
          </span>
        ))}
      </div>
      <div className="lab-stats" aria-live="polite">
        <span>
          toy: <b>{Math.round(run.waitShare * 100)}%</b> waiting
        </span>
        <span>measured: {MEASURED[setup]}</span>
      </div>
      <figcaption className="lab-caption">
        A toy replay, not the logs: each agent loops through thinking, a build,
        device work and a timed bench, and waits whenever what it needs is held.
        In the first setup three agents share an emulator, two share a simulator
        and a bench blocks everything, as on the day. With its own device an
        agent only waits for the timed slot; with two slots a bench also pauses
        between pairs for a queued build.
      </figcaption>
    </figure>
  );
}
