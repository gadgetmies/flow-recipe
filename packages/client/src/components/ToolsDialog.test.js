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

test('a wait for a tool offers to look for another one and to see the missing tools', () => {
  const onFoundTool = jest.fn()
  const onShowTools = jest.fn()
  render(<TaskCard item={blocked} session={session} ownParticipantId="p1" laneParticipantId="p1" canAct onFoundTool={onFoundTool} onShowTools={onShowTools} />)
  expect(screen.getAllByText(/Waiting for a free knife/).length).toBeGreaterThan(0)

  fireEvent.click(screen.getByRole('button', { name: /Missing tools/ }))
  expect(onShowTools).toHaveBeenCalledWith('knife')

  fireEvent.click(screen.getByRole('button', { name: /Look for another knife/ }))
  fireEvent.click(screen.getByRole('button', { name: 'No luck' }))
  expect(onFoundTool).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: /Look for another knife/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Found one' }))
  expect(onFoundTool).toHaveBeenCalledWith('knife')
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
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))
  expect(onChange).toHaveBeenLastCalledWith({ tools: [{ type: 'paring-knife', count: 1 }] })
})
