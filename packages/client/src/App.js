import './reset.css'
import './App.css'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { v4 as uuidV4 } from 'uuid'
import { Alert, Badge, BottomNavigation, BottomNavigationAction, Box, Button, Container, CssBaseline, Paper, ThemeProvider, Typography } from '@mui/material'
import SettingsIcon from '@mui/icons-material/TuneOutlined'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCartOutlined'
import SoupKitchenIcon from '@mui/icons-material/SoupKitchenOutlined'
import GroupsIcon from '@mui/icons-material/GroupsOutlined'
import theme, { tokens } from './theme'
import { getQueryParams, isMockMode, HOST_ID } from './config'
import useSession, { appendSessionSettings, getGlobalSettings, getSettings, setGlobalSettings } from './hooks/useSession'
import useWakeLock from './hooks/useWakeLock'
import GraphViewPage from './GraphViewPage'
import HostSettings from './components/HostSettings'
import ShoppingList from './components/ShoppingList'
import InitDialog from './components/InitDialog'
import DraftPlan from './components/DraftPlan'
import CookView, { NAV_HEIGHT } from './components/CookView'
import InterruptAlert from './components/InterruptAlert'
import { CelebrationPopup, FoodParticleAnimation, GoPopup } from './components/Celebration'
import { allDone, allItems, diffFor } from './utils/plan'

const GraphView = lazy(() => import('./components/GraphView'))
const DemoPage = lazy(() => import('./demo/DemoPage'))

function MainApp() {
  const queryParams = useMemo(() => getQueryParams(), [])
  const mock = useMemo(() => isMockMode(), [])
  const baseUrl = window.location.href.split(/[?#]/)[0]
  const sessionId = useMemo(() => queryParams.session || (mock ? 'mock-session' : uuidV4()), [queryParams.session, mock])

  const participantId = useMemo(() => {
    let stored = getSettings(sessionId).participantId
    if (!stored) {
      stored = queryParams.session ? uuidV4() : HOST_ID
      appendSessionSettings(sessionId, { participantId: stored })
    }
    return stored
  }, [sessionId, queryParams.session])
  const isHost = participantId === HOST_ID

  useEffect(() => {
    const url = `${baseUrl}?session=${sessionId}${mock ? '&mock=1' : ''}`
    window.history.replaceState({ sessionId }, 'Flow Recipe', url)
  }, [sessionId, baseUrl, mock])

  const settings = useMemo(() => getSettings(sessionId), [sessionId])
  const [name, setName] = useState(settings.name || getGlobalSettings().defaultName || '')
  const [isSpectator, setIsSpectator] = useState(settings.isSpectator)
  const [nameSet, setNameSet] = useState(name !== '' && settings.isSpectator !== undefined)
  const [tab, setTab] = useState(() => {
    const stored = settings.tab === 'invite' ? 'settings' : settings.tab
    return stored || (isHost ? 'settings' : 'cooking')
  })
  const [selected, setSelected] = useState(null) // { uuid, participantId }
  const [dismissedDiff, setDismissedDiff] = useState(null)
  const [celebrationShown, setCelebrationShown] = useState(false)
  const celebrationDismissedRef = useRef(false)
  const [animationRestartKey, setAnimationRestartKey] = useState(0)
  const [showGoPopup, setShowGoPopup] = useState(false)
  const previousStatusRef = useRef(null)

  const {
    session,
    plan,
    helpRequests,
    interrupt,
    error,
    clearError,
    updateName,
    updateParticipant,
    addPlaceholder,
    removePlaceholder,
    updateDishes,
    updateInventory,
    updatePolicy,
    startSession,
    restart,
    sendEvent,
    askForHelp,
  } = useSession({
    sessionId,
    participantId,
    name,
    isSpectator,
    enabled: nameSet,
    mock,
    createIfMissing: isHost && !queryParams.session && !mock ? { recipeId: queryParams.recipe || null } : null,
  })

  // keep the spectator flag in sync with what the server says about me
  const me = session?.participants?.find((p) => p.id === participantId)
  useEffect(() => {
    if (me && me.isSpectator !== undefined && me.isSpectator !== isSpectator) {
      setIsSpectator(me.isSpectator)
      appendSessionSettings(sessionId, { isSpectator: me.isSpectator })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.isSpectator])

  const status = session?.status || 'draft'
  const isRunning = status === 'running' || status === 'done'

  // when cooking starts: everyone who cooks lands on their first step, with a short "Let's cook!" popup
  useEffect(() => {
    const previous = previousStatusRef.current
    previousStatusRef.current = status
    if (previous === 'draft' && status === 'running' && !isSpectator) {
      setTab('cooking')
      appendSessionSettings(sessionId, { tab: 'cooking' })
      setShowGoPopup(true)
      const t = setTimeout(() => setShowGoPopup(false), 2500)
      return () => clearTimeout(t)
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, isSpectator])

  // celebration when every lane item is done
  const everythingDone = allDone(plan)
  useEffect(() => {
    if (everythingDone && !celebrationShown && !celebrationDismissedRef.current) setCelebrationShown(true)
    if (!everythingDone) {
      setCelebrationShown(false)
      celebrationDismissedRef.current = false
    }
  }, [everythingDone, celebrationShown])

  const selectTab = (t) => {
    setTab(t)
    appendSessionSettings(sessionId, { tab: t })
  }

  const handleNameChange = (newName) => {
    setName(newName)
    appendSessionSettings(sessionId, { name: newName })
    setGlobalSettings({ defaultName: newName })
    updateName(newName)
  }

  // tapping an item in the Team view opens it in the Cook view
  const handleSelect = useCallback(
    (item, laneParticipantId) => {
      setSelected({ uuid: item.uuid, participantId: laneParticipantId })
      setTab('cooking')
      appendSessionSettings(sessionId, { tab: 'cooking' })
      window.scrollTo?.({ top: 0 })
    },
    [sessionId]
  )

  useWakeLock(isRunning && !everythingDone)

  const myDiff = diffFor(plan, participantId)
  const diffKey = plan ? `${plan.computedAt}` : null
  const showDiff = myDiff && myDiff.changes?.length > 0 && dismissedDiff !== diffKey

  const joinSessionLink = `${baseUrl}?session=${sessionId}${mock ? '&mock=1' : ''}`
  const othersNeedHelp = helpRequests.filter((id) => id !== participantId).length
  const celebrationSummary = useMemo(() => {
    const cooks = (session?.participants || []).filter((p) => !p.isSpectator && !p.placeholder).map((p) => p.name || p.id)
    const cooksText = cooks.length > 1 ? `${cooks.slice(0, -1).join(', ')} and ${cooks[cooks.length - 1]}` : cooks[0]
    return {
      dishes: (session?.dishes || []).map((d) => d.title || d.recipeId).join(' and '),
      cooks: cooksText,
      stats: [
        { label: 'steps done', value: allItems(plan).length },
        { label: cooks.length === 1 ? 'cook' : 'cooks', value: cooks.length },
      ],
    }
  }, [session, plan])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="sm" disableGutters sx={{ minHeight: '100vh' }}>
        {error && (
          <Box sx={{ px: 2, pt: 2 }}>
            <Alert severity="error" onClose={clearError}>
              {error}
            </Alert>
          </Box>
        )}

        {!nameSet ? (
          <InitDialog
            name={name}
            setName={setName}
            isSpectator={isSpectator}
            isHost={isHost}
            onJoin={({ name: newName, isSpectator: spectator }) => {
              setName(newName)
              setIsSpectator(spectator)
              setNameSet(true)
              appendSessionSettings(sessionId, { name: newName, isSpectator: spectator })
              setGlobalSettings({ defaultName: newName })
              updateName(newName)
              updateParticipant(participantId, { isSpectator: spectator })
            }}
          />
        ) : (
          <>
            {tab === 'settings' && (
              <HostSettings
                session={session}
                plan={plan}
                ownParticipantId={participantId}
                isHost={isHost}
                mock={mock}
                name={name}
                onNameChange={handleNameChange}
                baseUrl={baseUrl}
                joinSessionLink={joinSessionLink}
                onUpdateParticipant={(id, patch) => {
                  if (id === participantId && patch.isSpectator !== undefined) {
                    setIsSpectator(patch.isSpectator)
                    appendSessionSettings(sessionId, { isSpectator: patch.isSpectator })
                  }
                  updateParticipant(id, patch)
                }}
                onAddPlaceholder={addPlaceholder}
                onRemovePlaceholder={removePlaceholder}
                onUpdateDishes={updateDishes}
                onUpdateInventory={updateInventory}
                onUpdatePolicy={updatePolicy}
                onStart={startSession}
                onRestart={() => {
                  celebrationDismissedRef.current = false
                  setCelebrationShown(false)
                  setSelected(null)
                  restart()
                }}
              />
            )}
            {tab === 'shopping' && <ShoppingList shoppingList={plan?.shoppingList} sessionId={sessionId} />}
            {tab === 'plan' && (
              <Box sx={{ px: 2, pt: 1.75, pb: `${NAV_HEIGHT + 24}px` }}>
                <DraftPlan
                  plan={plan}
                  session={session}
                  ownParticipantId={participantId}
                  selectedUuid={selected?.uuid}
                  onSelect={handleSelect}
                  helpRequests={helpRequests}
                  showPeople={isRunning}
                />
                {isHost && plan && (
                  <Button variant="outlined" fullWidth sx={{ mt: 1.5 }} onClick={() => selectTab('graph')}>
                    Show the dependency graph
                  </Button>
                )}
              </Box>
            )}
            {tab === 'graph' && (
              <Box sx={{ pb: `${NAV_HEIGHT + 8}px` }}>
                <Button sx={{ m: 1 }} onClick={() => selectTab('plan')}>
                  ← Back to the team plan
                </Button>
                <Suspense fallback={<Typography sx={{ p: 2 }}>Loading graph…</Typography>}>
                  <GraphView plan={plan} onSelect={(uuid) => setSelected({ uuid })} />
                </Suspense>
              </Box>
            )}
            {tab === 'cooking' && (
              <CookView
                plan={plan}
                session={session}
                participantId={participantId}
                name={name}
                isHost={isHost}
                isSpectator={!!isSpectator}
                isRunning={isRunning}
                helpRequests={helpRequests}
                onAskForHelp={askForHelp}
                onEvent={sendEvent}
                selected={selected}
                onSelect={setSelected}
                diff={showDiff ? myDiff : null}
                onDismissDiff={() => setDismissedDiff(diffKey)}
                onGoToSession={() => selectTab('settings')}
              />
            )}

            <Paper
              component="nav"
              aria-label="Sections"
              square
              elevation={0}
              sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 4, borderTop: `1px solid ${tokens.border}`, pb: 'env(safe-area-inset-bottom, 0px)' }}
            >
              <BottomNavigation
                showLabels
                value={tab === 'graph' ? 'plan' : tab}
                onChange={(event, newValue) => selectTab(newValue)}
                sx={{ height: NAV_HEIGHT, maxWidth: 600, mx: 'auto' }}
              >
                <BottomNavigationAction label="Cook" value="cooking" icon={<SoupKitchenIcon />} />
                <BottomNavigationAction
                  label="Team"
                  value="plan"
                  icon={
                    <Badge color="warning" variant="dot" invisible={othersNeedHelp === 0}>
                      <GroupsIcon />
                    </Badge>
                  }
                />
                <BottomNavigationAction label="Shop" value="shopping" icon={<ShoppingCartIcon />} />
                <BottomNavigationAction label="Session" value="settings" icon={<SettingsIcon />} />
              </BottomNavigation>
            </Paper>
          </>
        )}
      </Container>
      <InterruptAlert interrupt={interrupt} plan={plan} onAcknowledge={(i) => sendEvent('appointmentAcknowledged', i.appointmentUuid)} />
      <CelebrationPopup
        open={everythingDone && celebrationShown}
        onClose={() => {
          setCelebrationShown(false)
          celebrationDismissedRef.current = true
        }}
        onRestartAnimation={() => setAnimationRestartKey((k) => k + 1)}
        summary={celebrationSummary}
      />
      <GoPopup open={showGoPopup} />
      <FoodParticleAnimation active={everythingDone && celebrationShown} restartKey={animationRestartKey} />
    </ThemeProvider>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/graph" element={<GraphViewPage />} />
      <Route
        path="/demo"
        element={
          <Suspense fallback={<Typography sx={{ p: 2 }}>Loading…</Typography>}>
            <DemoPage />
          </Suspense>
        }
      />
      <Route path="*" element={<MainApp />} />
    </Routes>
  )
}

export default App
