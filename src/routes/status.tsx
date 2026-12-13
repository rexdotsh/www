import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  use,
  useEffect,
  useState,
} from "react";
import BackLink from "@/components/back-link";
import {
  Gauge,
  Lamp,
  minutesAgo,
  Sparkline,
  Strip,
  useTween,
} from "@/components/fleet";
import {
  fleetStatus,
  type FleetStatus,
  fmtGb,
  fmtMb,
  fmtUptime,
  pct,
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
  return fleetStatus(await fleetSnapshot());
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

function useLiveFleet(initial: FleetStatus) {
  const [fleet, setFleet] = useState(initial);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void getJson<FleetStatus>("/api/fleet?view=status").then(
        (f) => f && setFleet(f)
      );
    };
    const tick = setInterval(refresh, TICK_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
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

const rise = (ms: number) => ({ animationDelay: `${ms}ms` });

function StatusPage() {
  const { fleet: initial, now } = Route.useLoaderData();
  const fleet = useLiveFleet(initial);
  const { hosts, services, answering } = fleet;
  const off = hosts.filter((h) => h.health === "off");

  return (
    <NowProvider initial={now}>
      <main className="min-h-dvh paper px-7 py-10 text-ink md:py-14">
        <div className="tty mx-auto w-full max-w-4xl">
          <BackLink className="rise text-muted text-xs" style={rise(0)} to="/">
            home
          </BackLink>

          <h1 className="mt-8 font-serif-display text-[clamp(2.4rem,7vw,3.2rem)] leading-none">
            the{" "}
            <span
              className="inline-block"
              style={{ viewTransitionName: "workshop" }}
            >
              workshop
            </span>
            <span className="full-stop text-rose">.</span>
          </h1>

          <p className="lead rise mt-2" style={rise(70)}>
            {words(hosts.length)} machines, {words(services)} services,{" "}
            {answering === services
              ? "all answering."
              : answering === 0
                ? "none answering."
                : `${words(answering)} answering.`}
            {off.length > 0 ? (
              <span className="text-muted">
                {" "}
                {off.map((h) => h.id).join(", ")}{" "}
                {off.length === 1 ? "is" : "are"} off, as usual.
              </span>
            ) : null}
          </p>

          <div className="panels mt-10 grid gap-x-6 gap-y-7 lg:grid-cols-2">
            {hosts.map((host, i) => (
              <Panel
                delay={320 + i * 100}
                host={host}
                key={host.id}
                note={SCALE[i]}
              />
            ))}
          </div>

          <footer className="rise mt-10 text-faint" style={rise(780)}>
            <p>
              {fleet.measuredAt ? (
                <>
                  measured <Live>{(at) => ago(fleet.measuredAt, at)}</Live> ago
                </>
              ) : (
                "nothing measured yet"
              )}
            </p>
          </footer>
        </div>
      </main>
    </NowProvider>
  );
}

function Panel({
  delay,
  host,
  note,
}: {
  delay: number;
  host: FleetStatus["hosts"][number];
  note: number;
}) {
  const { services } = host;
  const off = host.health === "off";
  const quiet = off || host.health === "down";
  const [os, ...spec] = host.spec.split(" · ");

  return (
    <article
      className="panel rise"
      data-health={host.health}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") sfx("tick", note);
      }}
      style={{ ...rise(delay), "--label": host.id.length } as CSSProperties}
    >
      <h2 className="panel-title">
        <Lamp health={host.health} />
        {host.id}
      </h2>
      <p className="panel-role">{host.role}</p>
      <p className="mt-0.5 text-[11px] text-faint">
        {spec.length > 0 ? (
          <>
            <span className="max-sm:hidden">{os} · </span>
            {spec.join(" · ")}
          </>
        ) : (
          os
        )}
      </p>

      <div className="vitals mt-5">
        <Vital
          label="cpu"
          num={host.cpu}
          quiet={quiet}
          render={(v) => [String(Math.round(v)), "%"]}
          sub={
            quiet ? "—" : `load ${host.load.map((l) => l.toFixed(2)).join(" ")}`
          }
        >
          <Sparkline
            className={quiet ? "text-faint" : "text-rose"}
            data={host.cpuSpark}
            delay={delay + 200}
            max={100}
            scrub={quiet ? undefined : (v, ago) => `${v}% · ${minutesAgo(ago)}`}
          />
        </Vital>
        <Vital
          label="memory"
          num={host.memUsed}
          quiet={quiet}
          render={(v) => [fmtMb(v), `${pct(v, host.memTotal)}%`]}
          sub={`of ${fmtMb(host.memTotal)}`}
        >
          <Gauge total={host.memTotal} used={host.memUsed} />
        </Vital>
        <Vital
          label="disk"
          num={host.diskUsed}
          quiet={quiet}
          render={(v) => [fmtGb(v), `${pct(v, host.diskTotal)}%`]}
          sub={`of ${fmtGb(host.diskTotal)}`}
        >
          <Gauge total={host.diskTotal} used={host.diskUsed} />
        </Vital>
      </div>

      <p className="panel-beat mt-4">
        <span className="k">heartbeat</span>
        <Strip cells={host.beats} delay={delay + 300} />
        <span className="v">
          {quiet ? (
            host.health
          ) : (
            <Live>{(now) => `up ${fmtUptime(host.upSince, now)}`}</Live>
          )}
        </span>
      </p>

      <p className="panel-foot text-[11px]">
        <span className="max-sm:hidden">
          {services === 0
            ? "services private"
            : `${words(services)} ${services === 1 ? "service" : "services"}`}
          {" · "}
        </span>
        {host.containers > 0
          ? `${host.containers} ${host.containers === 1 ? "container" : "containers"} · `
          : ""}
        <Live>
          {(now) => (
            <span
              className={
                !quiet && now - host.lastSeen <= 150_000
                  ? "text-rose"
                  : undefined
              }
            >
              {host.lastSeen
                ? `${off ? "last seen" : "seen"} ${ago(host.lastSeen, now)} ago`
                : "never seen"}
            </span>
          )}
        </Live>
      </p>
    </article>
  );
}

function Vital({
  children,
  label,
  num,
  quiet,
  render,
  sub,
}: {
  children: ReactNode;
  label: string;
  num: number;
  quiet: boolean;
  render: (v: number) => [string, string];
  sub: string;
}) {
  const { value: v, moving } = useTween(num);
  const [value, unit] = render(v);
  return (
    <div className="vital">
      <p className="vital-label">{label}</p>
      {quiet ? (
        <p className="vital-value">—</p>
      ) : (
        <p className="vital-value" data-moving={moving ? "" : undefined}>
          {value}
          <small>{unit}</small>
        </p>
      )}
      <div className="vital-bar">{children}</div>
      <p className="vital-sub">{sub}</p>
    </div>
  );
}
