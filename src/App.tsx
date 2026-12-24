// src/App.tsx
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createBrowserRouter, Link, Navigate, NavLink, Outlet, RouterProvider, useLocation } from 'react-router'
import {
  ArrowRight, CalendarDays, CircleAlert, CircleCheck, FlaskConical,
  LayoutDashboard, ListChecks, LogOut, Plus, TrendingUp, Trophy,
} from 'lucide-react'
import { config, isDemo } from './config'
import { api, ApiError, day, formatDate, shift, type Snapshot, type User } from './data'
import { ActivityDialog, type DialogState } from './activity-dialog'
import { Activities, Calendar, Dashboard, Leaderboard, Missing, Progression, type Workspace } from './views'
import { Art, Avatar, Brand, card, heading, inputClass, primary, secondary } from './ui'

const navigation = [
  { to: '/', label: 'Tableau de bord', mobile: 'Accueil', Icon: LayoutDashboard },
  { to: '/progression', label: 'Progression', mobile: 'Progression', Icon: TrendingUp },
  { to: '/calendrier', label: 'Calendrier', mobile: 'Calendrier', Icon: CalendarDays },
  { to: '/activites', label: 'Activités', mobile: 'Activités', Icon: ListChecks },
  { to: '/classement', label: 'Classement', mobile: 'Top 5', Icon: Trophy },
]
const message = (error: unknown) => error instanceof Error ? error.message : 'Une erreur est survenue.'

/* ------------------------------------------------------------------ */
/* Écran d'erreur de configuration (VITE_APP_MODE absent ou invalide) */
/* ------------------------------------------------------------------ */
function ConfigError({ reason }: { reason: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className={`${card} max-w-lg p-6`}>
        <h1 className={heading}>Configuration invalide</h1>
        <p className="my-4 text-sm text-muted" role="alert">{reason}</p>
        <p className="text-sm text-muted">
          Le mode de l’application doit être explicitement défini dans{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-xs">.env.local</code> :
          <code className="ml-1 rounded bg-surface px-1.5 py-0.5 text-xs">VITE_APP_MODE=demo</code>{' '}
          ou <code className="rounded bg-surface px-1.5 py-0.5 text-xs">VITE_APP_MODE=api</code>.
          Aucun repli automatique n’est effectué.
        </p>
      </div>
    </main>
  )
}

function Auth({ onUser }: { onUser: (user: User) => void }) {
  const action = useLocation().pathname === '/inscription' ? 'register' : 'login'
  const register = action === 'register'
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') || '').trim()
    const email = String(fields.get('email')).trim().toLowerCase()
    const password = String(fields.get('password'))
    if (register && (!name || password !== fields.get('confirm'))) {
      setNotice(!name ? 'Le pseudonyme est obligatoire.' : 'Les mots de passe ne correspondent pas.')
      return
    }
    setPending(true)
    setNotice('')
    try {
      onUser(await api.auth(action, { email, password, ...(register ? { name } : {}) }))
    } catch (error) {
      setNotice(message(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[.85fr_1fr]">
      <aside className="relative isolate overflow-hidden bg-[#121212] p-6 text-white lg:p-10">
        <Brand />
        <div className="mt-10 hidden max-w-sm lg:block">
          <p className="font-display text-5xl leading-tight font-extrabold tracking-tight">Un été à ton rythme.</p>
          <p className="mt-4 text-base text-[#ded4c7]">Un carnet pour organiser tes activités et célébrer tes progrès.</p>
        </div>
        <div className="absolute bottom-0 left-0 -z-10 hidden w-full lg:block"><Art /></div>
      </aside>
      <div className="grid place-items-center px-4 py-8">
        <section className={`${card} w-full max-w-md p-5 sm:p-8`}>
          <h1 className={heading}>{register ? 'Créer un compte' : 'Connexion'}</h1>
          <p className="mt-2 text-sm text-muted">
            {isDemo
              ? 'Démo locale : utilise uniquement des identifiants fictifs. Les comptes sont conservés dans ce navigateur.'
              : 'Connecte-toi pour retrouver ton carnet personnel.'}
          </p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            {register && (
              <label className="block text-sm font-bold">
                Pseudonyme
                <input name="name" required maxLength={40} autoComplete="nickname" className={`${inputClass} mt-1`} />
              </label>
            )}
            <label className="block text-sm font-bold">
              Adresse e-mail
              <input name="email" type="email" required maxLength={254} autoComplete="email" className={`${inputClass} mt-1`} />
            </label>
            <label className="block text-sm font-bold">
              Mot de passe
              <input
                name="password" type="password" required minLength={register ? 8 : undefined}
                autoComplete={register ? 'new-password' : 'current-password'} className={`${inputClass} mt-1`}
              />
            </label>
            {register && (
              <label className="block text-sm font-bold">
                Confirmer le mot de passe
                <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={`${inputClass} mt-1`} />
              </label>
            )}
            {notice && <p role="alert" className="rounded-xl bg-blush p-3 text-sm text-[#782247]">{notice}</p>}
            <button className={`${primary} mt-2 w-full`} disabled={pending}>
              {pending ? 'Patiente un instant…' : register ? 'M’inscrire' : 'Me connecter'}
              <ArrowRight size={17} />
            </button>
          </form>
          <Link
            className="mt-2 inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
            to={register ? '/connexion' : '/inscription'}
          >
            {register ? 'J’ai déjà un compte' : 'Créer un compte'}
          </Link>
          {isDemo && (
            <button className={`${secondary} mt-2 w-full`} onClick={() => onUser(api.enterDemo())}>
              <FlaskConical size={16} /> Ouvrir le carnet de démonstration
            </button>
          )}
        </section>
      </div>
    </main>
  )
}

type LoadState = { state: 'loading' } | { state: 'error'; text: string } | { state: 'ready'; user: User | null }

function Root() {
  const [session, setSession] = useState<LoadState>({ state: 'loading' })
  const [attempt, retry] = useState(0)
  const location = useLocation()
  const authPage = location.pathname === '/connexion' || location.pathname === '/inscription'

  useEffect(() => {
    let live = true
    api.session()
      .then(user => { if (live) setSession({ state: 'ready', user }) })
      .catch(error => { if (live) setSession({ state: 'error', text: message(error) }) })
    return () => { live = false }
  }, [attempt])

  if (!config.valid) return <ConfigError reason={config.reason} />
  if (session.state === 'loading') {
    return <main className="grid min-h-dvh place-items-center px-4"><p role="status">Vérification de la session…</p></main>
  }
  if (session.state === 'error') {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <div className={`${card} max-w-md p-6`}>
          <h1 className={heading}>Session indisponible</h1>
          <p className="my-4 text-sm text-muted" role="alert">{session.text}</p>
          <button className={primary} onClick={() => { setSession({ state: 'loading' }); retry(v => v + 1) }}>
            Réessayer
          </button>
        </div>
      </main>
    )
  }
  if (!session.user) {
    return authPage
      ? <Auth key={location.pathname} onUser={user => setSession({ state: 'ready', user })} />
      : <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  }
  if (authPage) {
    const to: unknown = location.state?.from
    return <Navigate to={typeof to === 'string' && navigation.some(route => route.to === to) ? to : '/'} replace />
  }
  return <Shell key={session.user.id} user={session.user} onEnd={() => setSession({ state: 'ready', user: null })} />
}

function Shell({ user, onEnd }: { user: User; onEnd: () => void }) {
  const [today, setToday] = useState(() => new Date())
  const [days, setDays] = useState(30)
  const [loaded, setLoaded] = useState<{ days: number; data: Snapshot } | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [logoutPending, setLogoutPending] = useState(false)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const requests = useRef(0)
  const location = useLocation()
  const end = useRef(onEnd)
  end.current = onEnd

  useEffect(() => {
    const tick = window.setInterval(() => setToday(current => day(current) === day() ? current : new Date()), 30000)
    return () => clearInterval(tick)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.error ? 9000 : 5000)
    return () => clearTimeout(timer)
  }, [toast])

  const from = day(shift(today, 1 - days))
  const to = day(today)

  async function refresh() {
    const request = ++requests.current
    setLoading(true)
    setLoadError('')
    try {
      const data = await api.snapshot(from, to)
      if (request !== requests.current) return
      setLoaded({ days, data })
    } catch (error) {
      if (request !== requests.current) return
      if (error instanceof ApiError && error.status === 401) end.current()
      else setLoadError(message(error))
    } finally {
      if (request === requests.current) setLoading(false)
    }
  }

  useEffect(() => { void refresh(); return () => { requests.current++ } }, [from, to])

  async function mutate(run: () => Promise<void>, success: string) {
    try { await run() }
    catch (error) { if (error instanceof ApiError && error.status === 401) onEnd(); throw error }
    setToast({ text: success })
    await refresh()
  }

  async function logout() {
    setLogoutPending(true)
    try { await api.logout(); onEnd() }
    catch (error) {
      if (error instanceof ApiError && error.status === 401) onEnd()
      else setToast({ text: message(error), error: true })
    } finally { setLogoutPending(false) }
  }

  const create = (date?: string) => setDialog({ type: 'form', date })
  const workspace: Workspace | null = loaded ? {
    user, data: loaded.data, days: loaded.days, setDays, today,
    create,
    edit: activity => setDialog({ type: 'form', activity }),
    show: activity => setDialog({ type: 'show', activity }),
  } : null

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[224px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded-xl bg-sun p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Aller au contenu
      </a>
      <aside className="flex flex-col bg-[#121212] px-4 pt-4 pb-2 text-white lg:sticky lg:top-0 lg:h-dvh lg:px-4 lg:pt-6 lg:pb-5 xl:px-4.5">
        <div className="flex items-center justify-between gap-3 px-1 lg:justify-start">
          <Link to="/" className="rounded-xl" aria-label="Carnet d’été, accueil"><Brand /></Link>
          {isDemo && <span className="rounded-full bg-[#30302d] px-2 py-1 text-xs font-bold text-sun lg:hidden">Démo</span>}
        </div>
        <p className="mt-11.25 mb-3 hidden px-3 text-xs font-bold tracking-[0.13em] text-[#aca59b] lg:block">ESPACE PERSONNEL</p>
        <nav aria-label="Navigation principale" className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-5 lg:mt-0 lg:flex lg:flex-col lg:gap-2">
          {navigation.map(({ to, label, mobile, Icon }) => (
            <NavLink
              key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] px-1.5 text-sm font-semibold transition-colors lg:justify-start lg:gap-3 lg:px-3 ${
                  isActive ? 'bg-sun font-bold! text-ink' : 'text-[#e6e0d7] hover:bg-[#2a2926]'
                }`
              }
            >
              <Icon size={18} className="hidden shrink-0 sm:block" />
              <span className="lg:hidden">{mobile}</span>
              <span className="hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden space-y-4 lg:block">
          {isDemo && (
            <div className="rounded-2xl border border-[#3b3832] bg-[#22211f] px-3.5 py-3.5">
              <p className="flex items-center gap-2 text-sm font-bold text-sun"><FlaskConical size={16} /> Mode démonstration</p>
              <p className="mt-1.5 text-sm leading-snug text-[#ded7cc]">
                Données fictives, conservées dans ce navigateur (localStorage).
              </p>
            </div>
          )}
          <div className="flex items-center gap-2.5 border-t border-[#37332d] px-1 pt-4">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="text-sm text-[#ded7cc]">Mon espace</p>
            </div>
            <button
              type="button" disabled={logoutPending} onClick={logout}
              aria-label="Se déconnecter" title="Se déconnecter"
              className="grid size-11 shrink-0 place-items-center rounded-xl text-[#ded7cc] hover:bg-[#2a2926]"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="border-b border-stroke bg-paper">
          <div className="mx-auto flex min-h-16.75 max-w-355 flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 xl:px-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-muted capitalize">
              <CalendarDays size={16} />
              {formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <div className="flex items-center gap-2 sm:gap-3">
              <button className={`${primary} px-3 sm:px-4`} onClick={() => create()} disabled={!loaded}>
                <Plus size={17} />
                <span className="hidden sm:inline">Nouvelle activité</span>
                <span className="sm:hidden">Ajouter</span>
              </button>
              <div className="hidden sm:block"><Avatar name={user.name} /></div>
              <button
                aria-label="Se déconnecter" onClick={logout} disabled={logoutPending}
                title="Se déconnecter" className="grid size-11 place-items-center rounded-xl hover:bg-surface lg:hidden"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-355 px-4 pt-5 pb-10 sm:px-6 xl:px-8 xl:pt-6" tabIndex={-1}>
          {loadError && (
            <div role="alert" className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#e7afc7] bg-blush p-3 text-sm text-[#69203e]">
              <CircleAlert size={18} />
              <p className="flex-1">
                {loadError}
                {loaded && ' Les données affichées peuvent être anciennes.'}
              </p>
              <button className={secondary} onClick={refresh}>Réessayer</button>
            </div>
          )}
          {loading && (
            <p role="status" className={`${loaded ? 'sr-only' : 'py-10 text-sm text-muted'}`}>
              Chargement du carnet…
            </p>
          )}
          {workspace && (
            <div aria-busy={loading}>
              <Outlet key={location.pathname} context={workspace} />
            </div>
          )}
        </main>
      </div>
      {toast && (
        <div
          role={toast.error ? 'alert' : 'status'}
          className={`fixed right-4 bottom-4 z-20 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold shadow-lg ${
            toast.error ? 'border-[#e7afc7] bg-blush text-[#69203e]' : 'border-[#9ac9b6] bg-mint'
          }`}
        >
          {toast.error ? <CircleAlert size={18} /> : <CircleCheck size={18} />} {toast.text}
        </div>
      )}
      {dialog && (
        <ActivityDialog
          key={`${dialog.type}-${dialog.activity?.id || 'new'}`}
          state={dialog} set={setDialog} close={() => setDialog(null)}
          save={(data, id) => mutate(() => api.save(data, id), id ? 'Activité modifiée.' : 'Activité créée.')}
          remove={id => mutate(() => api.remove(id), 'Activité supprimée.')}
          complete={(id, index) => mutate(() => api.complete(id, index), 'Palier enregistré.')}
        />
      )}
    </div>
  )
}

const router = createBrowserRouter([{
  path: '/', Component: Root, children: [
    { index: true, Component: Dashboard },
    { path: 'progression', Component: Progression },
    { path: 'calendrier', Component: Calendar },
    { path: 'activites', Component: Activities },
    { path: 'classement', Component: Leaderboard },
    { path: 'connexion' },
    { path: 'inscription' },
    { path: '*', Component: Missing },
  ],
}])

export default function App() { return <RouterProvider router={router} /> }