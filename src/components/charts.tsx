'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { num } from '@/lib/format';

/** Validated categorical slots (see the dataviz reference palette); dark mode has its own steps. */
const S1 = 'var(--series-1)';
const S2 = 'var(--series-2)';
const S3 = 'var(--series-3)';

const axis = {
  stroke: 'var(--muted-foreground)',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;
const tooltipStyle = {
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    fontSize: 12,
    color: 'var(--popover-foreground)',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 4 },
  cursor: { stroke: 'var(--border)', strokeWidth: 1 },
};
const shortDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Sent, opened and replied per day — one axis, legend + direct table view for accessibility. */
export function DailyChart({
  data,
}: {
  data: { day: string; sent: number; opened: number; replied: number }[];
}) {
  return (
    <div>
      <div className="h-64" role="img" aria-label="Emails sent, opened and replied per day">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickFormatter={shortDay} {...axis} minTickGap={24} />
            <YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tooltipStyle} labelFormatter={(d) => shortDay(String(d))} />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            <Line
              type="monotone"
              dataKey="sent"
              name="Sent"
              stroke={S1}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="opened"
              name="Opened"
              stroke={S2}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="replied"
              name="Replied"
              stroke={S3}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none">View as table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="py-1">Day</th>
                <th className="text-right">Sent</th>
                <th className="text-right">Opened</th>
                <th className="text-right">Replied</th>
              </tr>
            </thead>
            <tbody>
              {data
                .filter((d) => d.sent || d.opened || d.replied)
                .map((d) => (
                  <tr key={d.day} className="border-t">
                    <td className="py-1">{shortDay(d.day)}</td>
                    <td className="text-right tabular-nums">{num(d.sent)}</td>
                    <td className="text-right tabular-nums">{num(d.opened)}</td>
                    <td className="text-right tabular-nums">{num(d.replied)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** Emails sent per minute (single series, no legend needed: the title names it). */
export function SendRateChart({ data }: { data: { minute: string; sent: number }[] }) {
  const t = (m: string) =>
    new Date(m).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="h-48" role="img" aria-label="Emails sent per minute">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
          barCategoryGap={2}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="minute" tickFormatter={t} {...axis} minTickGap={36} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip
            {...tooltipStyle}
            cursor={{ fill: 'var(--muted)' }}
            labelFormatter={(m) => t(String(m))}
            formatter={(v) => [v, 'Sent']}
          />
          <Bar dataKey="sent" fill={S1} radius={[4, 4, 0, 0]} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars in plain HTML: label, bar, value (identity is the text, not the color). */
export function BarList({
  items,
  format = num,
}: {
  items: { key: string; label: React.ReactNode; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.key} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3 text-sm">
          <span className="truncate">{i.label}</span>
          <span className="h-2 rounded-full bg-muted" aria-hidden>
            <span
              className="block h-2 rounded-full bg-[var(--series-1)]"
              style={{ width: `${(i.value / max) * 100}%` }}
            />
          </span>
          <span className="text-right tabular-nums text-muted-foreground">{format(i.value)}</span>
        </li>
      ))}
    </ul>
  );
}
