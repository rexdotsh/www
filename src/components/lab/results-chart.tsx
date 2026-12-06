import { useState } from "react";
import Segmented from "@/components/lab/segmented";

interface Row {
  after: string;
  before: string;
  cause: string;
  est: number;
  interval?: [number, number];
  label: string;
  method: string;
  moved: boolean;
  where: string;
}

const ROWS: Row[] = [
  {
    label: "home ready after launch",
    where: "android emu",
    before: "4.16 s",
    after: "1.61 s",
    est: -73.1,
    interval: [-76.2, -70.7],
    method: "16 launches a side; interval on the list's layout mark",
    cause: "the list waited for one request, the splash for an auth sdk",
    moved: true,
  },
  {
    label: "memory after 8 trips to settings and back",
    where: "ios sim",
    before: "+1,513 MiB",
    after: "+7.7 MiB",
    est: -99.5,
    method: "8 pairs, growth over the round trips",
    cause: "a back button pushed a second copy of the whole tab navigator",
    moved: true,
  },
  {
    label: "idle cpu, purchase sheet open",
    where: "android emu",
    before: "419 ms/s",
    after: "48 ms/s",
    est: -88.5,
    method: "4 pairs",
    cause: "a banner's webview kept animating under a full-screen modal",
    moved: true,
  },
  {
    label: "first visit to profile",
    where: "android emu",
    before: "2,730 ms",
    after: "379 ms",
    est: -86.1,
    method: "7 pairs, medians",
    cause: "lazy tabs started their first request on the first press",
    moved: true,
  },
  {
    label: "dark screen before the pack opens",
    where: "android emu",
    before: "3.45 s",
    after: "0.98 s",
    est: -71.6,
    interval: [-82, -61.4],
    method: "4 pairs; interval in seconds, shown as % of before",
    cause: "the animation runtime linked its gl shaders on every view; vulkan",
    moved: true,
  },
  {
    label: "black screen before the pack opens",
    where: "ios sim",
    before: "1.68 s",
    after: "0.55 s",
    est: -67.3,
    interval: [-78, -56.5],
    method: "4 pairs, timed from video; shown as % of before",
    cause: "the intro waited for every card image before it started",
    moved: true,
  },
  {
    label: "idle cpu, onboarding",
    where: "ios sim",
    before: "169 ms/s",
    after: "74 ms/s",
    est: -54.8,
    interval: [-57.4, -51.6],
    method: "8 pairs",
    cause: "an animated webp with its loop count at 0: forever",
    moved: true,
  },
  {
    label: "launch peak memory",
    where: "android emu",
    before: "570 MiB",
    after: "499 MiB",
    est: -15,
    interval: [-21, -10],
    method: "8 pairs",
    cause: "an sdk's manifest set largeHeap, so gc waited",
    moved: true,
  },
  {
    label: "idle cpu, profile tab",
    where: "android emu",
    before: "",
    after: "",
    est: -13.9,
    interval: [-16.3, -11.3],
    method: "8 pairs",
    cause: "every card in the inventory ran its own countdown timer",
    moved: true,
  },
  {
    label: "ios cold start peak memory",
    where: "ios sim",
    before: "157 MiB",
    after: "144 MiB",
    est: -7.9,
    interval: [-11, -4.6],
    method: "8 pairs, under a host lock",
    cause: "a stack of startup changes",
    moved: true,
  },
  {
    label: "time to first frame",
    where: "android emu",
    before: "940 ms",
    after: "896 ms",
    est: -5.3,
    interval: [-9.5, -1.8],
    method: "8 pairs",
    cause: "the same stack: deferred sdks, lazy translations, paused polls",
    moved: true,
  },
  {
    label: "marquee paused off-screen",
    where: "android emu",
    before: "",
    after: "",
    est: -0.7,
    interval: [-1.8, 0.8],
    method: "8 pairs, idle home cpu",
    cause: "right for hidden tabs, did nothing for the screen it was on",
    moved: false,
  },
  {
    label: "rip sound loaded on demand",
    where: "ios sim",
    before: "",
    after: "",
    est: -0.9,
    interval: [-3.3, 1.6],
    method: "18 pairs, js cpu",
    cause: "one audio player per mounted modal looked expensive; it wasn't",
    moved: false,
  },
  {
    label: "marquee edges without a mask view",
    where: "android emu",
    before: "",
    after: "",
    est: -1,
    interval: [-2.7, 0.1],
    method: "8 pairs, idle cpu",
    cause: "unclear, so not worth the change",
    moved: false,
  },
  {
    label: "hidden tabs prerendered at idle",
    where: "ios sim",
    before: "",
    after: "",
    est: 0.1,
    interval: [-4.1, 5.5],
    method: "12 pairs, app-ready mark; js cpu +12%",
    cause: "more work, no gain",
    moved: false,
  },
  {
    label: "lazy native package for the sdk",
    where: "android emu",
    before: "",
    after: "",
    est: 1,
    interval: [-1.8, 3.6],
    method: "8 pairs, launch peak memory",
    cause: "ruled out before the largeHeap flag was found",
    moved: false,
  },
];

const MIN = -100;
const MAX = 10;
const x = (value: number) => `${((value - MIN) / (MAX - MIN)) * 100}%`;
const pct = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(Math.abs(value) < 10 || Math.abs(value) > 99 ? 1 : 0)}%`;

function ResultRow({ row }: { row: Row }) {
  const [lo, hi] = row.interval ?? [row.est, row.est];
  return (
    <details className="lab-result" data-moved={row.moved ? "" : undefined}>
      <summary>
        <span className="lab-result-label">
          {row.label}
          <span className="lab-tag">{row.where}</span>
        </span>
        <span className="lab-result-values">
          {row.before ? `${row.before} → ${row.after}` : null}
        </span>
        <span aria-hidden="true" className="lab-track">
          <span
            className="lab-same"
            style={{ left: x(-2), right: `calc(100% - ${x(2)})` }}
          />
          <span className="lab-zero" style={{ left: x(0) }} />
          {row.interval ? (
            <span
              className="lab-whisker"
              style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }}
            />
          ) : null}
          <span
            className="lab-dot"
            data-open={row.interval ? undefined : ""}
            style={{ left: x(row.est) }}
          />
        </span>
        <span className="lab-result-est">
          {pct(row.est)}
          {row.interval ? ` [${pct(lo)} … ${pct(hi)}]` : " · no interval"}
        </span>
      </summary>
      <p className="lab-result-cause">
        {row.cause}. <span>{row.method}.</span>
      </p>
    </details>
  );
}

export default function ResultsChart() {
  const [show, setShow] = useState<"moved" | "all">("moved");
  const rows = ROWS.filter((row) => show === "all" || row.moved);
  return (
    <figure className="lab">
      <div className="lab-head">
        <span className="lab-title">before → after, 95% intervals</span>
        <Segmented
          label="rows"
          onChange={setShow}
          options={[
            ["moved", "what moved"],
            ["all", "+ what didn't"],
          ]}
          value={show}
        />
      </div>
      <div aria-hidden="true" className="lab-axis">
        {[-100, -75, -50, -25, 0].map((tick) => (
          <span key={tick} style={{ left: x(tick) }}>
            {tick === 0 ? "0" : `−${-tick}%`}
          </span>
        ))}
      </div>
      <div className="lab-results">
        {rows.map((row) => (
          <ResultRow key={row.label} row={row} />
        ))}
      </div>
      <figcaption className="lab-caption">
        Each row is head against base on the same simulator or emulator, in
        alternating pairs. A filled dot has a 95% interval; a ring is a paired
        median without one. The shaded strip is ±2%, what doubletake calls the
        same. Open a row for the cause.
      </figcaption>
    </figure>
  );
}
