import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const PANE = 'usage-bar'
const limits = atom({ plugin: 'usage-bar', key: 'limits' } as const, [], {
  shape: 'limits-1',
})
const isMini = atom({ plugin: 'usage-bar', key: 'isMini' } as const, false, {
  shape: 'mini-1',
})

const find = (list: Limit[], kind: string) => list.find(l => l.kind === kind)
const pct = (l?: Limit) => (l ? Math.round(l.percentUsed) : undefined)
const tone = (p?: number) =>
  p === undefined ? undefined : p >= 90 ? 'red' : p >= 70 ? 'yellow' : 'green'

const reset = (l?: Limit) => {
  if (!l?.resetsAt) return ''
  const ms = Date.parse(l.resetsAt) - Date.now()
  if (!(ms > 0)) return ''
  const m = Math.round(ms / 60000)
  if (m < 60) return `resets ${m}m`
  if (m < 2880) return `resets ${Math.round(m / 60)}h`
  return `resets ${Math.round(m / 1440)}d`
}

const bar = (p: number | undefined, width: number) => {
  const filled = Math.round(((p ?? 0) / 100) * width)
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'usage-bar',
      description: 'Show the usage bar (session + weekly)',
    })
    try {
      const u = await $.session.usage()
      await update($, limits, () => u.rateLimits)
    } catch {}
    void $.ui.open({ id: PANE, title: 'Usage', placement: 'widget' })
    return next(e)
  })

  on('command.run', { command: 'usage-bar' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Usage', placement: 'widget' })
    return { text: 'Usage bar opened.' }
  })

  on('session.measure', async ($, e, next) => {
    await update($, limits, () => e.rateLimits)
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const list = await read($, limits)
    const mini = await read($, isMini)
    const session = find(list, 'five_hour')
    const week = find(list, 'seven_day')
    const s = pct(session)
    const w = pct(week)
    const fmt = (p?: number) => (p === undefined ? '--' : `${p}%`)

    if (list.length === 0) {
      return <Text dimColor>Usage: no data yet (subscription only)</Text>
    }

    // Minimized: a tiny icon plus the higher of the two numbers.
    if (mini || e.props.placement === 'widget') {
      const worst = Math.max(s ?? 0, w ?? 0)
      return (
        <Button key="expand" plain onPress={() => update($, isMini, m => !m)}>
          <Text color={tone(worst)}>◔ {worst}%</Text>
        </Button>
      )
    }

    const row = (label: string, l: Limit | undefined, p: number | undefined) => (
      <Box flexDirection="column">
        <Box gap={1}>
          <Text>{label}</Text>
          <Text color={tone(p)}>{bar(p, 14)}</Text>
          <Text>{fmt(p)}</Text>
        </Box>
        <Text dimColor>{reset(l)}</Text>
      </Box>
    )

    return (
      <Box flexDirection="column">
        {row('Session', session, s)}
        {row('Weekly ', week, w)}
        <Box gap={2}>
          <Button key="min" plain onPress={() => update($, isMini, () => true)}>
            <Text dimColor>– minimize</Text>
          </Button>
          <Button key="close" plain onPress={() => $.ui.close({ id: PANE })}>
            <Text dimColor>✕ close</Text>
          </Button>
        </Box>
      </Box>
    )
  })
}
