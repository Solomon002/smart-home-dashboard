import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEnergy } from '../../stores/energy'
import { axisTick, COLORS, tooltipStyle } from './chartStyle'

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

export function LiveChart() {
  const live = useEnergy((s) => s.live)
  const current = live.at(-1)?.watts

  return (
    <section aria-labelledby="live-heading" className="panel">
      <h2 id="live-heading">
        Live power
      </h2>
      <p className="figure mt-3" aria-live="off">
        {current === undefined ? '—' : `${current} W`}
      </p>
      <div className="mt-4 h-48" role="img" aria-label="Line chart of total power draw over the last two minutes">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={live}>
            <CartesianGrid stroke={COLORS.grid} vertical={false} />
            <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={time} tick={axisTick} minTickGap={40} />
            <YAxis tick={axisTick} width={60} unit=" W" domain={[0, 'auto']} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => time(Number(t))} formatter={(v) => [`${v} W`, 'Power']} />
            <Line type="monotone" dataKey="watts" stroke={COLORS.line} strokeWidth={3} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
