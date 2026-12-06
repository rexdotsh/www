import { SCALE, sfx } from "@/lib/sfx";

export default function Segmented<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: readonly (readonly [T, string])[];
  value: T;
}) {
  return (
    <div aria-label={label} className="lab-seg" role="group">
      {options.map(([key, text], index) => (
        <button
          aria-pressed={key === value}
          key={key}
          onClick={() => {
            if (key !== value) {
              sfx("tick", SCALE[index % SCALE.length]);
              onChange(key);
            }
          }}
          type="button"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
