export const COLOR_EFFECTS = [
  { id: 'auto', label: 'Auto', swatch: 'linear-gradient(135deg, #0d6b63, #2563eb, #7c3aed)' },
  {
    id: 'teal',
    label: 'Teal',
    swatch: '#0d6b63',
    accent: '#0d6b63',
    soft: '#128c82',
    rgb: '13, 107, 99',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    swatch: '#2563eb',
    accent: '#2563eb',
    soft: '#3b82f6',
    rgb: '37, 99, 235',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: '#7c3aed',
    accent: '#7c3aed',
    soft: '#8b5cf6',
    rgb: '124, 58, 237',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    swatch: '#dc2626',
    accent: '#dc2626',
    soft: '#ef4444',
    rgb: '220, 38, 38',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#d97706',
    accent: '#d97706',
    soft: '#f59e0b',
    rgb: '217, 119, 6',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#059669',
    accent: '#059669',
    soft: '#10b981',
    rgb: '5, 150, 105',
  },
]

export const DEFAULT_COLOR_ID = 'auto'
const COLOR_KEY = 'portfolio-color-effect'

const ACCENT_PROPS = [
  '--accent',
  '--accent-soft',
  '--accent-muted',
  '--accent-border',
  '--accent-focus',
  '--timeline-fade',
  '--glow',
]

export function getStoredColorId() {
  const stored = localStorage.getItem(COLOR_KEY)
  return COLOR_EFFECTS.some((item) => item.id === stored) ? stored : DEFAULT_COLOR_ID
}

export function applyColorEffect(colorId) {
  const chosen =
    COLOR_EFFECTS.find((item) => item.id === colorId) ||
    COLOR_EFFECTS.find((item) => item.id === DEFAULT_COLOR_ID)
  const rootStyle = document.documentElement.style

  if (chosen.id === 'auto') {
    for (const prop of ACCENT_PROPS) {
      rootStyle.removeProperty(prop)
    }
  } else {
    rootStyle.setProperty('--accent', chosen.accent)
    rootStyle.setProperty('--accent-soft', chosen.soft)
    rootStyle.setProperty('--accent-muted', `rgba(${chosen.rgb}, 0.12)`)
    rootStyle.setProperty('--accent-border', `rgba(${chosen.rgb}, 0.34)`)
    rootStyle.setProperty('--accent-focus', `rgba(${chosen.rgb}, 0.4)`)
    rootStyle.setProperty('--timeline-fade', `rgba(${chosen.rgb}, 0.14)`)
    rootStyle.setProperty('--glow', `rgba(${chosen.rgb}, 0.28)`)
  }

  localStorage.setItem(COLOR_KEY, chosen.id)
  return chosen.id
}

