import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Aggregated } from './aggregate'
import { axisTick, COLORS, tooltipStyle } from './chartStyle'
import { formatDay, formatHour } from './range'

export function HistoryChart({ data }: { data: Aggregated }) {
  const label = data.unit === 'hour' ? formatHour : formatDay
  const surges = data.buckets.filter((b) => b.anomaly)

  return (
    <div>
      <div
        className="h-64"
        role="img"
        aria-label={`Bar chart of energy used per ${data.unit}. ${surges.length} unusual ${surges.length === 1 ? 'surge' : 'surges'}.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.buckets}>
            <CartesianGrid stroke={COLORS.grid} vertical={false} />
            <XAxis dataKey="t" tickFormatter={label} tick={axisTick} minTickGap={24} />
            <YAxis tick={axisTick} width={68} unit=" kWh" />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: 'rgb(148 163 184 / 0.15)' }}
              labelFormatter={(t) => label(Number(t))}
              formatter={(v) => [`${Number(v).toFixed(2)} kWh`, 'Energy']}
            />
            <Bar dataKey="kwh" isAnimationActive={false}>
              {data.buckets.map((b) => (
                <Cell key={b.t} fill={b.anomaly ? COLORS.surge : COLORS.bar} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        <span aria-hidden className="mr-1 inline-block size-2.5 rounded-sm" style={{ background: COLORS.surge }} />
        Red bars are unusual surges.
      </p>
      {surges.length > 0 && (
        <ul aria-label="Unusual surges" className="mt-2 text-sm">
          {surges.map((b) => (
            <li key={b.t}>
              {label(b.t)}: {b.kwh.toFixed(2)} kWh
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
