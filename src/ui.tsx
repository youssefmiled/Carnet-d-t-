// src/ui.tsx
import { ArrowUpRight, ChevronRight, CircleCheck, Medal, Sparkles, Sun, Trophy, CalendarDays } from 'lucide-react'
import { type ReactNode } from 'react'
import { Link } from 'react-router'
import { colors, formatDate, num, type Entry, type Progress } from './data'

export const card = 'min-w-0 rounded-[22px] border border-stroke bg-white'
export const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60'
export const primary = `${button} bg-[#161616] text-white hover:bg-[#36312d]`
export const secondary = `${button} border border-stroke bg-white text-ink hover:bg-surface`
export const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-stroke bg-white hover:bg-surface'
export const inputClass =
  'min-h-11 w-full min-w-0 rounded-xl border border-stroke bg-paper px-3 py-2 text-sm text-ink'
export const heading =
  'font-display text-[clamp(1.8rem,4vw,2.4rem)] leading-tight font-extrabold tracking-[-0.055em]'

export function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-sun text-ink">
        <Sun size={23} strokeWidth={2.1} />
      </span>
      <span className="font-display text-[21px] font-extrabold tracking-[-0.055em] text-white">
        Carnet d’été<span className="text-sun">.</span>
      </span>
    </div>
  )
}

export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-full bg-blush text-sm font-bold text-[#602b46] ${className}`}
    >
      {letters || '?'}
    </span>
  )
}

export function Art() {
  return (
    <svg aria-hidden="true" viewBox="0 0 456 248" className="size-full overflow-visible" fill="none">
      <defs>
        <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".55" fill="#6e571b" opacity=".23" />
        </pattern>
      </defs>
      <circle cx="312" cy="109" r="81" fill="#ffefaa" />
      <circle cx="312" cy="109" r="81" fill="url(#dots)" />
      <path d="M56 224C106 192 151 200 193 205c50 7 74-7 112-17 45-13 98-9 151 13v47H56z" fill="#efac72" opacity=".48" />
      <path d="M70 248c52-26 83-33 126-28 38 4 69 9 100-4 52-22 94-16 160 4v28z" fill="#f7c750" />
      <path
        d="M119 239c46-12 81-11 124-5 36 5 70 4 110-7M281 245c26 2 54-3 83-11"
        stroke="#ad7033" strokeWidth="1.2" strokeLinecap="round" opacity=".48"
      />
      <path
        d="M180 219c30-9 64-10 94-2m20 17c34-10 58-10 83-6"
        stroke="#9d622e" strokeWidth="1.4" strokeLinecap="round" opacity=".5"
      />
      <path d="M256 113l-35 116" stroke="#221a20" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M267 72l3-10" stroke="#221a20" strokeWidth="2.7" strokeLinecap="round" />
      <path
        d="M154 128c24-51 64-74 112-60 47 14 73 55 75 110-13-11-28-15-46-12-11-12-25-16-45-13-13-13-28-17-48-13-14-12-28-16-48-12Z"
        fill="#f9d4df" stroke="#281d20" strokeWidth="2" strokeLinejoin="round"
      />
      <path
        d="M202 140c14-35 35-62 64-72-17 18-22 53-16 85-13-13-29-17-48-13Zm93 26c5-39-6-76-29-98 43 13 73 51 75 110-13-11-28-15-46-12Z"
        fill="#e77d9b" stroke="#281d20" strokeWidth="1.8" strokeLinejoin="round"
      />
      <path d="M156 127c31-30 68-44 110-59" stroke="#281d20" strokeWidth="1.3" opacity=".6" />
      <path
        d="M129 182h14m-7-7v14M353 46h22m-11-11v22M393 112h12m-6-6v12"
        stroke="#2c2620" strokeWidth="1.8" strokeLinecap="round"
      />
      <path
        d="M105 95q8-7 15 2 7-9 15-2m242 61q7-5 13 1 6-7 12-2"
        stroke="#2c2620" strokeWidth="1.5" strokeLinecap="round"
      />
    </svg>
  )
}

export function PageIntro({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className={heading}>{title}</h1>
        <p className="mt-2 text-sm text-muted sm:text-base">{text}</p>
      </div>
      {action}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-32 place-items-center rounded-2xl border border-dashed border-stroke bg-paper p-5 text-center text-sm text-muted">
      {children}
    </div>
  )
}

export function SectionTitle({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="font-display text-[19px] font-extrabold tracking-[-0.035em]">{title}</h2>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      </div>
      {action}
    </div>
  )
}

export function History({ entries, full = false }: { entries: Entry[]; full?: boolean }) {
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <SectionTitle
        title={full ? 'Historique des points' : 'Activités récentes'}
        text="Les petits pas qui font la différence."
        action={
          !full && (
            <Link className={`${secondary} px-3!`} to="/progression">
              Tout voir <ChevronRight size={16} />
            </Link>
          )
        }
      />
      <div className="mt-4 divide-y divide-stroke">
        {entries.length ? (
          entries.map((e, i) => (
            <div key={`${e.id}-${i}`} className="flex items-center gap-3 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: colors[e.color] }}>
                <CircleCheck size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="wrap-break-word text-sm font-bold">{e.title}</p>
                <p className="text-sm text-muted">
                  {formatDate(e.date, { day: 'numeric', month: 'long', year: full ? 'numeric' : undefined })}
                </p>
              </div>
              <span className="text-right text-sm font-bold">
                {e.points >= 0 ? '+' : '−'}{num(Math.abs(e.points))} pts
              </span>
            </div>
          ))
        ) : (
          <Empty>Les activités terminées apparaîtront ici.</Empty>
        )}
      </div>
    </section>
  )
}

const levels = [
  { name: 'Bronze', fill: '#f4dfd0', Icon: Medal },
  { name: 'Argent', fill: '#e6e8fa', Icon: Medal },
  { name: 'Or', fill: '#fde99c', Icon: Trophy },
] as const

export function Levels({ progress, full = false }: { progress: Progress; full?: boolean }) {
  const percent = progress.percent === null ? null : Math.max(0, Math.min(100, progress.percent))
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <SectionTitle
        title="Ma progression"
        text="Chaque activité compte."
        action={
          !full && (
            <Link to="/progression" className={iconButton} aria-label="Voir ma progression">
              <ArrowUpRight size={18} />
            </Link>
          )
        }
      />
      <div className="my-4 flex items-center gap-3 rounded-2xl bg-lavender px-4 py-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-white">
          <Trophy size={20} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-muted">Niveau actuel</p>
          <p className="font-display text-xl font-extrabold">{progress.level ?? 'Non attribué'}</p>
        </div>
        <span className="ml-auto text-right text-sm font-bold">{num(progress.total)} pts</span>
      </div>
      <div className="relative grid grid-cols-3 gap-2">
        <div className="absolute top-5.25 right-[16%] left-[16%] border-t border-dashed border-[#c9c0b7]" aria-hidden="true" />
        {levels.map(({ name, fill, Icon }) => (
          <div
            key={name}
            className="relative flex flex-col items-center gap-1.5 text-sm"
            aria-current={name === progress.level ? 'step' : undefined}
          >
            <span
              className={`grid size-11 place-items-center rounded-full ${name === progress.level ? 'ring-1 ring-ink ring-offset-2' : ''}`}
              style={{ background: fill }}
            >
              <Icon size={18} />
            </span>
            <span className={name === progress.level ? 'font-bold' : 'text-muted'}>{name}</span>
          </div>
        ))}
      </div>
      <div className="mt-4">
        {percent === null ? (
          <>
            <div
              role="progressbar" aria-label="Progression de niveau indisponible"
              className="h-2 rounded-full border border-dashed border-[#b5aaa0] bg-surface"
            />
            <p className="mt-2 text-sm text-muted">Seuils de niveau non configurés.</p>
          </>
        ) : (
          <>
            <div
              role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
              aria-label="Progression de niveau" className="h-2 overflow-hidden rounded-full bg-surface"
            >
              <div className="h-full rounded-full bg-pink" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {percent}%{progress.next ? ` vers ${progress.next}` : ''}
              {progress.remaining !== null ? ` · ${num(progress.remaining)} pts restants` : ''}
            </p>
          </>
        )}
      </div>
    </section>
  )
}

export function Hero({ name }: { name: string }) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-[#f1d267] bg-[#fce384]">
      <div className="pointer-events-none absolute right-0 bottom-0 -z-10 hidden h-full w-[47%] sm:block">
        <Art />
      </div>
      <div className="relative p-6 sm:max-w-[64%] sm:p-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d6b957] bg-[#ffeb9e] px-3 py-1 text-sm font-bold">
          <Sparkles size={14} /> Mon journal de saison
        </div>
        <h2 className="font-display text-[clamp(1.85rem,4vw,3rem)] leading-[1.1] font-extrabold tracking-[-0.065em] wrap-anywhere">
          Bonjour, {name}&nbsp;!
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#49371a] sm:text-base">
          Un été à ton rythme, une activité à la fois.
        </p>
        <Link className={`${primary} mt-5`} to="/calendrier">
          <CalendarDays size={16} /> Voir mon calendrier <ArrowUpRight size={15} />
        </Link>
      </div>
    </section>
  )
}