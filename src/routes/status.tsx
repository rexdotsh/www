import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import BackLink from "@/components/back-link";
import { Gauge, Strip } from "@/components/fleet";
import {
  type Fleet,
  fmtGb,
  fmtMb,
  fmtUptime,
  type Host,
  pct,
  summarize,
} from "@/lib/fleet";
import { pageMeta, preloadFont } from "@/lib/head";
import { SCALE, sfx } from "@/lib/sfx";
import { getJson } from "@/lib/utils";
import newsreaderItalicWoff2 from "../fonts/newsreader-italic-core.woff2?url";
import bodyCss from "../fonts-body.css?url";
import statusCss from "../status.css?url";

const DESCRIPTION = "four machines and what they run.";

// A server fn so client-side navigation doesn't pull cloudflare:workers into the browser bundle.
const getFleet = createServerFn({ method: "GET" }).handler(async () => {
  const { fleetSnapshot } = await import("@/server/api");
  return fleetSnapshot();
});

export const Route = createFileRoute("/status")({
  component: StatusPage,
  // `now` rides along so the server and the hydrating client start the clock
  // at the same moment.
  loader: async () => ({ fleet: await getFleet(), now: Date.now() }),
  head: ({ matches }) => ({
    meta: pageMeta({
      description: DESCRIPTION,
      image: "/og/workshop.png",
      matches,
      title: "the workshop",
    }),
    links: [
      { rel: "stylesheet", href: bodyCss },
      { rel: "stylesheet", href: statusCss },
      preloadFont(newsreaderItalicWoff2),
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, max-age=0",
    "Cloudflare-CDN-Cache-Control": "public, max-age=30",
  }),
});

const WORDS =
  "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
    " "
  );
const words = (n: number) => WORDS[n] ?? String(n);

const TICK_MS = 30_000;

const ago = (then: number, now: number) => {
  const m = Math.max(0, Math.floor((now - then) / 60_000));
  return m < 1
    ? `${Math.max(0, Math.round((now - then) / 1000))}s`
    : m < 60
      ? `${m}m`
      : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;
};

const wobble = (f: Fleet): Fleet => ({
  ...f,
  measuredAt: Date.now() - 600,
  hosts: f.hosts.map((h) => {
    if (h.health !== "up") return h;
    const cpu = Math.min(
      99,
      Math.max(1, h.cpu + Math.round((Math.random() - 0.5) * 9))
    );
    return {
      ...h,
      cpu,
      cpuSpark: [...h.cpuSpark.slice(1), cpu],
      lastSeen: Date.now() - 600,
    };
  }),
});

function useLiveFleet(initial: Fleet) {
  const [fleet, setFleet] = useState(initial);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (initial.mock) return setFleet(wobble);
      void getJson<Fleet>("/api/fleet").then((f) => f && setFleet(f));
    };
    const tick = setInterval(refresh, TICK_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [initial.mock]);
  return fleet;
}

// The clock ticks every second but only a few strings read it: keep it in
// context so the tick re-renders those, not the page.
const Now = createContext(0);

function NowProvider({
  children,
  initial,
}: {
  children: ReactNode;
  initial: number;
}) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const clock = setInterval(() => {
      if (document.visibilityState === "visible") setNow(Date.now());
    }, 1000);
    return () => clearInterval(clock);
  }, []);
  return <Now value={now}>{children}</Now>;
}

function Live({ children }: { children: (now: number) => ReactNode }) {
  return children(use(Now));
}

function StatusPage() {
  const { fleet: initial, now } = Route.useLoaderData();
  const fleet = useLiveFleet(initial);
  const sum = summarize(fleet);
  const [channel, select] = useState(0);
  const host = fleet.hosts[channel];
  const services = fleet.services.filter((s) => s.host === host.id);
  return (
    <NowProvider initial={now}>
      <main className="paper min-h-dvh text-ink px-4 py-12 md:py-14">
        <div className="bench mx-auto max-w-[850px]">
          <BackLink to="/">home</BackLink>
          <header>
            <h1>
              the{" "}
              <span style={{ viewTransitionName: "workshop" }}>workshop</span>
              <span className="text-rose">.</span>
            </h1>
            <p>
              {words(sum.hosts)} machines, <br />
              {sum.answering} of {sum.services} services answering
            </p>
          </header>
          <section className="scope rise" aria-label="machine monitor">
            <div className="maker">
              <i /> <span>cpu monitor &nbsp; / &nbsp; 04 ch</span>
              <b />
              <span>
                {fleet.mock ? (
                  "demo"
                ) : fleet.measuredAt ? (
                  <Live>
                    {(at) => `measured ${ago(fleet.measuredAt, at)} ago`}
                  </Live>
                ) : (
                  "no data"
                )}
              </span>
              <i />
            </div>
            <Screen hosts={fleet.hosts} />
            <div className="switches">
              {fleet.hosts.map((h, i) => (
                <button
                  type="button"
                  aria-controls="readout"
                  aria-pressed={channel === i}
                  key={h.id}
                  onClick={() => {
                    select(i);
                    sfx("tick", SCALE[i]);
                  }}
                >
                  <span>0{i + 1}</span>
                  {h.id}
                </button>
              ))}
            </div>
          </section>
          <section id="readout" aria-label="machine details">
            <div className="readout-head">
              <h2>
                {host.id} <em>{host.role}</em>
              </h2>
              <span>
                {host.health === "up" ? (
                  <Live>{(at) => `up ${fmtUptime(host.upSince, at)}`}</Live>
                ) : (
                  host.health
                )}
              </span>
            </div>
            <p>{host.spec}</p>
            {host.health === "up" ? (
              <div className="measures">
                <div>
                  load average
                  <strong>
                    {host.load.map((v) => v.toFixed(2)).join(" ")}
                  </strong>
                  <small>1 · 5 · 15 min</small>
                </div>
                <Meter
                  label="memory"
                  fmt={fmtMb}
                  used={host.memUsed}
                  total={host.memTotal}
                />
                <Meter
                  label="disk"
                  fmt={fmtGb}
                  used={host.diskUsed}
                  total={host.diskTotal}
                />
              </div>
            ) : null}
            <div className="beat">
              heartbeat <Strip cells={host.beats.slice(-30)} delay={0} />
              <span>
                {host.lastSeen ? (
                  <Live>{(at) => `seen ${ago(host.lastSeen, at)} ago`}</Live>
                ) : (
                  "never seen"
                )}
              </span>
            </div>
            {services.length ? (
              <details key={host.id}>
                <summary>
                  {services.length}{" "}
                  {services.length === 1 ? "service" : "services"} ·{" "}
                  {host.containers} containers
                </summary>
                {services.map((s) => (
                  <div className="service" key={s.id}>
                    <span>{s.id}</span>
                    <span>{s.blurb}</span>
                    <span className={s.health === "down" ? "text-rose" : ""}>
                      {s.health}
                    </span>
                  </div>
                ))}
              </details>
            ) : (
              <p className="mt-5">services private</p>
            )}
          </section>
        </div>
      </main>
    </NowProvider>
  );
}

function Meter({
  label,
  used,
  total,
  fmt,
}: {
  label: string;
  used: number;
  total: number;
  fmt: (n: number) => string;
}) {
  return (
    <div>
      {label} · {pct(used, total)}%
      <strong>
        {fmt(used)} / {fmt(total)}
      </strong>
      <Gauge total={total} used={used} />
    </div>
  );
}

function Screen({ hosts }: { hosts: Host[] }) {
  const [back, setBack] = useState(0);
  const n = hosts[0].cpuSpark.length - 1;
  const position = (n - back) / n;
  const label = back === 0 ? "latest" : `${back} back`;
  const value = (host: Host) =>
    host.health === "up" ? `${host.cpuSpark.at(-1 - back)}%` : host.health;
  return (
    <div className="glass">
      <div className="scope-key">
        <span>channel</span>
        <span>{n + 1} samples · drag to inspect</span>
        <button
          type="button"
          onClick={() => setBack(0)}
          aria-label="return to latest sample"
        >
          {back ? "reset" : "latest"}
        </button>
      </div>
      <div className="traces">
        {hosts.map((host, i) => {
          const data = host.cpuSpark;
          const peak = Math.max(10, ...data);
          const y = (v: number) => 92 - (82 * v) / peak;
          return (
            <div className="trace" key={host.id}>
              <div>
                <span>0{i + 1}</span> {host.id}
                <small>
                  {host.health === "up" ? `0–${peak}%` : host.health}
                </small>
              </div>
              <div className="plot">
                {host.health === "up" ? (
                  <>
                    <svg
                      viewBox="0 0 600 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <polyline
                        points={data
                          .map((v, j) => `${(600 * j) / n},${y(v)}`)
                          .join(" ")}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    <i
                      style={{
                        left: `${100 * position}%`,
                        top: `${y(data[n - back])}%`,
                      }}
                    />
                  </>
                ) : null}
              </div>
              <strong>{value(host)}</strong>
            </div>
          );
        })}
        <div className="scan">
          <span style={{ left: `${100 * position}%` }} />
          <input
            aria-label="cpu sample"
            aria-valuetext={`${label}, ${hosts.map((h) => `${h.id} ${value(h)}`).join(", ")}`}
            type="range"
            min={0}
            max={n}
            value={n - back}
            onChange={(e) => setBack(n - e.currentTarget.valueAsNumber)}
          />
        </div>
      </div>
      <div className="scope-key">
        <span>cpu %</span>
        <span className="ruler" />
        <span>{label}</span>
      </div>
    </div>
  );
}
