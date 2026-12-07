import { expect, test } from 'claude-code/testing'

const PANE = { plugin: 'usage-bar', component: 'Pane', requestId: 'usage-bar',
  props: { title: 'Usage', isFocused: false, bodyColumns: 30, placement: 'dock',
    scroll: { offset: 0, bodyRows: 10 }, view: {} } } as const

test('shows session and weekly bars', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-bar' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 0 } as never, rateLimits: [
    { kind: 'five_hour', percentUsed: 42 }, { kind: 'seven_day', percentUsed: 71 }] } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /42%/ }))?.text).toBe('42%')
  expect((await ui.find({ type: 'Text', text: /71%/ }))?.text).toBe('71%')
  await ui.unmount()
})
