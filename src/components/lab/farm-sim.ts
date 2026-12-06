// A toy minute-by-minute replay of six agents sharing one mac. The task mix
// follows the audit: think, build, device work, think, device work, bench.
export type Setup = "shared" | "one-slot" | "two-slots";
type State = "think" | "build" | "device" | "bench" | "wait";

interface Segment {
  end: number;
  start: number;
  state: State;
}

export const DAY_MIN = 720;

const AGENTS = [
  { name: "threads", device: "android" },
  { name: "hitch", device: "android" },
  { name: "latency", device: "android" },
  { name: "cold start", device: "ios-a" },
  { name: "jank", device: "ios-a" },
  { name: "memory", device: "ios-b" },
] as const;

const CYCLE: Exclude<State, "wait">[] = [
  "think",
  "build",
  "device",
  "think",
  "device",
  "bench",
];
const LENGTH: Record<Exclude<State, "wait">, [number, number]> = {
  think: [6, 14],
  build: [1, 2],
  device: [10, 18],
  bench: [24, 44],
};

function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

interface Agent {
  device: string;
  left: number;
  name: string;
  random: () => number;
  since: number;
  state: State;
  step: number;
  want: Exclude<State, "wait">;
}

const length = (agent: Agent, state: Exclude<State, "wait">) => {
  const [lo, hi] = LENGTH[state];
  return Math.round(lo + agent.random() * (hi - lo));
};

export function simulate(setup: Setup) {
  const agents: Agent[] = AGENTS.map((spec, index) => ({
    ...spec,
    device: setup === "shared" ? spec.device : `own-${index}`,
    random: rng(index * 7919 + 17),
    step: index % CYCLE.length,
    state: "wait",
    want: CYCLE[index % CYCLE.length],
    left: 0,
    since: 0,
  }));
  const benchSlots = setup === "two-slots" ? 2 : 1;
  const shared = setup === "shared";
  const timeline: Segment[][] = agents.map(() => []);

  const push = (index: number, state: State, minute: number) => {
    const lane = timeline[index];
    const last = lane.at(-1);
    if (last && last.state === state && last.end === minute) {
      last.end = minute + 1;
    } else {
      lane.push({ start: minute, end: minute + 1, state });
    }
  };

  for (let minute = 0; minute < DAY_MIN; minute++) {
    const busy = (state: State) =>
      agents.filter((agent) => agent.state === state);
    const holdsDevice = (device: string) =>
      agents.some(
        (agent) =>
          agent.device === device &&
          (agent.state === "device" || agent.state === "bench")
      );

    const waiting = agents
      .filter((agent) => agent.state === "wait")
      .toSorted((a, b) => a.since - b.since);

    for (const agent of waiting) {
      const benches = busy("bench").length;
      const builds = busy("build").length;
      let free = true;
      if (agent.want === "build") {
        // With two slots a bench pauses at its next pair, about a minute away.
        free = benches === 0 || (setup === "two-slots" && minute % 2 === 0);
      } else if (agent.want === "device") {
        free = !holdsDevice(agent.device) && (!shared || benches === 0);
      } else if (agent.want === "bench") {
        free =
          !holdsDevice(agent.device) &&
          benches < benchSlots &&
          builds === 0 &&
          (!shared || busy("device").length === 0);
      }
      if (free) {
        agent.state = agent.want;
        agent.left = length(agent, agent.want);
      }
    }

    agents.forEach((agent, index) => {
      push(index, agent.state, minute);
      if (agent.state === "wait") {
        return;
      }
      agent.left -= 1;
      if (agent.left <= 0) {
        agent.step = (agent.step + 1) % CYCLE.length;
        agent.want = CYCLE[agent.step];
        if (agent.want === "think") {
          agent.state = "think";
          agent.left = length(agent, "think");
        } else {
          agent.state = "wait";
          agent.since = minute;
        }
      }
    });
  }

  const share = (state: State) =>
    timeline
      .flat()
      .reduce(
        (sum, seg) => sum + (seg.state === state ? seg.end - seg.start : 0),
        0
      ) /
    (DAY_MIN * agents.length);

  return {
    lanes: AGENTS.map((agent, index) => ({
      name: agent.name,
      device: agents[index].device,
      segments: timeline[index],
    })),
    waitShare: share("wait"),
    benchShare: share("bench"),
  };
}
