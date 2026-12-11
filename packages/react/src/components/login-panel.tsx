import { useLoginForm, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import { initials } from '@digital-kickoff-labs/nonono-jose-js'
import { Camera } from 'lucide-react'
import { errorText, field, surface } from '../theme'
import { SmallButton } from './buttons'

export function LoginPanel({ review, onDone }: { review: Review; onDone: () => void }) {
  const form = useLoginForm(review, onDone)
  const identity = form.step === 'identity'

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.submit()
      }}
      className={`${surface} nj:relative nj:grid nj:w-[320px] nj:animate-nj-rise nj:gap-3 nj:p-5`}
    >
      <div className="nj:pointer-events-none nj:absolute nj:-top-16 nj:right-0 nj:h-32 nj:w-32 nj:rounded-full nj:bg-fuchsia-300/40 nj:blur-2xl" />
      <label className={`nj:relative nj:grid nj:justify-items-center nj:gap-2 ${identity ? 'nj:group nj:cursor-pointer' : ''}`}>
        <span className="nj:rounded-full nj:bg-gradient-to-br nj:from-blue-500 nj:via-violet-500 nj:to-fuchsia-500 nj:p-[3px] nj:shadow-lg nj:shadow-violet-500/30 nj:transition nj:duration-300 nj:group-hover:scale-105">
          <span className="nj:relative nj:grid nj:h-[84px] nj:w-[84px] nj:place-items-center nj:overflow-hidden nj:rounded-full nj:bg-zinc-100">
            {form.avatar ? (
              <img src={form.avatar} alt="" className="nj:h-full nj:w-full nj:object-cover" />
            ) : (
              <span className="nj:grid nj:h-full nj:w-full nj:place-items-center nj:font-display nj:text-3xl nj:text-white" style={{ background: form.tint }}>
                {initials(form.name)}
              </span>
            )}
            {identity && (
              <span className="nj:absolute nj:inset-0 nj:grid nj:place-items-center nj:bg-zinc-950/45 nj:text-white nj:opacity-0 nj:transition nj:duration-200 nj:group-hover:opacity-100">
                <Camera size={20} />
              </span>
            )}
          </span>
        </span>
        <span className="nj:text-xs nj:font-medium nj:text-zinc-500">{identity ? (form.avatar ? 'Changer la photo' : 'Photo optionnelle') : form.name.trim()}</span>
        {identity && (
          <input
            type="file"
            accept="image/*"
            className="nj:sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void form.choosePhoto(file)
            }}
          />
        )}
      </label>
      <strong className="nj:font-display nj:text-2xl nj:font-medium nj:tracking-tight nj:text-zinc-950">{identity ? 'Qui commente ?' : 'Le code est parti'}</strong>
      {!identity && <span className="nj:-mt-2 nj:text-xs nj:text-zinc-500">{form.email}</span>}
      {identity ? (
        <>
          <input required placeholder="Nom" autoComplete="name" value={form.name} onChange={(event) => form.setName(event.target.value)} className={field} />
          <input
            required
            type="email"
            placeholder="E-mail"
            autoComplete="email"
            value={form.email}
            onChange={(event) => form.setEmail(event.target.value)}
            className={field}
          />
        </>
      ) : (
        <input
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          value={form.code}
          onChange={(event) => form.setCode(event.target.value)}
          className={`${field} nj:text-center nj:text-lg nj:font-semibold nj:tracking-[0.45em] nj:placeholder:tracking-normal`}
        />
      )}
      {form.error && <span className={errorText}>{form.error}</span>}
      <div className="nj:flex nj:justify-end nj:gap-1.5">
        {!identity && <SmallButton onClick={form.changeEmail}>Changer d’e-mail</SmallButton>}
        <SmallButton type="submit" disabled={form.busy} primary>
          {identity ? 'Recevoir un code' : 'Valider'}
        </SmallButton>
      </div>
    </form>
  )
}
