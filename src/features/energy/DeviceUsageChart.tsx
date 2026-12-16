import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { rooms } from '../../data/devices'
import type { Device } from '../../types/device'
import { axisTick, COLORS, tooltipStyle } from './chartStyle'

export function DeviceUsageChart({ devices, byDevice }: { devices: Device[]; byDevice: Record<string, number> }) {
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.label ?? id
  const data = devices
    .map((d) => ({ name: `${d.name} (${roomName(d.room)})`, kwh: byDevice[d.id] ?? 0 }))
    .sort((a, b) => b.kwh - a.kwh)

  return (
    <div>
      <div className="h-80" role="img" aria-label="Bar chart of energy used by each device in the selected range">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis type="number" tick={axisTick} unit=" kWh" />
            <YAxis type="category" dataKey="name" tick={axisTick} width={190} />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: 'rgb(148 163 184 / 0.15)' }}
              formatter={(v) => [`${Number(v).toFixed(2)} kWh`, 'Energy']}
            />
            <Bar dataKey="kwh" fill={COLORS.bar} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Hide the wrapper: a table ignores the 1px size of sr-only and would make the page scroll. */}
      <div className="sr-only">
        <table>
          <caption>Energy used by each device</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.name}>
                <th scope="row">{d.name}</th>
                <td>{d.kwh.toFixed(2)} kWh</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
