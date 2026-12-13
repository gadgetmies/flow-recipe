import { fireEvent, render, screen, within } from '@testing-library/react'
import TaskCard from './TaskCard'
import ToolsDialog from './ToolsDialog'

const session = { dishes: [{ id: 'buns', title: 'Buns' }], participants: [{ id: 'p1', name: 'Ada' }] }
const blocked = {
  uuid: 'buns:chop@blocked',
  taskId: 'buns:chop',
  kind: 'blocked',
  participantId: 'p1',
  start: Date.UTC(2026, 9, 12, 17, 0),
  end: Date.UTC(2026, 9, 12, 17, 5),
  status: 'planned',
  title: 'Waiting for knife',
  instructions: 'Waiting for a free knife before: Chop',
  dishId: 'buns',
  context: { station: 'counter', tool: 'knife' },
  inputsFrom: [],
  outputsTo: [],
  tools: [],
  waitedFor: { type: 'knife', resource: 'tool' },
}

test('a wait for a tool opens the kitchen list with that tool first', () => {
  const onShowTools = jest.fn()
  render(<TaskCard item={blocked} session={session} ownParticipantId="p1" laneParticipantId="p1" canAct onShowTools={onShowTools} />)
  expect(screen.getAllByText(/Waiting for a free knife/).length).toBeGreaterThan(0)
  expect(screen.queryByRole('button', { name: /Look for another/ })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: /Missing tools/ }))
  expect(onShowTools).toHaveBeenCalledWith('knife')
})

test('a wait for an oven offers no kitchen shortcut', () => {
  const oven = { ...blocked, uuid: 'buns:bake@blocked', waitedFor: { type: 'oven', resource: 'appliance' } }
  render(<TaskCard item={oven} session={session} ownParticipantId="p1" laneParticipantId="p1" canAct onShowTools={() => {}} />)
  expect(screen.queryByRole('button', { name: /Missing tools/ })).toBeNull()
})

test('the tools list puts the tools waited for first and sends count changes', () => {
  const onChange = jest.fn()
  const inventory = { tools: [{ type: 'bowl', count: 4 }, { type: 'grater', count: 1 }, { type: 'knife', count: 2 }] }
  const shortages = [{ type: 'grater', waits: 2, minutes: 4.5, count: 1 }]
  render(<ToolsDialog open inventory={inventory} shortages={shortages} focusType="knife" onChange={onChange} onClose={() => {}} />)
  const dialog = screen.getByRole('dialog')
  const labels = within(dialog).getAllByLabelText(/ count$/).map((x) => x.getAttribute('aria-label'))
  // the tool the opener waits for, then the plan's shortages, then everything else
  expect(labels.slice(0, 3)).toEqual(['knife count', 'grater count', 'bowl count'])

  fireEvent.click(within(dialog).getByRole('button', { name: 'one more grater' }))
  expect(onChange).toHaveBeenLastCalledWith({ tools: [{ type: 'grater', count: 2 }] })

  fireEvent.change(within(dialog).getByLabelText('new tool'), { target: { value: 'Paring knife' } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'add tool' }))
  expect(onChange).toHaveBeenLastCalledWith({ tools: [{ type: 'paring-knife', count: 1 }] })
})

test('stations can be counted and added, and a waited-for station comes first', () => {
  const onChange = jest.fn()
  const inventory = { tools: [{ type: 'bowl', count: 4 }], stations: [{ type: 'counter', count: 2 }, { type: 'sink', count: 1 }] }
  render(<ToolsDialog open inventory={inventory} shortages={[]} focusType="sink" onChange={onChange} onClose={() => {}} />)
  const dialog = screen.getByRole('dialog')
  const labels = within(dialog).getAllByLabelText(/ count$/).map((x) => x.getAttribute('aria-label'))
  expect(labels).toEqual(['bowl count', 'sink count', 'counter count'])

  fireEvent.click(within(dialog).getByRole('button', { name: 'one more sink' }))
  expect(onChange).toHaveBeenLastCalledWith({ stations: [{ type: 'sink', count: 2 }] })

  fireEvent.change(within(dialog).getByLabelText('new station'), { target: { value: 'Kitchen island' } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'add station' }))
  expect(onChange).toHaveBeenLastCalledWith({ stations: [{ type: 'kitchen-island', count: 1 }] })
})
