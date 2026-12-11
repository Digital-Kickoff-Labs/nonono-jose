import { useState } from 'react'
import { userColor } from '@digital-kickoff-labs/nonono-jose-js'
import { errorMessage } from '../errors'
import type { Review } from '../review/use-review'
import { avatarFrom } from './photo'

type Step = 'identity' | 'code'

/** Name, e-mail and optional photo, then the 6-digit code sent by e-mail. */
export function useLoginForm(review: Pick<Review, 'requestCode' | 'verifyCode'>, onDone: () => void) {
  const [step, setStep] = useState<Step>('identity')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function choosePhoto(source: Blob | Promise<Blob>) {
    try {
      const next = await avatarFrom(source)
      if (next === null) return
      setAvatar(next)
      setError(null)
    } catch (failure) {
      setError(errorMessage(failure))
    }
  }

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      if (step === 'identity') {
        await review.requestCode(name, email, avatar)
        setStep('code')
      } else {
        await review.verifyCode(email, code)
        onDone()
      }
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return {
    step,
    name,
    setName,
    email,
    setEmail,
    avatar,
    code,
    setCode,
    error,
    busy,
    /** Every field of the current step is filled. */
    complete: step === 'identity' ? !!name.trim() && !!email.trim() : !!code.trim(),
    /** Background of the initials while no photo is chosen. */
    tint: userColor(email.trim().toLowerCase() || name.trim() || 'invite'),
    choosePhoto,
    changeEmail: () => setStep('identity'),
    submit,
  }
}
