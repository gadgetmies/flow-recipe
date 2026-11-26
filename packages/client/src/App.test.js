import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

beforeEach(() => {
  window.localStorage.clear()
  // mock mode: the fixtures are served, no socket is opened
  window.history.replaceState({}, '', '/?mock=1')
  window.localStorage.setItem('global-settings', JSON.stringify({ defaultName: 'Tester' }))
  window.localStorage.setItem('mock-session', JSON.stringify({ participantId: '0', name: 'Tester', isSpectator: false }))
})

const renderApp = () =>
  render(
    <MemoryRouter initialEntries={['/?mock=1']}>
      <App />
    </MemoryRouter>
  )

test('the host lands on the Session tab with the meal setup', async () => {
  renderApp()
  expect(await screen.findByText('What are we making?')).toBeInTheDocument()
  expect(screen.getByText('Session')).toBeInTheDocument()
  expect(await screen.findByText('Plan preview')).toBeInTheDocument()
  expect(screen.getByText('Start cooking')).toBeInTheDocument()
})

test('a new participant sees the join screen first', async () => {
  window.localStorage.setItem('mock-session', JSON.stringify({ participantId: '0' }))
  window.localStorage.removeItem('global-settings')
  renderApp()
  expect(await screen.findByText("I'm cooking")).toBeInTheDocument()
  const join = screen.getByText('Continue').closest('button')
  expect(join).toBeDisabled()
  fireEvent.change(screen.getByPlaceholderText('e.g. Alice'), { target: { value: 'Alice' } })
  expect(join).not.toBeDisabled()
  fireEvent.click(join)
  expect(await screen.findByText('What are we making?')).toBeInTheDocument()
})

test('the Cook tab shows the current step large with what comes next', async () => {
  window.localStorage.setItem('mock-session', JSON.stringify({ participantId: '0', name: 'Tester', isSpectator: false, tab: 'cooking' }))
  renderApp()
  expect(await screen.findByText('Cut orange peel')).toBeInTheDocument()
  expect(screen.getByText('Up next')).toBeInTheDocument()
  expect(screen.getByText(/Preview\./)).toBeInTheDocument()
  // "All steps" lists the whole lane
  fireEvent.click(screen.getByText('All steps'))
  expect(await screen.findByText('Mix the dough')).toBeInTheDocument()
})

test('host can start the mock session and complete a task from the action bar', async () => {
  renderApp()
  fireEvent.click(await screen.findByText('Start cooking'))
  // starting moves everyone who cooks to their first step
  expect(await screen.findByText('Up next')).toBeInTheDocument()
  fireEvent.click(await screen.findByText('Start'))
  expect(await screen.findByText('Pause')).toBeInTheDocument()
  expect(screen.getByText(/IN PROGRESS/)).toBeInTheDocument()
  fireEvent.click(screen.getByText('Done — next task'))
  // the next step becomes the focus
  expect(await screen.findByText('Measure dough ingredients', { selector: 'h2' })).toBeInTheDocument()
  fireEvent.click(screen.getByText('All steps'))
  expect(screen.getByText(/1 of \d+ done/)).toBeInTheDocument()
})

test('the Team tab shows dishes and lanes, the Shop tab a tickable list', async () => {
  renderApp()
  fireEvent.click(await screen.findByText('Team'))
  expect(await screen.findByText('Draft plan')).toBeInTheDocument()
  expect(screen.getByText('Lanes')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Shop'))
  expect(await screen.findByText('Shopping list')).toBeInTheDocument()
})
