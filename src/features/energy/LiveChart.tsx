import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEnergy } from '../../stores/energy'
import { axisTick, COLORS, tooltipStyle } from './chartStyle'

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

export function LiveChart() {
  const live = useEnergy((s) => s.live)
  const current = live.at(-1)?.watts

  return (
    <section aria-labelledby="live-heading" className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
      <h2 id="live-heading" className="text-lg font-medium">
        Live power
      </h2>
      <p className="mt-1 text-3xl font-semibold" aria-live="off">
        {current === undefined ? '—' : `${current} W`}
      </p>
      <div className="mt-2 h-48" role="img" aria-label="Line chart of total power draw over the last two minutes">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={live}>
            <CartesianGrid stroke={COLORS.grid} vertical={false} />
            <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={time} tick={axisTick} minTickGap={40} />
            <YAxis tick={axisTick} width={60} unit=" W" domain={[0, 'auto']} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => time(Number(t))} formatter={(v) => [`${v} W`, 'Power']} />
            <Line type="monotone" dataKey="watts" stroke={COLORS.line} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
