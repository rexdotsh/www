import { Link } from "@tanstack/react-router";

export default function ChartBar() {
  return (
    <nav aria-label="sections" className="chart-bar">
      <Link to="/" search={{}}>
        <svg
          aria-hidden="true"
          width="38"
          height="38"
          viewBox="-20 -20 40 40"
          fill="none"
          stroke="currentColor"
        >
          <circle r="14" />
          <circle r="11" strokeDasharray="1 3" />
          <ellipse rx="19" ry="7" transform="rotate(-33)" />
          <circle r="3" fill="var(--rose)" stroke="none" />
        </svg>
        map
      </Link>
      <Link to="/blog">writing</Link>
      <Link to="/status">workshop</Link>
    </nav>
  );
}
