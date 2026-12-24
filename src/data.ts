// src/data.ts
import { config, getApiBase, isDemo } from './config'

export const colors = { sun: '#fde068', blush: '#f7d6e6', lavender: '#e6e8fa', mint: '#dff3ee' } as const
export const colorLabels = { sun: 'Jaune', blush: 'Rose', lavender: 'Lavande', mint: 'Menthe' }
export type Color = keyof typeof colors
export type Level = 'Bronze' | 'Argent' | 'Or'
export type Tier = { description: string; points: number }
export type User = { id: string; name: string; email?: string }
export type ActivityInput = { title: string; date: string; time: string; color: Color; tiers: [Tier, Tier, Tier] }
export type Activity = ActivityInput & { id: string; completedTier: number | null }
export type Entry = { id: string; title: string; date: string; points: number; color: Color }
export type Metrics = { points: number; completed: number; successRate: number | null }
export type SeriesPoint = { date: string; points: number }
export type Progress = { level: Level | null; total: number; percent: number | null; next: Level | null; remaining: number | null }
export type Rank = { rank: number; name: string; level: Level | null; score: number; isCurrent?: boolean }
export type Snapshot = {
  activities: Activity[]; history: Entry[]; metrics: Metrics; series: SeriesPoint[]; progress: Progress; leaderboard: Rank[]
}

export const day = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const parseDay = (value: string) => new Date(`${value}T12:00:00`)
export function shift(date: Date, amount: number) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + amount)
  return copy
}
export const formatDate = (value: Date | string, options: Intl.DateTimeFormatOptions) =>
  (typeof value === 'string' ? parseDay(value) : value).toLocaleDateString('fr-FR', options)
export const num = (value: number) => value.toLocaleString('fr-FR')

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

/**
 * Couche HTTP unique. Toutes les requêtes API passent par ici.
 * - credentials: 'include' (cookie de session opaque côté Flask)
 * - pas de cache, pas de redirection silencieuse
 * - timeout 12 s
 * - parse JSON tolérant (204 -> undefined)
 * - ApiError porte le status HTTP et le message serveur
 */
async function request(path: string, method = 'GET', body?: unknown, empty = false): Promise<unknown> {
  const base = getApiBase()
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      headers: { Accept: 'application/json', ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Le serveur Flask est injoignable. Vérifiez son adresse et réessayez.', 0)
  }
  const payload: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)
  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload && 'message' in payload && typeof payload.message === 'string'
        ? payload.message
        : undefined
    throw new ApiError(
      message || (response.status === 401 ? 'Session absente ou expirée.' : `La requête a échoué (${response.status}).`),
      response.status,
    )
  }
  if (empty && response.status !== 204) {
    throw new ApiError(
      'L’API n’a pas confirmé l’action avec le statut attendu (204). Recharge les données avant de réessayer.',
      response.status,
    )
  }
  return payload
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string'
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const dateText = (value: unknown) => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
const level = (value: unknown) => value === null || value === 'Bronze' || value === 'Argent' || value === 'Or'
const color = (value: unknown) => text(value) && Object.hasOwn(colors, value)
const nullableNumber = (value: unknown) => value === null || number(value)

function readUser(payload: unknown): User {
  if (record(payload) && record(payload.user) && text(payload.user.id) && text(payload.user.name)) {
    return { id: payload.user.id, name: payload.user.name, email: text(payload.user.email) ? payload.user.email : undefined }
  }
  throw new Error('Réponse de session invalide. Vérifie le contrat de l’API.')
}

function readSnapshot(value: unknown): Snapshot {
  if (
    record(value)
    && Array.isArray(value.activities) && value.activities.every(a => record(a) && text(a.id) && text(a.title) && dateText(a.date) && text(a.time) && color(a.color)
      && (a.completedTier === null || a.completedTier === 0 || a.completedTier === 1 || a.completedTier === 2)
      && Array.isArray(a.tiers) && a.tiers.length === 3 && a.tiers.every(t => record(t) && text(t.description) && Number.isSafeInteger(t.points)))
    && Array.isArray(value.history) && value.history.every(e => record(e) && text(e.id) && text(e.title) && dateText(e.date) && number(e.points) && color(e.color))
    && Array.isArray(value.series) && value.series.every(p => record(p) && dateText(p.date) && number(p.points))
    && Array.isArray(value.leaderboard) && value.leaderboard.every(r => record(r) && number(r.rank) && text(r.name) && level(r.level) && number(r.score))
    && record(value.metrics) && number(value.metrics.points) && number(value.metrics.completed) && nullableNumber(value.metrics.successRate)
    && record(value.progress) && level(value.progress.level) && number(value.progress.total) && nullableNumber(value.progress.percent) && level(value.progress.next) && nullableNumber(value.progress.remaining)
  ) {
    return value as Snapshot
  }
  throw new Error('Les données du carnet ne respectent pas le contrat de l’API.')
}

/* ------------------------------------------------------------------ */
/* MODE DÉMO                                                          */
/* ------------------------------------------------------------------ */

const demoTiers = [
  { description: 'Premiers pas', points: 20 },
  { description: 'Objectif atteint', points: 40 },
  { description: 'Défi dépassé', points: 60 },
] satisfies [Tier, Tier, Tier]

const demoUser: User = { id: 'demo', name: 'Camille' }

/** Clé versionnée : un changement de schéma futur invalide proprement l'ancien état. */
const STORAGE_KEY = 'carnet-ete:demo:v1'

type DemoAccount = { user: User; password: string }

type DemoState = {
  activeUserId: string | null
  accounts: Record<string, DemoAccount>
  activities: Record<string, Activity[]>
  history: Record<string, Entry[]>
}

function emptyState(): DemoState {
  return { activeUserId: null, accounts: {}, activities: {}, history: {} }
}

function readStorage(): DemoState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!record(parsed)) return null
    if (!record(parsed.accounts) || !record(parsed.activities) || !record(parsed.history)) return null
    if (!(parsed.activeUserId === null || typeof parsed.activeUserId === 'string')) return null
    return parsed as DemoState
  } catch {
    return null
  }
}

function writeStorage(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Stockage indisponible (mode privé, quota). On continue en mémoire.
  }
}

let state: DemoState = readStorage() ?? emptyState()

function persist() { writeStorage(state) }

function seedDemo(userId: string) {
  if (state.activities[userId]) return
  const now = new Date()
  const monday = shift(now, -((now.getDay() + 6) % 7))
  const examples = [
    ['Lecture au soleil', 'sun', 1, '10:00'],
    ['Balade à vélo', 'mint', 2, '15:00'],
    ['Croquis au parc', 'blush', 3, '11:00'],
    ['Yoga en plein air', 'lavender', 4, '08:00'],
    ['Pique-nique au parc', 'sun', 5, '12:00'],
  ] as const
  const past = [
    ['Lecture au soleil', 'sun', -1, 60],
    ['Balade à vélo', 'mint', -3, 40],
    ['Croquis au parc', 'blush', -5, 40],
    ['Yoga en plein air', 'lavender', -8, 60],
    ['Balade matinale', 'mint', -10, 60],
    ['Un chapitre de plus', 'sun', -14, 20],
    ['Croquis du jardin', 'blush', -17, 40],
    ['Marché du matin', 'mint', -20, 40],
    ['Étirements au réveil', 'lavender', -23, 40],
    ['Balade en forêt', 'mint', -27, 60],
    ['Lecture au jardin', 'sun', -28, 20],
  ] as const

  const history: Entry[] = userId === 'demo'
    ? past.map(([title, color, offset, points], i) => ({
        id: `past-${i}`, title, color, date: day(shift(now, offset)), points,
      }))
    : []
  state.history[userId] = history
  state.activities[userId] = userId === 'demo'
    ? [
        ...examples.map(([title, color, offset, time], i) => ({
          id: `up-${i}`, title, color, date: day(shift(monday, offset)), time, tiers: demoTiers, completedTier: null,
        })),
        ...history.map(({ points, ...event }) => ({
          ...event, time: '10:00', tiers: demoTiers,
          completedTier: demoTiers.findIndex(t => t.points === points),
        })),
        ...[-1, -6, -11].map((offset, i) => ({
          id: `missed-${i}`,
          title: ['Journal du matin', 'Marche du soir', 'Séance de dessin'][i],
          color: 'lavender' as const,
          date: day(shift(now, offset)),
          time: '17:00',
          tiers: demoTiers,
          completedTier: null,
        })),
      ]
    : []
  persist()
}

function currentUserId(): string {
  const id = state.activeUserId
  if (!id || !state.accounts[id]) throw new ApiError('Session absente.', 401)
  seedDemo(id)
  return id
}

function demoSnapshot(from: string, to: string): Snapshot {
  const id = currentUserId()
  const activities = state.activities[id]!
  const history = [...state.history[id]!].sort((a, b) => b.date.localeCompare(a.date))
  const entries = history.filter(e => e.date >= from && e.date <= to)
  const pastIncomplete = activities.filter(a => a.date >= from && a.date <= to && a.date < day() && a.completedTier === null).length
  const eligible = entries.length + pastIncomplete
  const points = entries.reduce((sum, e) => sum + e.points, 0)
  const total = history.reduce((sum, e) => sum + e.points, 0)
  const series: SeriesPoint[] = []
  for (let cursor = parseDay(from); day(cursor) <= to; cursor = shift(cursor, 1)) {
    const date = day(cursor)
    series.push({ date, points: entries.filter(e => e.date === date).reduce((sum, e) => sum + e.points, 0) })
  }
  const leaderboard: Rank[] = [
    { rank: 0, name: 'Léa', level: 'Or', score: 860 },
    { rank: 0, name: 'Noah', level: 'Or', score: 710 },
    { rank: 0, name: 'Inès', level: 'Argent', score: 540 },
    { rank: 0, name: 'Sacha', level: 'Bronze', score: 310 },
    { rank: 0, name: 'Lou', level: 'Bronze', score: 220 },
    { rank: 0, name: state.accounts[id]!.user.name, level: id === 'demo' ? 'Argent' : null, score: total, isCurrent: true },
  ]
  return {
    activities: [...activities],
    history,
    series,
    metrics: { points, completed: entries.length, successRate: eligible ? Math.round(100 * entries.length / eligible) : null },
    progress: { level: id === 'demo' ? 'Argent' : null, total, percent: null, next: null, remaining: null },
    leaderboard: leaderboard.sort((a, b) => b.score - a.score).slice(0, 5).map((r, i) => ({ ...r, rank: i + 1 })),
  }
}

/* ------------------------------------------------------------------ */
/* API PUBLIQUE                                                       */
/* ------------------------------------------------------------------ */

export const api = {
  session: async (): Promise<User | null> => {
    if (isDemo) {
      const id = state.activeUserId
      if (!id || !state.accounts[id]) return null
      return state.accounts[id]!.user
    }
    try {
      return readUser(await request('/auth/session'))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  },

  auth: async (action: 'login' | 'register', input: { email: string; password: string; name?: string }): Promise<User> => {
    if (!isDemo) return readUser(await request(`/auth/${action}`, 'POST', input))

    if (action === 'register') {
      const existing = Object.values(state.accounts).find(a => a.user.email === input.email)
      if (existing) throw new Error('Cette adresse est déjà utilisée dans la démo.')
      const id = crypto.randomUUID()
      state.accounts[id] = { user: { id, name: input.name!, email: input.email }, password: input.password }
      state.activeUserId = id
      persist()
      seedDemo(id)
      return state.accounts[id]!.user
    }

    const account = Object.values(state.accounts).find(a => a.user.email === input.email)
    if (!account || account.password !== input.password) {
      throw new Error('Adresse ou mot de passe de démo incorrect.')
    }
    state.activeUserId = account.user.id
    persist()
    seedDemo(account.user.id)
    return account.user
  },

  enterDemo: (): User => {
    if (!isDemo) throw new Error('Le mode démo est désactivé.')
    if (!state.accounts.demo) {
      state.accounts.demo = { user: demoUser, password: '' }
    }
    state.activeUserId = 'demo'
    persist()
    seedDemo('demo')
    return demoUser
  },

  logout: async (): Promise<void> => {
    if (!isDemo) {
      await request('/auth/logout', 'POST', undefined, true)
      return
    }
    state.activeUserId = null
    persist()
  },

  snapshot: async (from: string, to: string): Promise<Snapshot> => {
    if (isDemo) return demoSnapshot(from, to)
    return readSnapshot(await request(`/workspace?${new URLSearchParams({ from, to })}`))
  },

  save: async (input: ActivityInput, id?: string): Promise<void> => {
    if (!isDemo) {
      await request(id ? `/activities/${encodeURIComponent(id)}` : '/activities', id ? 'PATCH' : 'POST', input, true)
      return
    }
    const userId = currentUserId()
    const items = state.activities[userId]!
    if (!id) {
      items.push({ ...input, id: crypto.randomUUID(), completedTier: null })
    } else {
      const index = items.findIndex(a => a.id === id)
      if (index < 0) throw new Error('Activité introuvable.')
      items[index] = { ...items[index], ...input }
    }
    persist()
  },

  remove: async (id: string): Promise<void> => {
    if (!isDemo) {
      await request(`/activities/${encodeURIComponent(id)}`, 'DELETE', undefined, true)
      return
    }
    const userId = currentUserId()
    state.activities[userId] = state.activities[userId]!.filter(a => a.id !== id)
    persist()
  },

  complete: async (id: string, tierIndex: number): Promise<void> => {
    if (!isDemo) {
      await request(`/activities/${encodeURIComponent(id)}/completion`, 'POST', { tierIndex }, true)
      return
    }
    const userId = currentUserId()
    const activity = state.activities[userId]!.find(a => a.id === id)
    if (!activity || activity.completedTier !== null || !activity.tiers[tierIndex]) {
      throw new Error('Ce palier ne peut pas être enregistré.')
    }
    activity.completedTier = tierIndex
    state.history[userId]!.push({
      id, title: activity.title, date: day(), points: activity.tiers[tierIndex].points, color: activity.color,
    })
    persist()
  },
}

/** Réinitialise l'état démo en mémoire (utile pour les tests). */
export function __resetDemoState(): void {
  state = emptyState()
  persist()
}

/** Exposé pour les tests : permet de vider le storage sans recharger le module. */
export const __STORAGE_KEY = STORAGE_KEY