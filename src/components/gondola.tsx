export function Gondola({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="wire">
      <button
        type="button"
        aria-label="look inside the cable car"
        className="car"
        onClick={onOpen}
      >
        <svg viewBox="0 0 200 204" fill="none" aria-hidden="true">
          <g fill="var(--cable)" transform="rotate(-17 100 20)">
            <rect x="56" width="88" y="15" height="8" rx="3" />
            {[63, 75, 125, 137].map((x) => (
              <circle
                key={x}
                cx={x}
                cy="14"
                r="5.5"
                stroke="var(--cable)"
                strokeWidth="2"
                fill="#615c4e"
              />
            ))}
          </g>
          <path
            d="M70 29L106 33L123 87M129 12L106 33L88 87M98 61L116 62"
            stroke="var(--cable)"
            strokeWidth="5"
          />
          <g
            className="coach"
            stroke="#212f34"
            strokeWidth="3"
            strokeLinejoin="round"
          >
            <path
              d="M39 84L143 79L169 87L180 132L173 179L140 193L42 187L22 173L19 128Z"
              fill="#d93d21"
            />
            <path
              d="M142 81L155 129L150 188L176 177L181 128L169 88Z"
              fill="#9e281b"
            />
            <path d="M39 85L42 77L133 73L152 80Z" fill="#293737" />
            <path
              d="M33 132L45 94L71 93L68 132ZM78 93L103 92L104 132L75 132ZM111 92L137 91L145 132H112Z"
              fill="#ffdb9c"
            />
            <path d="M152 93L164 96L173 132H161Z" fill="#73928e" />
            <path
              d="M34 130L57 114L68 119V131ZM77 122L90 113L103 121V131H77ZM114 127L128 114L144 129Z"
              stroke="none"
              fill="#708682"
            />
            <path
              d="M21 143L155 145L179 141"
              stroke="#ffe7b4"
              strokeWidth="6"
            />
            <path
              d="M24 173L42 181L149 186L175 175L168 184L142 196L46 191L30 184Z"
              fill="#243438"
            />
            <path
              d="M73 88L69 181M107 88L110 182M35 165L57 166M37 171L57 172"
              strokeWidth="2"
            />
            <path
              d="M118 169L129 154L141 170L133 167L129 162L125 168Z"
              fill="#ffecc1"
              stroke="none"
            />
          </g>
        </svg>
      </button>
    </div>
  );
}
