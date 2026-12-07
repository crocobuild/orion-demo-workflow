import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  ErrorBar,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Chart, Fmt, Series } from '../../data/types'
import { cx } from '../../lib/format'

export function fmt(v: number | null | undefined, f: Fmt = 'int'): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '–'
  switch (f) {
    case 'usd2':
      return '$' + v.toFixed(2)
    case 'usd':
      return '$' + Math.round(v).toLocaleString('en-US')
    case 'usdK':
      return '$' + Math.round(v / 1000).toLocaleString('en-US') + 'K'
    case 'usdM':
      if (v === 0) return '$0M'
      return Math.abs(v) >= 1000 ? '$' + (v / 1e6).toFixed(Math.abs(v) >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : '$' + v.toFixed(2) + 'M'
    case 'pct':
      return Math.round(v) + '%'
    case 'pct1':
      return v.toFixed(1) + '%'
    case 'num1':
      return v.toFixed(1)
    case 'num2':
      return v.toFixed(2)
    case 'days':
      return v.toFixed(1) + ' d'
    case 'hrs':
      return v.toFixed(1) + 'h'
    default:
      return Math.round(v).toLocaleString('en-US')
  }
}

const AXIS = { fontSize: 11, fill: '#77777f' }
const GRID = '#ececea'
const tip = {
  contentStyle: { fontSize: 12, borderRadius: 8, border: '1px solid #e7e7e5', padding: '6px 10px', boxShadow: '0 4px 12px rgb(0 0 0 / 0.06)' },
  labelStyle: { fontWeight: 600, marginBottom: 2 },
}

export function Legend({ items, focus }: { items: { label: string; color: string; dashed?: boolean }[]; focus?: string | null }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 px-1 pb-2 text-[11px] text-ink-2">
      {items.map((s) => (
        <span key={s.label} className={cx('inline-flex items-center gap-1.5 transition-opacity', focus && focus !== s.label && 'opacity-35')}>
          {s.dashed ? <span className="h-0 w-3 border-t-2 border-dashed" style={{ borderColor: s.color }} /> : <span className="size-2.5 rounded-[2px]" style={{ background: s.color }} />}
          {s.label}
        </span>
      ))}
    </div>
  )
}

const dim = (s: Series, focus?: string | null) => (focus && focus !== s.label ? 0.22 : 1)

export function ChartRenderer({ chart, focus, height = 260 }: { chart: Chart; focus?: string | null; height?: number }) {
  switch (chart.kind) {
    case 'stackedBarLine': {
      const items = [...chart.bars, ...(chart.line ? [{ ...chart.line, dashed: false }] : [])]
      return (
        <>
          <Legend items={items} focus={focus} />
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={chart.data} margin={{ top: 18, right: 12, bottom: 0, left: 4 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={14} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => fmt(v, chart.yFmt)} label={chart.yLabel ? { value: chart.yLabel, angle: -90, position: 'insideLeft', style: { ...AXIS, textAnchor: 'middle' }, offset: 6 } : undefined} />
              <Tooltip {...tip} formatter={(v: number, n: string) => [fmt(v, chart.yFmt), n]} />
              {chart.bars.map((b) => (
                <Bar key={b.key} dataKey={b.key} name={b.label} stackId={chart.grouped ? undefined : 's'} fill={b.color} fillOpacity={dim(b, focus)} maxBarSize={chart.grouped ? 40 : 56} isAnimationActive={false}>
                  {chart.labels && <LabelList dataKey={b.key} position="top" formatter={(v: number) => fmt(v, chart.yFmt)} style={{ fontSize: 9, fill: '#4b4b52' }} />}
                </Bar>
              ))}
              {chart.line && <Line type="monotone" dataKey={chart.line.key} name={chart.line.label} stroke={chart.line.color} strokeWidth={1.6} dot={{ r: 3, fill: '#fff', strokeWidth: 1.4 }} isAnimationActive={false} />}
              {chart.marker && <ReferenceLine x={chart.marker.x} stroke="#17162b" strokeDasharray="3 3" label={{ value: chart.marker.label, position: 'insideTopRight', fontSize: 10, fill: '#17162b' }} />}
            </ComposedChart>
          </ResponsiveContainer>
        </>
      )
    }
    case 'line':
      return (
        <>
          <Legend items={chart.lines} focus={focus} />
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={chart.data} margin={{ top: 14, right: chart.ref ? 44 : 16, bottom: chart.xLabel ? 14 : 0, left: 4 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} minTickGap={18} label={chart.xLabel ? { value: chart.xLabel, position: 'insideBottom', offset: -10, style: AXIS } : undefined} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={46} domain={chart.yDomain ?? ['auto', 'auto']} tickFormatter={(v) => fmt(v, chart.yFmt)} label={chart.yLabel ? { value: chart.yLabel, angle: -90, position: 'insideLeft', style: { ...AXIS, textAnchor: 'middle' }, offset: 6 } : undefined} />
              <Tooltip {...tip} formatter={(v: number, n: string) => [fmt(v, chart.yFmt === 'pct' ? 'pct1' : chart.yFmt), n]} />
              {chart.ref && <ReferenceLine y={chart.ref.y} stroke="#9a9aa2" strokeDasharray="5 4" label={{ value: chart.ref.label, position: 'right', fontSize: 10, fill: '#77777f' }} />}
              {chart.marker && <ReferenceLine x={chart.marker.x} stroke="#c0392b" strokeDasharray="3 3" label={{ value: chart.marker.label, position: 'insideTopLeft', fontSize: 10, fill: '#c0392b' }} />}
              {chart.lines.map((l) => (
                <Line key={l.key} type="monotone" dataKey={l.key} name={l.label} stroke={l.color} strokeOpacity={dim(l, focus)} strokeWidth={1.8} strokeDasharray={l.dashed ? '5 4' : undefined} dot={chart.data.length < 16 ? { r: 2.5, fill: l.color } : false} connectNulls={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </>
      )
    case 'hbarGroup': {
      const h = Math.max(height, chart.data.length * (chart.bars.length > 1 ? 34 : 26) + 50)
      return (
        <>
          <Legend items={chart.bars} focus={focus} />
          <ResponsiveContainer width="100%" height={h}>
            <BarChart data={chart.data} layout="vertical" margin={{ top: 4, right: 40, bottom: 16, left: 8 }} barGap={1}>
              <CartesianGrid horizontal={false} stroke={GRID} />
              <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} domain={[0, chart.xMax ?? 'auto']} tickFormatter={(v) => fmt(v, chart.xFmt)} label={chart.xLabel ? { value: chart.xLabel, position: 'insideBottom', offset: -10, style: AXIS } : undefined} />
              <YAxis type="category" dataKey={chart.y} tick={{ ...AXIS, fill: '#4b4b52' }} axisLine={false} tickLine={false} width={132} />
              <Tooltip {...tip} formatter={(v: number, n: string) => [fmt(v, chart.xFmt), n]} />
              {chart.bars.map((b) => (
                <Bar key={b.key} dataKey={b.key} name={b.label} fill={b.color} fillOpacity={dim(b, focus)} barSize={chart.bars.length > 1 ? 9 : 14} isAnimationActive={false}>
                  <LabelList dataKey={b.key} position="right" formatter={(v: number) => fmt(v, chart.xFmt)} style={{ fontSize: 10, fill: '#4b4b52' }} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </>
      )
    }
    case 'formMatrix':
      return (
        <div className="overflow-x-auto pt-2">
          <div className="grid min-w-[440px] grid-cols-[130px_1fr_1fr_1fr] items-center gap-x-3 gap-y-2.5 text-[11px]">
            <span />
            {chart.cols.map((c) => (
              <span key={c.title} className="text-[12px] font-semibold text-ink">
                {c.title}
              </span>
            ))}
            {chart.rows.map((r, i) => (
              <Row key={r} label={r} cols={chart.cols.map((c) => ({ v: c.values[i], note: c.note }))} hi={i === chart.highlightRow} />
            ))}
          </div>
        </div>
      )
    case 'stackedPct':
      if (chart.horizontal)
        return (
          <>
            <Legend items={chart.bars} />
            <ResponsiveContainer width="100%" height={Math.max(180, chart.data.length * 52 + 40)}>
              <BarChart data={chart.data} layout="vertical" margin={{ top: 4, right: 12, bottom: 14, left: 8 }}>
                <XAxis type="number" domain={[0, 100]} tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(v) => v + '%'} label={{ value: 'Share of accounts receivable', position: 'insideBottom', offset: -8, style: AXIS }} />
                <YAxis type="category" dataKey={chart.x} tick={{ ...AXIS, fill: '#4b4b52' }} axisLine={false} tickLine={false} width={96} />
                <Tooltip {...tip} formatter={(v: number, n: string) => [v + '%', n]} />
                {chart.bars.map((b) => (
                  <Bar key={b.key} dataKey={b.key} name={b.label} stackId="h" fill={b.color} barSize={26} isAnimationActive={false}>
                    <LabelList dataKey={b.key} position="center" formatter={(v: number) => (v >= 10 ? v + '%' : '')} style={{ fontSize: 10, fill: '#fff', fontWeight: 600 }} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </>
        )
      return (
        <>
          <ResponsiveContainer width="100%" height={height + 30}>
            <BarChart data={chart.data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={38} ticks={[0, 50, 100]} tickFormatter={(v) => v + '%'} domain={[0, 100]} />
              <Tooltip {...tip} formatter={(v: number, n: string) => [v + '%', n]} />
              {chart.bars.map((b) => (
                <Bar key={b.key} dataKey={b.key} name={b.label} stackId="p" fill={b.color} maxBarSize={72} isAnimationActive={false}>
                  <LabelList dataKey={b.key} position="center" formatter={(v: number) => (v >= 8 ? v + '%' : '')} style={{ fontSize: 10, fill: '#2a1730' }} />
                </Bar>
              ))}
              {chart.capAfter && <ReferenceLine x={chart.capAfter} stroke="#17162b" strokeDasharray="4 3" position="end" label={{ value: chart.capLabel, position: 'top', fontSize: 10, fill: '#17162b' }} />}
            </BarChart>
          </ResponsiveContainer>
          <Legend items={chart.bars} />
        </>
      )
    case 'heatmap':
      return <Heatmap chart={chart} />
    case 'box':
      return <BoxPlot chart={chart} />
    case 'control':
      return (
        <>
          <Legend items={[{ label: 'Weekly OTIF', color: '#2b4a6b' }, { label: 'Center line (average)', color: '#111', dashed: true }, { label: 'Control limits', color: '#8a8a8a' }, { label: 'Below lower limit', color: '#e03a4e' }]} />
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={chart.data} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} />
              <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} minTickGap={14} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={40} domain={chart.yDomain} tickFormatter={(v) => v + '%'} />
              <Tooltip {...tip} formatter={(v: number) => [v.toFixed(1) + '%', 'OTIF']} />
              <ReferenceLine y={chart.center} stroke="#111" strokeDasharray="5 4" />
              <ReferenceLine y={chart.ucl} stroke="#8a8a8a" />
              <ReferenceLine y={chart.lcl} stroke="#8a8a8a" />
              {chart.marker && <ReferenceLine x={chart.marker.x} stroke="#111" strokeDasharray="3 3" label={{ value: chart.marker.label, position: 'insideTopRight', fontSize: 10 }} />}
              <Line
                dataKey={chart.y}
                stroke="#2b4a6b"
                strokeWidth={1.6}
                isAnimationActive={false}
                dot={(p: { cx?: number; cy?: number; value?: number; index?: number }) => {
                  const low = (p.value ?? 0) < chart.lcl
                  return <circle key={p.index} cx={p.cx} cy={p.cy} r={low ? 5 : 2.5} fill={low ? '#e03a4e' : '#2b4a6b'} stroke={low ? '#fbc7cf' : 'none'} strokeWidth={3} />
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </>
      )
    case 'waterfall':
      return <Waterfall chart={chart} height={height} />
    case 'dumbbell':
      return <Dumbbell chart={chart} />
    case 'ciBar':
      return (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={chart.bars.map((b) => ({ ...b, tick: `${b.label} (n = ${b.n.toLocaleString('en-US')})`, err: [b.value - b.lo, b.hi - b.value] }))} margin={{ top: 16, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="tick" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} width={38} domain={[0, chart.yMax]} tickFormatter={(v) => v + '%'} />
            <Tooltip {...tip} formatter={(v: number) => [v.toFixed(1) + '%', 'Activation']} />
            <Bar dataKey="value" isAnimationActive={false} maxBarSize={190}>
              {chart.bars.map((b) => (
                <Cell key={b.label} fill={b.color} />
              ))}
              <ErrorBar dataKey="err" width={8} stroke="#1c1c1f" strokeWidth={1.2} />
              <LabelList dataKey="value" position="insideBottom" offset={10} formatter={(v: number) => v.toFixed(1) + '%'} style={{ fontSize: 13, fontWeight: 700, fill: '#fff' }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )
    case 'areaStack':
      return (
        <>
          <Legend items={chart.areas} focus={focus} />
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={chart.data} margin={{ top: 14, right: 12, bottom: 0, left: 4 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} minTickGap={14} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => fmt(v, chart.yFmt)} label={chart.yLabel ? { value: chart.yLabel, angle: -90, position: 'insideLeft', style: { ...AXIS, textAnchor: 'middle' }, offset: 4 } : undefined} />
              <Tooltip {...tip} formatter={(v: number, n: string) => [fmt(v, chart.yFmt), n]} />
              {chart.areas.map((a) => (
                <Area key={a.key} dataKey={a.key} name={a.label} stackId="a" stroke="none" fill={a.color} fillOpacity={focus && focus !== a.label ? 0.25 : 1} isAnimationActive={false} />
              ))}
              {chart.marker && <ReferenceLine x={chart.marker.x} stroke="#111" strokeDasharray="4 3" label={{ value: chart.marker.label, position: 'insideTopRight', fontSize: 10 }} />}
            </AreaChart>
          </ResponsiveContainer>
        </>
      )
    case 'bars':
      return chart.horizontal ? (
        <div className="space-y-3 py-2">
          {chart.data.map((d) => (
            <div key={d.label} className="grid grid-cols-[minmax(110px,170px)_1fr] items-center gap-3 text-[13px]">
              <span className="text-right text-ink-2">{d.label}</span>
              <span className="flex items-center gap-2">
                <span className="h-6 rounded-[3px]" style={{ width: `${(d.value / (chart.max ?? Math.max(...chart.data.map((x) => x.value)))) * 85}%`, background: d.color }} />
                <span className="shrink-0 text-[12px] font-semibold tabular">{fmt(d.value, chart.fmt)}</span>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={chart.data} margin={{ top: 24, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={{ ...AXIS, fill: '#1c1c1f', fontWeight: 600 }} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} width={38} domain={[0, chart.max ?? 'auto']} tickFormatter={(v) => fmt(v, chart.fmt === 'pct1' ? 'pct' : chart.fmt)} />
            <Tooltip {...tip} formatter={(v: number) => [fmt(v, chart.fmt), '']} />
            <Bar dataKey="value" isAnimationActive={false} maxBarSize={190}>
              {chart.data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
              <LabelList dataKey="value" position="top" formatter={(v: number) => fmt(v, chart.fmt)} style={{ fontSize: 12, fontWeight: 600, fill: '#1c1c1f' }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )
    case 'marginGap':
      return (
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart data={chart.data.map((d) => ({ ...d, band: [d[chart.now], d[chart.prior]] }))} margin={{ top: 14, right: 48, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey={chart.x} tick={AXIS} axisLine={false} tickLine={false} minTickGap={14} />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} width={44} domain={chart.yDomain} tickFormatter={(v) => v.toFixed(1) + '%'} />
            <Tooltip {...tip} formatter={(v: number | number[], n: string) => (Array.isArray(v) ? [null, null] : [v.toFixed(1) + '%', n])} />
            <Area dataKey="band" stroke="none" fill="#e8a7a4" fillOpacity={0.55} isAnimationActive={false} legendType="none" />
            <Line dataKey={chart.prior} name="Prior year" stroke="#8a8a8a" strokeDasharray="4 3" dot={false} isAnimationActive={false} />
            <Line dataKey={chart.now} name="This year" stroke="#1f3d2f" strokeWidth={2} dot={false} isAnimationActive={false} />
            {chart.marker && <ReferenceLine x={chart.marker.x} stroke="#c0392b" strokeDasharray="3 3" label={{ value: chart.marker.label, position: 'insideTopLeft', fontSize: 10, fill: '#c0392b', fontWeight: 600 }} />}
          </ComposedChart>
        </ResponsiveContainer>
      )
    case 'gapGrid':
      return (
        <div className="overflow-x-auto">
          <div className="grid min-w-[480px] grid-cols-[90px_1fr_1fr] gap-1.5 text-center">
            <span />
            {chart.colLabels.map((c) => (
              <span key={c} className="text-[11px] text-ink-3">
                {c}
              </span>
            ))}
            {chart.rowLabels.map((r, i) => (
              <GapRow key={r} label={r} cells={chart.cells[i]} />
            ))}
          </div>
        </div>
      )
  }
}

function Row({ label, cols, hi }: { label: string; cols: { v: number | null; note?: string }[]; hi: boolean }) {
  return (
    <>
      <span className="text-right text-ink-2">{label}</span>
      {cols.map((c, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {c.v === null ? (
            <i className="text-ink-3">{c.note}</i>
          ) : (
            <>
              <span className="h-4 rounded-[2px]" style={{ width: `${Math.max(6, c.v * 1.8)}px`, background: hi ? 'var(--c-accent, #d81b72)' : 'var(--c-accent2, #5b34e0)' }} />
              <span className="tabular text-ink-2">{c.v}%</span>
            </>
          )}
        </span>
      ))}
    </>
  )
}

function GapRow({ label, cells }: { label: string; cells: { pts: number; n: string; muted?: boolean }[] }) {
  return (
    <>
      <span className="self-center pr-2 text-right text-[12px] text-ink">{label}</span>
      {cells.map((c, i) => {
        const a = c.muted ? 0 : Math.min(1, Math.abs(c.pts) / 38)
        return (
          <div key={i} className="rounded-[4px] py-1.5" style={{ background: c.muted ? '#f5f3fb' : `rgba(216,27,114,${0.25 + a * 0.75})`, color: c.muted ? '#77777f' : a > 0.6 ? '#fff' : '#2a1730' }}>
            <div className="text-[14px] font-bold">
              {c.pts > 0 ? '+' : ''}
              {c.pts} pts
            </div>
            <div className="text-[9px] opacity-80">{c.n}</div>
          </div>
        )
      })}
    </>
  )
}

function heatColor(v: number, min: number, max: number) {
  // 70 → magenta, 85 → lavender, 90 → near white, 97 → navy
  const t = (v - min) / (max - min)
  const stops: [number, [number, number, number]][] = [
    [0, [224, 32, 78]],
    [0.35, [214, 120, 196]],
    [0.62, [222, 222, 245]],
    [0.75, [238, 240, 244]],
    [1, [40, 64, 96]],
  ]
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1]
      const [t1, c1] = stops[i]
      const k = (t - t0) / (t1 - t0)
      return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k)).join(',')})`
    }
  }
  return 'rgb(40,64,96)'
}

function Heatmap({ chart }: { chart: Extract<Chart, { kind: 'heatmap' }> }) {
  const mi = chart.marker ? chart.cols.indexOf(chart.marker.x) : -1
  return (
    <div className="overflow-x-auto">
      <div className="mb-3 flex items-center gap-3 text-[11px] text-ink-2">
        <span className="font-semibold text-ink">Governed OTIF</span>
        <span className="h-2.5 w-40 rounded-sm" style={{ background: `linear-gradient(90deg, ${[70, 78, 84, 90, 93, 97].map((v) => heatColor(v, chart.min, chart.max)).join(',')})` }} />
        <span>
          {chart.min}% → {chart.max}%
        </span>
      </div>
      <div className="min-w-[760px]">
        {chart.marker && (
          <div className="grid text-[10px] text-ink" style={{ gridTemplateColumns: `80px repeat(${chart.cols.length}, 1fr)` }}>
            <span />
            {chart.cols.map((c, i) => (
              <span key={c} className="text-center">
                {i === mi ? chart.marker!.label : ''}
              </span>
            ))}
          </div>
        )}
        {chart.rows.map((r, ri) => (
          <div key={r} className="grid gap-px py-px" style={{ gridTemplateColumns: `80px repeat(${chart.cols.length}, 1fr)` }}>
            <span className="self-center pr-2 text-right text-[12px] text-ink-2">{r}</span>
            {chart.values[ri].map((v, ci) => {
              const bg = heatColor(v, chart.min, chart.max)
              const dark = v >= 94 || v <= 79
              return (
                <span key={ci} title={`${r} · ${chart.cols[ci]}: ${v}%`} className={cx('py-1.5 text-center text-[10px]', ci === mi && 'border-l-2 border-dashed border-black')} style={{ background: bg, color: dark ? '#fff' : '#1c1c1f' }}>
                  {v}%
                </span>
              )
            })}
          </div>
        ))}
        <div className="grid pt-1 text-[10px] text-ink-3" style={{ gridTemplateColumns: `80px repeat(${chart.cols.length}, 1fr)` }}>
          <span />
          {chart.cols.map((c) => (
            <span key={c} className="text-center">
              {c}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function BoxPlot({ chart }: { chart: Extract<Chart, { kind: 'box' }> }) {
  const X = (v: number) => `${(v / chart.xMax) * 100}%`
  return (
    <div className="pt-2">
      <Legend items={[{ label: 'Promised lead time', color: '#e03a4e' }]} />
      <div className="space-y-10 py-6">
        {chart.rows.map((r, i) => (
          <div key={r.label} className="grid grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-right text-[12px] text-ink-2">{r.label}</span>
            <div className="relative h-8">
              <span className="absolute top-1/2 h-px bg-ink-3" style={{ left: X(r.min), width: `calc(${X(r.max)} - ${X(r.min)})` }} />
              <span className="absolute top-0 h-8 border border-black/20" style={{ left: X(r.q1), width: `calc(${X(r.q3)} - ${X(r.q1)})`, background: i === 0 ? '#2b4a6b' : '#1c2733' }} />
              <span className="absolute top-0 h-8 w-0.5 bg-white/70" style={{ left: X(r.med) }} />
              <span className="absolute -top-1 h-10 border-l-2 border-dotted border-[#e03a4e]" style={{ left: X(r.promised) }} />
              {r.outliers.map((o, j) => (
                <span key={j} className="absolute top-1/2 size-1.5 -translate-y-1/2 rounded-full border border-ink-2 bg-white" style={{ left: X(o) }} />
              ))}
            </div>
          </div>
        ))}
        <div className="grid grid-cols-[150px_1fr] gap-3">
          <span />
          <div className="relative h-4 border-t border-line text-[10px] text-ink-3">
            {Array.from({ length: chart.xMax / 5 + 1 }, (_, i) => (
              <span key={i} className="absolute -translate-x-1/2 pt-1" style={{ left: X(i * 5) }}>
                {i * 5}
              </span>
            ))}
          </div>
        </div>
        <div className="-mt-6 text-center text-[11px] text-ink-2">{chart.xLabel}</div>
      </div>
    </div>
  )
}

function Waterfall({ chart, height }: { chart: Extract<Chart, { kind: 'waterfall' }>; height: number }) {
  let run = 0
  const data = chart.steps.map((s) => {
    if (s.type === 'total') {
      run = s.value
      return { label: s.label, base: 0, val: s.value, type: s.type, text: `${s.value.toFixed(1)} ${chart.unit}` }
    }
    const start = run
    run += s.value
    return { label: s.label, base: Math.min(start, run), val: Math.abs(s.value), type: s.type, text: `${s.value > 0 ? '+' : '−'}${Math.abs(s.value).toFixed(1)} ${chart.unit}` }
  })
  const color = { total: '#1f3d2f', up: '#d0453a', down: '#3b6f8f' }
  return (
    <>
      <Legend items={[{ label: 'Cycle length', color: color.total }, { label: 'Lengthens cycle', color: color.up }, { label: 'Shortens cycle', color: color.down }]} />
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} width={34} label={{ value: 'Days', angle: -90, position: 'insideLeft', style: AXIS }} />
          <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="val" stackId="w" isAnimationActive={false} maxBarSize={60}>
            {data.map((d) => (
              <Cell key={d.label} fill={color[d.type]} />
            ))}
            <LabelList dataKey="text" position="top" style={{ fontSize: 11, fontWeight: 600, fill: '#1c1c1f' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}

function Dumbbell({ chart }: { chart: Extract<Chart, { kind: 'dumbbell' }> }) {
  const X = (v: number) => `${(v / chart.xMax) * 100}%`
  return (
    <div className="pt-1">
      <Legend items={[{ label: 'Before connecting', color: '#8a8aa0' }, { label: 'After connecting', color: '#3557f0' }]} />
      <div className="space-y-5 py-3">
        {chart.rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[96px_1fr] items-center gap-3">
            <span className="text-right text-[12px] text-ink-2">{r.label}</span>
            <div className="relative h-6">
              <span className="absolute top-1/2 h-0.5 -translate-y-1/2" style={{ left: X(Math.min(r.before, r.after)), width: `calc(${X(Math.abs(r.after - r.before))})`, background: r.after > r.before ? '#3557f0' : '#8a8aa0' }} />
              <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8a8aa0]" style={{ left: X(r.before) }} />
              <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3557f0]" style={{ left: X(r.after) }} />
              <span className="absolute -top-3 -translate-x-1/2 text-[9px] text-ink-3" style={{ left: X(r.before) }}>
                {r.before.toFixed(2)}
              </span>
              <span className="absolute top-5 -translate-x-1/2 text-[10px] font-semibold text-ink" style={{ left: X(r.after) }}>
                {r.after.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
        <div className="grid grid-cols-[96px_1fr] gap-3 pt-2">
          <span />
          <div className="relative h-4 border-t border-line text-[10px] text-ink-3">
            {Array.from({ length: chart.xMax * 2 + 1 }, (_, i) => (
              <span key={i} className="absolute -translate-x-1/2 pt-1" style={{ left: X(i / 2) }}>
                {(i / 2).toFixed(1)}
              </span>
            ))}
          </div>
        </div>
        <div className="text-center text-[11px] text-ink-2">{chart.xLabel}</div>
      </div>
    </div>
  )
}
