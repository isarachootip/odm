'use client';

interface TimeSelect24hProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

const HOURS: readonly string[] = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0')
);

const MINUTES: readonly string[] = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0')
);

function splitTime24h(value: string): { hour: string; minute: string } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) {
    return { hour: '08', minute: '00' };
  }
  return { hour: match[1], minute: match[2] };
}

export default function TimeSelect24h({
  value,
  onChange,
  disabled = false,
  ariaLabel = 'เวลา (ระบบ 24 ชั่วโมง)',
}: TimeSelect24hProps) {
  const { hour, minute } = splitTime24h(value);

  return (
    <div
      className="flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-xs focus-within:ring-2 focus-within:ring-blue-500"
      aria-label={ariaLabel}
    >
      <select
        value={hour}
        disabled={disabled}
        aria-label={`${ariaLabel} - ชั่วโมง`}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        className="flex-1 bg-transparent font-mono text-sm font-medium text-gray-900 focus:outline-none cursor-pointer"
      >
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="font-mono font-bold text-gray-500">:</span>
      <select
        value={minute}
        disabled={disabled}
        aria-label={`${ariaLabel} - นาที`}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        className="flex-1 bg-transparent font-mono text-sm font-medium text-gray-900 focus:outline-none cursor-pointer"
      >
        {MINUTES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <span className="text-xs font-medium text-gray-500 pl-0.5">น.</span>
    </div>
  );
}
