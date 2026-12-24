// src/data.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

async function loadData(mode: 'demo' | 'api' | undefined, apiUrl?: string) {
  vi.resetModules()
  vi.stubEnv('VITE_APP_MODE', mode as string | undefined)
  if (apiUrl !== undefined) vi.stubEnv('VITE_API_URL', apiUrl)
  else vi.stubEnv('VITE_API_URL', undefined as unknown as string)
  return {
    config: await import('./config'),
    data: await import('./data'),
  }
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('config', () => {
  it('refuse un mode absent', async () => {
    const { config } = await loadData(undefined)
    expect(config.config.valid).toBe(false)
    if (!config.config.valid) {
      expect(config.config.reason).toMatch(/VITE_APP_MODE/)
    }
  })

  it('refuse un mode inconnu', async () => {
    const { config } = await loadData('production' as 'demo')
    expect(config.config.valid).toBe(false)
  })

  it('accepte le mode demo', async () => {
    const { config } = await loadData('demo')
    expect(config.config.valid).toBe(true)
    if (config.config.valid) expect(config.config.mode).toBe('demo')
    expect(config.isDemo).toBe(true)
    expect(config.isApi).toBe(false)
  })

  it('refuse le mode api sans URL', async () => {
    const { config } = await loadData('api')
    expect(config.config.valid).toBe(false)
  })

  it('refuse le mode api avec une URL invalide', async () => {
    const { config } = await loadData('api', 'not-a-url')
    expect(config.config.valid).toBe(false)
  })

  it('accepte le mode api avec une URL valide et normalise le slash final', async () => {
    const { config } = await loadData('api', 'http://127.0.0.1:5000/api/')
    expect(config.config.valid).toBe(true)
    if (config.config.valid && config.config.mode === 'api') {
      expect(config.config.apiUrl).toBe('http://127.0.0.1:5000/api')
    }
    expect(config.isDemo).toBe(false)
    expect(config.isApi).toBe(true)
  })
})

describe('mode démo', () => {
  it('enterDemo ouvre le carnet de Camille', async () => {
    const { data } = await loadData('demo')
    const user = data.api.enterDemo()
    expect(user.name).toBe('Camille')
    expect(await data.api.session()).toMatchObject({ name: 'Camille' })
  })

  it('logout renvoie une session nulle sans effacer les données', async () => {
    const { data } = await loadData('demo')
    data.api.enterDemo()
    await data.api.logout()
    expect(await data.api.session()).toBeNull()
  })

  it('snapshot initial contient des activités de démo', async () => {
    const { data } = await loadData('demo')
    data.api.enterDemo()
    const from = data.day(data.shift(new Date(), -30))
    const to = data.day(new Date())
    const snap = await data.api.snapshot(from, to)
    expect(snap.activities.length).toBeGreaterThan(0)
    expect(snap.history.length).toBeGreaterThan(0)
    expect(snap.series.length).toBeGreaterThan(0)
    expect(snap.leaderboard.length).toBeGreaterThan(0)
    expect(snap.leaderboard.length).toBeLessThanOrEqual(5)
  })

  it('créer, modifier, supprimer une activité persiste en localStorage', async () => {
    const { data } = await loadData('demo')
    data.api.enterDemo()
    const from = data.day(data.shift(new Date(), -30))
    const to = data.day(new Date())
    const before = await data.api.snapshot(from, to)
    const countBefore = before.activities.length

    await data.api.save({
      title: 'Test activité',
      date: to,
      time: '09:00',
      color: 'mint',
      tiers: [
        { description: 'Palier A', points: 10 },
        { description: 'Palier B', points: 20 },
        { description: 'Palier C', points: 30 },
      ],
    })
    const afterCreate = await data.api.snapshot(from, to)
    expect(afterCreate.activities.length).toBe(countBefore + 1)
    const created = afterCreate.activities.find(a => a.title === 'Test activité')
    expect(created).toBeTruthy()

    await data.api.save(
      {
        title: 'Test activité modifiée',
        date: to,
        time: '10:00',
        color: 'blush',
        tiers: [
          { description: 'X', points: 5 },
          { description: 'Y', points: 15 },
          { description: 'Z', points: 25 },
        ],
      },
      created!.id,
    )
    const afterEdit = await data.api.snapshot(from, to)
    expect(afterEdit.activities.find(a => a.id === created!.id)?.title).toBe('Test activité modifiée')

    await data.api.remove(created!.id)
    const afterDelete = await data.api.snapshot(from, to)
    expect(afterDelete.activities.find(a => a.id === created!.id)).toBeUndefined()
  })

  it('completer un palier ajoute une entrée d’historique et empêche la double-validation', async () => {
    const { data } = await loadData('demo')
    data.api.enterDemo()
    const from = data.day(data.shift(new Date(), -30))
    const to = data.day(new Date())
    const snap = await data.api.snapshot(from, to)
    const activity = snap.activities.find(a => a.completedTier === null)
    expect(activity).toBeTruthy()
    const historyBefore = snap.history.length

    await data.api.complete(activity!.id, 0)
    const after = await data.api.snapshot(from, to)
    expect(after.history.length).toBe(historyBefore + 1)
    expect(after.activities.find(a => a.id === activity!.id)?.completedTier).toBe(0)

    await expect(data.api.complete(activity!.id, 1)).rejects.toThrow()
  })

  it('register + login fictifs persistent entre deux chargements', async () => {
    const first = await loadData('demo')
    await first.data.api.auth('register', {
      name: 'Alex',
      email: 'alex@example.test',
      password: 'supersecret',
    })
    expect(await first.data.api.session()).toMatchObject({ name: 'Alex' })

    const second = await loadData('demo')
    const user = await second.data.api.session()
    expect(user?.name).toBe('Alex')
  })

  it('auth rejette un mot de passe incorrect', async () => {
    const { data } = await loadData('demo')
    await data.api.auth('register', {
      name: 'Sam',
      email: 'sam@example.test',
      password: 'correct',
    })
    await data.api.logout()
    await expect(
      data.api.auth('login', { email: 'sam@example.test', password: 'wrong' }),
    ).rejects.toThrow(/incorrect/i)
  })
})

describe('mode API', () => {
  const API_URL = 'http://127.0.0.1:5000/api'

  it('session retourne null sur 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'nope' }), { status: 401 })))
    const { data } = await loadData('api', API_URL)
    expect(await data.api.session()).toBeNull()
  })

  it('session lève une ApiError sur erreur réseau', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network down') }))
    const { data } = await loadData('api', API_URL)
    await expect(data.api.session()).rejects.toBeInstanceOf(data.ApiError)
  })

  it('snapshot valide la forme du payload', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ wrong: true }), { status: 200 })))
    const { data } = await loadData('api', API_URL)
    await expect(data.api.snapshot('2024-01-01', '2024-01-07')).rejects.toThrow(/contrat/i)
  })

  it('snapshot accepte un payload valide', async () => {
    const valid = {
      activities: [],
      history: [],
      metrics: { points: 0, completed: 0, successRate: null },
      series: [{ date: '2024-01-01', points: 0 }],
      progress: { level: null, total: 0, percent: null, next: null, remaining: null },
      leaderboard: [],
    }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(valid), { status: 200 })))
    const { data } = await loadData('api', API_URL)
    const snap = await data.api.snapshot('2024-01-01', '2024-01-07')
    expect(snap.metrics.points).toBe(0)
  })

  it('save exige un 204 (sinon ApiError)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })))
    const { data } = await loadData('api', API_URL)
    await expect(
      data.api.save({
        title: 't', date: '2024-01-01', time: '', color: 'sun',
        tiers: [
          { description: 'a', points: 1 },
          { description: 'b', points: 2 },
          { description: 'c', points: 3 },
        ],
      }),
    ).rejects.toThrow(/204/)
  })

  it('save réussit sur 204', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
    const { data } = await loadData('api', API_URL)
    await data.api.save({
      title: 't', date: '2024-01-01', time: '', color: 'sun',
      tiers: [
        { description: 'a', points: 1 },
        { description: 'b', points: 2 },
        { description: 'c', points: 3 },
      ],
    })
  })

  it('login renvoie l’utilisateur et expose les erreurs serveur', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(JSON.stringify({ user: { id: 'u1', name: 'Alice', email: 'a@b.c' } }), { status: 200 }),
    ))
    const { data } = await loadData('api', API_URL)
    expect(await data.api.auth('login', { email: 'a@b.c', password: 'x' })).toMatchObject({ name: 'Alice' })

    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(JSON.stringify({ message: 'Identifiants invalides' }), { status: 401 }),
    ))
    await expect(data.api.auth('login', { email: 'a@b.c', password: 'x' })).rejects.toThrow(/Identifiants/)
  })
})