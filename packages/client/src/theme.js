// The "kitchen-proof" theme: large type and touch targets readable at arm's length, a burnt-orange primary action,
// green for done, amber for timers, blue for hand-offs, red only for interrupts. Colour tokens live in `tokens` so
// components that draw outside MUI (SVG lanes, the timer strip) use the same values.
import { createTheme } from '@mui/material'

export const tokens = {
  ground: '#F4F4F0',
  surface: '#FFFFFF',
  sunken: '#F0F1EC',
  border: '#E3E5DF',
  borderStrong: '#CDD1C9',
  ink: '#1A1F1C',
  inkSoft: '#3F4842',
  muted: '#59625C',
  accent: '#C2410C',
  accentDark: '#9A3412',
  accentSoft: '#FDEBDD',
  success: '#15803D',
  successSoft: '#DCFCE7',
  successInk: '#166534',
  timer: '#F59E0B',
  timerSoft: '#FEF6E4',
  timerBorder: '#F3D9A4',
  timerInk: '#7A4A00',
  handoff: '#1E3A8A',
  handoffSoft: '#E8EEFC',
  danger: '#B91C1C',
  display: "'Bricolage Grotesque', Inter, system-ui, sans-serif",
  body: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
}

const theme = createTheme({
  palette: {
    background: { default: tokens.ground, paper: tokens.surface },
    primary: { main: tokens.accent, dark: tokens.accentDark, light: tokens.accentSoft, contrastText: '#FFFFFF' },
    secondary: { main: tokens.ink, contrastText: '#FFFFFF' },
    success: { main: tokens.success, light: tokens.successSoft, dark: tokens.successInk, contrastText: '#FFFFFF' },
    warning: { main: tokens.timer, light: tokens.timerSoft, dark: tokens.timerInk, contrastText: tokens.ink },
    info: { main: '#1D4ED8', light: tokens.handoffSoft, dark: tokens.handoff, contrastText: '#FFFFFF' },
    error: { main: tokens.danger, contrastText: '#FFFFFF' },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.border,
  },
  shape: { borderRadius: 4 }, // sx borderRadius multiples are 4px steps; components set their own radii below
  typography: {
    fontFamily: tokens.body,
    h1: { fontFamily: tokens.display, fontWeight: 700 },
    h2: { fontFamily: tokens.display, fontWeight: 700 },
    h3: { fontFamily: tokens.display, fontWeight: 700 },
    h4: { fontFamily: tokens.display, fontWeight: 700, fontSize: '2rem', lineHeight: 1.1 },
    h5: { fontFamily: tokens.display, fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.15 },
    h6: { fontFamily: tokens.display, fontWeight: 700, fontSize: '1.2rem' },
    subtitle2: { fontWeight: 600 },
    overline: { fontWeight: 700, fontSize: '0.8125rem', letterSpacing: '0.04em', lineHeight: 1.6, color: tokens.muted },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '1rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.ground, WebkitTapHighlightColor: 'transparent' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 14, minHeight: 44, paddingInline: 16 },
        sizeLarge: { minHeight: 60, fontSize: '1.125rem', fontWeight: 700, borderRadius: 16 },
        sizeSmall: { minHeight: 36 },
        outlined: { borderColor: tokens.borderStrong, color: tokens.ink, backgroundColor: tokens.surface },
      },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { borderRadius: 20, border: `1px solid ${tokens.border}` } },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 13 } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12, backgroundColor: tokens.surface } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: 'center' } } },
    MuiAccordion: {
      defaultProps: { elevation: 0, disableGutters: true },
      styleOverrides: {
        root: { borderRadius: 16, border: `1px solid ${tokens.border}`, '&:before': { display: 'none' } },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: { color: tokens.muted, minWidth: 0, '&.Mui-selected': { color: tokens.accent } },
        label: { fontSize: '0.75rem', fontWeight: 600, '&.Mui-selected': { fontSize: '0.75rem', fontWeight: 700 } },
      },
    },
  },
})

export default theme
