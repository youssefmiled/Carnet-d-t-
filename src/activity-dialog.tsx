// src/activity-dialog.tsx
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CircleCheck, Pencil, Trash2, X } from 'lucide-react'
import { colorLabels, colors, day, formatDate, num, type Activity, type ActivityInput, type Color } from './data'
import { inputClass, primary, secondary, iconButton } from './ui'

export type DialogState = { type: 'form'; date?: string; activity?: Activity } | { type: 'show' | 'delete'; activity: Activity }

export function ActivityDialog({ state, close, set, save, remove, complete }: {
  state: DialogState; close: () => void; set: (state: DialogState) => void;
  save: (data: ActivityInput, id?: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  complete: (id: string, index: number) => Promise<void>
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const activity = state.activity
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [title, setTitle] = useState(activity?.title || '')
  const [date, setDate] = useState(activity?.date || (state.type === 'form' && state.date) || day())
  const [time, setTime] = useState(activity?.time || '')
  const [color, setColor] = useState<Color>(activity?.color || 'sun')
  const [tiers, setTiers] = useState(
    Array.from({ length: 3 }, (_, i) => ({
      description: activity?.tiers[i]?.description || '',
      points: activity ? String(activity.tiers[i].points) : '',
    })),
  )
  const [tierIndex, setTierIndex] = useState<number | null>(null)

  useEffect(() => {
    const element = modal.current!
    const previous = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus()
    }
  }, [])

  const act = async (run: () => Promise<void>) => {
    if (pending) return
    setError('')
    setPending(true)
    try { await run(); close() }
    catch (e) { setError(e instanceof Error ? e.message : 'Action impossible. Réessayez.') }
    finally { setPending(false) }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const values = tiers.map(t => ({
      description: t.description.trim(),
      points: t.points.trim() === '' ? NaN : Number(t.points),
    }))
    if (!title.trim() || !date || values.some(t => !t.description || !Number.isSafeInteger(t.points))) {
      setError('Renseigne un titre, une date et exactement trois paliers avec un nombre entier de points.')
      return
    }
    void act(() => save(
      { title: title.trim(), date, time, color, tiers: [values[0], values[1], values[2]] },
      activity?.id,
    ))
  }

  const modalTitle =
    state.type === 'delete' ? 'Supprimer l’activité ?'
    : state.type === 'show' ? activity?.title
    : activity ? 'Modifier l’activité'
    : 'Nouvelle activité'

  const actions = (children: ReactNode) => (
    <div className="mt-5 flex flex-wrap justify-end gap-2">{children}</div>
  )

  return (
    <dialog
      ref={modal}
      onCancel={e => { e.preventDefault(); if (!pending) close() }}
      aria-labelledby="activity-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-155 overflow-auto rounded-3xl border border-stroke bg-white p-5 text-ink shadow-2xl backdrop:bg-black/45 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="activity-title" className="min-w-0 wrap-break-word font-display text-2xl font-extrabold tracking-tight">
          {modalTitle}
        </h2>
        <button type="button" className={iconButton} disabled={pending} onClick={close} aria-label="Fermer">
          <X size={18} />
        </button>
      </div>

      {state.type === 'form' && (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-bold">
            Titre
            <input
              autoFocus required maxLength={100} className={`${inputClass} mt-1`}
              value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex. Lecture au soleil"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Jour
              <input type="date" required className={`${inputClass} mt-1`} value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <label className="text-sm font-bold">
              Heure (facultatif)
              <input type="time" className={`${inputClass} mt-1`} value={time} onChange={e => setTime(e.target.value)} />
            </label>
          </div>
          <fieldset>
            <legend className="text-sm font-bold">Couleur</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {(Object.keys(colors) as Color[]).map(key => (
                <label
                  key={key}
                  className="relative grid size-11 cursor-pointer place-items-center rounded-full border border-stroke has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-checked:border-ink"
                  style={{ background: colors[key] }}
                >
                  <input
                    type="radio" className="peer sr-only" name="activity-color" value={key}
                    checked={color === key} onChange={() => setColor(key)}
                  />
                  <span className="sr-only">{colorLabels[key]}</span>
                  <CircleCheck size={17} className="invisible peer-checked:visible" aria-hidden="true" />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-bold">Les 3 paliers</legend>
            {tiers.map((tier, index) => (
              <div key={index} className="grid grid-cols-[minmax(0,1fr)_90px] gap-2">
                <label className="text-sm font-semibold">
                  Palier {index + 1}
                  <input
                    required maxLength={120} className={`${inputClass} mt-1`} placeholder="Description"
                    value={tier.description}
                    onChange={e => setTiers(old => old.map((t, i) => i === index ? { ...t, description: e.target.value } : t))}
                  />
                </label>
                <label className="text-sm font-semibold">
                  <span className="sr-only">Palier {index + 1} : </span>Points
                  <input
                    type="number" step="1" required className={`${inputClass} mt-1`}
                    value={tier.points}
                    onChange={e => setTiers(old => old.map((t, i) => i === index ? { ...t, points: e.target.value } : t))}
                  />
                </label>
              </div>
            ))}
          </fieldset>
          <div className="rounded-xl p-3 text-sm wrap-anywhere" style={{ background: colors[color] }}>
            <span className="font-bold">Aperçu · {title.trim() || 'Sans titre'}</span>
            <div className="mt-1">
              {date && formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}
              {time && ` · ${time}`}
            </div>
            <ol className="mt-1 list-inside list-decimal">
              {tiers.map((t, i) => (
                <li key={i}>{t.description.trim() || `Palier ${i + 1}`} · {t.points === '' ? '—' : t.points} pts</li>
              ))}
            </ol>
          </div>
          {error && <p role="alert" className="rounded-xl bg-[#ffedf3] p-3 text-sm text-[#87264c]">{error}</p>}
          {actions(
            <>
              <button
                type="button" className={secondary} disabled={pending}
                onClick={() => activity ? set({ type: 'show', activity }) : close()}
              >
                Annuler
              </button>
              <button className={primary} disabled={pending}>
                {pending ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </>,
          )}
        </form>
      )}

      {state.type === 'show' && (
        <div>
          <p className="mb-4 text-sm text-muted">
            {formatDate(state.activity.date, { weekday: 'long', day: 'numeric', month: 'long' })}
            {state.activity.time && ` · ${state.activity.time}`}
          </p>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-bold">
              {state.activity.completedTier === null ? 'Choisis le palier atteint' : 'Palier enregistré'}
            </legend>
            {state.activity.tiers.map((t, i) => (
              <label
                key={i}
                className={`flex min-h-11 items-center gap-3 rounded-xl border border-stroke p-3 text-sm ${
                  state.activity.completedTier === i || tierIndex === i ? 'bg-mint' : 'bg-paper'
                }`}
              >
                {state.activity.completedTier === null && (
                  <input type="radio" name="completed-tier" checked={tierIndex === i} onChange={() => setTierIndex(i)} />
                )}
                {state.activity.completedTier === i && <CircleCheck size={17} aria-label="Atteint" />}
                <span className="min-w-0 flex-1 wrap-break-word">{i + 1}. {t.description}</span>
                <strong>{num(t.points)} pts</strong>
              </label>
            ))}
          </fieldset>
          {error && <p role="alert" className="mt-3 text-sm text-[#87264c]">{error}</p>}
          {actions(
            <>
              <button
                className={secondary} disabled={pending}
                onClick={() => set({ type: 'delete', activity: state.activity })}
              >
                <Trash2 size={16} /> Supprimer
              </button>
              <button
                className={secondary} disabled={pending}
                onClick={() => set({ type: 'form', activity: state.activity })}
              >
                <Pencil size={16} /> Modifier
              </button>
              {state.activity.completedTier === null && (
                <button
                  className={primary} disabled={pending || tierIndex === null}
                  onClick={() => tierIndex !== null && void act(() => complete(state.activity.id, tierIndex))}
                >
                  {pending ? 'Enregistrement…' : 'Valider ce palier'}
                </button>
              )}
            </>,
          )}
        </div>
      )}

      {state.type === 'delete' && (
        <div>
          <p className="wrap-break-word text-sm text-muted">
            Cette action supprimera « {state.activity.title} » du calendrier et de la liste des activités.
          </p>
          {error && <p role="alert" className="mt-3 text-sm text-[#87264c]">{error}</p>}
          {actions(
            <>
              <button
                className={secondary} disabled={pending}
                onClick={() => set({ type: 'show', activity: state.activity })}
              >
                Annuler
              </button>
              <button
                className={`${primary} bg-[#87264c]!`} disabled={pending}
                onClick={() => void act(() => remove(state.activity.id))}
              >
                {pending ? 'Suppression…' : 'Confirmer la suppression'}
              </button>
            </>,
          )}
        </div>
      )}
    </dialog>
  )
}