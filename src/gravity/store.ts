import { useSyncExternalStore } from 'react'

/** Gravity's per-viewer state. Lives in localStorage; the replica works without it. */
export interface GravityState {
  on: boolean
  tours: Record<string, boolean> // tour id -> completed
  /** A tour shows only after the person asks for one; nothing pops up on its own. */
  touring: boolean
  found: Record<string, boolean> // `${company}:${hotspotId|trapId}` -> discovered
  whyOpened: Record<string, boolean> // KPI label -> opened at least once
  name: string
  /** First-workflow journey */
  role: Role | null
  persona: Persona | null
  journey: Partial<Record<JourneyStep, boolean>>
  built: BuiltWorkflow[]
}

export type Role = 'agency' | 'platform' | 'fintech' | 'saas'
export type Persona = 'builder' | 'reader' | 'admin'
export type JourneyStep = 'sample' | 'built' | 'connected' | 'scheduled' | 'invited'
export interface BuiltWorkflow {
  id: string
  co: string
  recipe: string
  name: string
  when: string
  per: string
  units: number
  who: string[]
  connected: boolean
  scheduled: boolean
  approval: boolean
  createdAt: number
  /** canvas state saved by the workflow builder */
  canvas?: unknown
}

const KEY = 'gravity-orion-v1'
const initial: GravityState = { on: true, tours: {}, touring: false, found: {}, whyOpened: {}, name: 'Aditya', role: null, persona: null, journey: {}, built: [] }

function load(): GravityState {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...initial, ...JSON.parse(raw) } : initial
  } catch {
    return initial
  }
}

let state = load()
const subs = new Set<() => void>()
function set(patch: Partial<GravityState>) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* private mode: keep in memory */
  }
  subs.forEach((f) => f())
}

export const gravity = {
  toggle: () => set({ on: !state.on }),
  completeTour: (id: string) => set({ tours: { ...state.tours, [id]: true }, touring: false }),
  showTour: () => set({ tours: {}, touring: true }),
  resetTours: () => set({ tours: {} }),
  discover: (key: string) => !state.found[key] && set({ found: { ...state.found, [key]: true } }),
  openedWhy: (label: string) => !state.whyOpened[label] && set({ whyOpened: { ...state.whyOpened, [label]: true } }),
  resetAll: () => set({ ...initial, on: true }),
  onboard: (role: Role, persona: Persona) => set({ role, persona }),
  mark: (step: JourneyStep) => !state.journey[step] && set({ journey: { ...state.journey, [step]: true } }),
  saveWorkflow: (w: BuiltWorkflow) => set({ built: [w, ...state.built.filter((x) => x.id !== w.id)] }),
  restartJourney: () => set({ role: null, persona: null, journey: {}, built: [] }),
}

export function useGravity() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
}
