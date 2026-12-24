// src/views.tsx
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import {
  CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Clock3, ListChecks, Plus, Target, Trophy, Zap,
} from 'lucide-react'
import { colors, day, formatDate, num, shift, type Activity, type SeriesPoint, type Snapshot, type User } from './data'
import {
  Avatar, card, Empty, Hero, History, iconButton, inputClass, Levels, PageIntro, primary, secondary, SectionTitle,
} from './ui'

export type Workspace = {
  user: User; data: Snapshot; days: number; setDays: (days: number) => void; today: Date;
  create: (date?: string) => void; edit: (activity: Activity) => void; show: (activity: Activity) => void
}
export const useWorkspace = () => useOutletContext<Workspace>()

function Chart({ series, days, setDays }: { series: SeriesPoint[]; days: number; setDays: (days: number) => void }) {
  const size = days === 7 ? 1 : 5
  const groups = Array.from({ length: Math.ceil(series.length / size) }, (_, i) => {
    const range = series.slice(i * size, (i + 1) * size)
    return {
      label: formatDate(range[0].date, { day: 'numeric', month: 'short' }),
      points: range.reduce((s, p) => s + p.points, 0),
    }
  })
  const ceiling = Math.max(4, Math.ceil(Math.max(0, ...groups.map(g => g.points)) / 40) * 40)
  const floor = Math.floor(Math.min(0, ...groups.map(g => g.points)) / 40) * 40
  const span = ceiling - floor
  const peak = Math.max(...groups.map(g => g.points))
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <SectionTitle
        title="Évolution des points"
        text="Tes efforts, au fil des jours."
        action={
          <select
            className={`${inputClass} w-auto!`} value={days}
            onChange={e => setDays(Number(e.target.value))} aria-label="Période des statistiques"
          >
            <option value={30}>30 derniers jours</option>
            <option value={7}>7 derniers jours</option>
          </select>
        }
      />
      {groups.length ? (
        <div className="mt-5">
          <div className="relative h-34 pl-9" aria-hidden="true">
            <div className="absolute inset-0 flex flex-col justify-between">
              {[1, 0.75, 0.5, 0.25, 0].map(mark => (
                <div key={mark} className="relative h-0 border-t border-stroke text-xs text-muted">
                  <span className="absolute -top-2 left-0 bg-white pr-1">
                    {num(Math.round(floor + span * mark))}
                  </span>
                </div>
              ))}
            </div>
            <div className="relative flex h-full items-end">
              {groups.map((g, i) => (
                <div key={i} className="relative h-full flex-1">
                  <div
                    className={`absolute left-1/2 w-[56%] max-w-12 -translate-x-1/2 ${
                      g.points < 0 ? 'rounded-b-[7px]' : 'rounded-t-[7px]'
                    } ${g.points === peak && peak > 0 ? 'bg-pink' : 'bg-blush'}`}
                    style={{
                      height: `${g.points === 0 ? 1.5 : 100 * Math.abs(g.points) / span}%`,
                      bottom: `${100 * (Math.min(0, g.points) - floor) / span}%`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex pl-9">
            {groups.map((g, i) => (
              <div className="flex-1 text-center text-xs text-muted" key={i}>
                <span className="sr-only">{g.points} points, à partir du </span>
                {g.label}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <Empty>Aucun point à afficher sur cette période.</Empty>
        </div>
      )}
    </section>
  )
}

export function Dashboard() {
  const { user, data, days, setDays } = useWorkspace()
  const stats = [
    { title: 'Points gagnés', value: num(data.metrics.points), text: 'Points sur la période', Icon: Zap, tone: 'bg-sun' },
    { title: 'Activités terminées', value: num(data.metrics.completed), text: 'Activités sur la période', Icon: CircleCheck, tone: 'bg-mint' },
    {
      title: 'Taux de réussite',
      value: data.metrics.successRate === null ? '—' : `${num(data.metrics.successRate)} %`,
      text: data.metrics.successRate === null ? 'Pas encore de données' : 'Sur les activités éligibles',
      Icon: Target, tone: 'bg-blush',
    },
  ]
  return (
    <>
      <PageIntro title="Tableau de bord" text="Un coup d’œil sur tes objectifs et tes progrès." />
      <Hero name={user.name} />
      <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[19px] font-extrabold tracking-tight">En un coup d’œil</h2>
        <span className="inline-flex items-center gap-2 text-sm text-muted">
          <CalendarDays size={15} /> {days} derniers jours
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(({ title, value, text, Icon, tone }) => (
          <section key={title} className={`${card} p-4 sm:p-4.5`}>
            <div className="flex items-center gap-2.5">
              <span className={`${tone} grid size-9 shrink-0 place-items-center rounded-[11px]`}>
                <Icon size={17} strokeWidth={1.9} />
              </span>
              <h3 className="text-sm font-bold">{title}</h3>
            </div>
            <p className="mt-2.5 font-display text-[30px] leading-tight font-extrabold tracking-[-0.06em]">{value}</p>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </section>
        ))}
      </div>
      <div className="mt-5 grid items-stretch gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Chart series={data.series} days={days} setDays={setDays} />
        <Levels progress={data.progress} />
      </div>
      <div className="mt-5">
        <History entries={data.history.slice(0, 4)} />
      </div>
    </>
  )
}

export function Progression() {
  const { data } = useWorkspace()
  return (
    <>
      <PageIntro title="Ma progression" text="Retrouve tes niveaux, tes points cumulés et tes réussites." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Levels progress={data.progress} full />
        <History entries={data.history} full />
      </div>
    </>
  )
}

export function Leaderboard() {
  const { data } = useWorkspace()
  return (
    <>
      <PageIntro title="Classement" text="Les cinq meilleurs scores du carnet." />
      <section className={`${card} mx-auto max-w-3xl p-5 sm:p-7`}>
        <SectionTitle
          title="Top 5"
          text="Pseudonyme, niveau et points cumulés."
          action={
            <span className="grid size-11 place-items-center rounded-[13px] bg-sun">
              <Trophy size={21} />
            </span>
          }
        />
        <div className="mt-5 space-y-2">
          {data.leaderboard.length ? (
            data.leaderboard.slice(0, 5).map(rank => (
              <div
                key={rank.rank}
                className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border px-3 py-3 sm:px-4 ${
                  rank.isCurrent ? 'border-[#cfafc1] bg-[#fff3f8]' : 'border-stroke bg-paper'
                }`}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold ${
                    rank.rank === 1 ? 'bg-sun' : 'bg-surface'
                  }`}
                >
                  #{rank.rank}
                </span>
                <Avatar name={rank.name} />
                <strong className="min-w-20 flex-1 wrap-break-word text-sm">
                  {rank.name}
                  {rank.isCurrent && <span className="ml-1 text-muted"> (toi)</span>}
                </strong>
                <span className="rounded-full bg-lavender px-2 py-1 text-xs font-bold">
                  {rank.level || 'Non classé'}
                </span>
                <span className="min-w-16 text-right text-sm font-bold">{num(rank.score)} pts</span>
              </div>
            ))
          ) : (
            <Empty>Le classement est encore vide.</Empty>
          )}
        </div>
      </section>
    </>
  )
}

const timeLabel = (time: string) => time ? time.replace(':', ' h ') : 'Sans horaire'

export function Calendar() {
  const { data, today, create, show } = useWorkspace()
  const [offset, setOffset] = useState(0)
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 15000)
    return () => clearInterval(timer)
  }, [])
  const monday = shift(today, -((today.getDay() + 6) % 7) + offset * 7)
  const currentTime = `${String(clock.getHours()).padStart(2, '0')}:${String(clock.getMinutes()).padStart(2, '0')}`
  return (
    <>
      <PageIntro
        title="Calendrier"
        text="Organise tes activités, semaine après semaine."
        action={
          <button className={primary} onClick={() => create()}>
            <Plus size={17} /> Nouvelle activité
          </button>
        }
      />
      <section className={`${card} p-4 sm:p-5`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold tracking-tight" aria-live="polite">
            {formatDate(monday, { day: 'numeric', month: 'long' })} –{' '}
            {formatDate(shift(monday, 6), { day: 'numeric', month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-2">
            <button className={iconButton} aria-label="Semaine précédente" onClick={() => setOffset(v => v - 1)}>
              <ChevronLeft size={18} />
            </button>
            <button className={secondary} onClick={() => setOffset(0)}>Aujourd’hui</button>
            <button className={iconButton} aria-label="Semaine suivante" onClick={() => setOffset(v => v + 1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, index) => {
            const date = day(shift(monday, index))
            const current = date === day(clock)
            const items = data.activities
              .filter(a => a.date === date)
              .sort((a, b) => a.time.localeCompare(b.time))
            const line = (
              <div
                key="now" className="my-2 flex items-center gap-1 text-sm font-bold text-[#932653]"
                aria-label={`Heure actuelle : ${timeLabel(currentTime)}`}
              >
                <span>{currentTime}</span>
                <span className="h-0.5 flex-1 rounded bg-pink" />
              </div>
            )
            const marker = items.findIndex(item => item.time && item.time >= currentTime)
            return (
              <div
                key={date}
                className={`min-w-0 rounded-2xl border p-2.5 xl:min-h-72 ${
                  current ? 'border-[#e6a6c4] bg-[#fff5fa]' : 'border-stroke bg-paper'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-1">
                  <div>
                    <p className="text-sm font-bold capitalize">{formatDate(date, { weekday: 'short' })}</p>
                    <p className="font-display text-xl font-extrabold">{formatDate(date, { day: 'numeric' })}</p>
                  </div>
                  <button
                    aria-label={`Ajouter une activité le ${formatDate(date, { day: 'numeric', month: 'long' })}`}
                    className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-white"
                    onClick={() => create(date)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <div className="space-y-2">
                  {!items.length && !current && <p className="px-0.5 text-sm text-muted">Rien de prévu</p>}
                  {items.map((a, i) => (
                    <div key={a.id}>
                      {current && marker === i && line}
                      <button
                        onClick={() => show(a)}
                        className="w-full wrap-break-word rounded-xl px-2.5 py-2 text-left text-sm hover:ring-1 hover:ring-ink"
                        style={{ background: colors[a.color] }}
                      >
                        <span className="block font-bold">{a.title}</span>
                        <span className="mt-0.5 flex items-center gap-1">
                          <Clock3 size={13} />{timeLabel(a.time)}
                        </span>
                      </button>
                    </div>
                  ))}
                  {current && marker === -1 && line}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}

export function Activities() {
  const { data, create, edit, show } = useWorkspace()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const items = [...data.activities]
    .filter(a =>
      (filter === 'all' || (filter === 'done') === (a.completedTier !== null))
      && a.title.toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr')),
    )
    .sort((a, b) =>
      Number(a.completedTier !== null) - Number(b.completedTier !== null) || b.date.localeCompare(a.date),
    )
  return (
    <>
      <PageIntro
        title="Activités"
        text="Planifie tes activités et personnalise leurs trois paliers."
        action={
          <button className={primary} onClick={() => create()}>
            <Plus size={17} /> Nouvelle activité
          </button>
        }
      />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="w-full max-w-64 text-sm font-bold">
          Rechercher
          <input
            type="search" className={`${inputClass} mt-1 bg-white`} placeholder="Nom de l’activité"
            value={query} onChange={e => setQuery(e.target.value)}
          />
        </label>
        <label className="text-sm font-bold">
          Statut
          <select className={`${inputClass} mt-1 bg-white`} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Toutes</option>
            <option value="open">À faire</option>
            <option value="done">Terminées</option>
          </select>
        </label>
        <p className="self-end pb-2 text-sm text-muted" aria-live="polite">
          {items.length} activité{items.length > 1 ? 's' : ''}
        </p>
      </div>
      {items.length ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {items.map(a => (
            <article key={a.id} className={`${card} p-4`}>
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: colors[a.color] }}>
                  {a.completedTier === null ? <ListChecks size={19} /> : <CircleCheck size={19} />}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="wrap-break-word font-display text-lg font-extrabold tracking-tight">{a.title}</h2>
                  <p className="text-sm text-muted">
                    {formatDate(a.date, { day: 'numeric', month: 'long' })} · {timeLabel(a.time)}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                {a.tiers.map((t, index) => (
                  <div
                    key={index}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm ${
                      a.completedTier === index ? 'bg-mint' : 'bg-paper'
                    }`}
                  >
                    <span className="min-w-0 wrap-break-word">{index + 1}. {t.description}</span>
                    <strong className="shrink-0">{num(t.points)} pts</strong>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={secondary} onClick={() => show(a)}>
                  {a.completedTier === null ? 'Voir les paliers' : 'Détails'}
                </button>
                <button className={secondary} onClick={() => edit(a)}>Modifier</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty>Aucune activité ne correspond à cette recherche.</Empty>
      )}
    </>
  )
}

export function Missing() {
  return (
    <>
      <PageIntro title="Page introuvable" text="Cette page ne figure pas dans ton carnet." />
      <Link to="/" className={primary}>Retour au tableau de bord</Link>
    </>
  )
}