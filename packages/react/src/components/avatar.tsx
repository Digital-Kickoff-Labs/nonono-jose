import { initials, userColor, type User } from '@digital-kickoff-labs/nonono-jose-js'
import { Camera } from 'lucide-react'

/** The photo, or the initials on `color`. Fills its parent. */
export function Portrait({ src, name, color }: { src: string | null; name: string; color: string }) {
  if (src) return <img src={src} alt="" draggable={false} className="nj:block nj:h-full nj:w-full nj:object-cover" />
  return (
    <span className="nj:grid nj:h-full nj:w-full nj:place-items-center nj:text-[11px] nj:font-bold nj:text-white" style={{ background: color }}>
      {initials(name)}
    </span>
  )
}

export function Avatar({ user, size }: { user: User; size: number }) {
  const color = userColor(user.id)
  return (
    <span
      title={`${user.name}${user.role === 'admin' ? ' · admin' : ''}`}
      className="nj:inline-block nj:shrink-0 nj:overflow-hidden nj:rounded-full nj:border-2 nj:border-white"
      style={{ width: size, height: size, background: color }}
    >
      <Portrait src={user.avatar} name={user.name} color={color} />
    </span>
  )
}

const STACK_LIMIT = 5

/** Overlapping avatars of the people on the page. `editableId`'s avatar opens a photo picker. */
export function AvatarStack({ users, editableId, onPhoto }: { users: User[]; editableId?: string; onPhoto?: (file: File) => void }) {
  const unique = [...new Map(users.map((user) => [user.id, user])).values()]
  return (
    <span className="nj:mr-1 nj:flex nj:pl-1">
      {unique.slice(0, STACK_LIMIT).map((user, index) => (
        <span key={user.id} className={index ? 'nj:-ml-2 nj:relative' : 'nj:relative'}>
          {user.id === editableId && onPhoto ? (
            <label className="nj:group nj:relative nj:block nj:cursor-pointer" title={user.avatar ? 'Changer la photo' : 'Ajouter une photo'}>
              <Avatar user={user} size={30} />
              <span className="nj:absolute nj:-right-0.5 nj:-bottom-0.5 nj:grid nj:h-4 nj:w-4 nj:place-items-center nj:rounded-full nj:bg-white nj:text-zinc-950 nj:shadow-sm">
                <Camera size={10} strokeWidth={2.5} />
              </span>
              <input
                type="file"
                accept="image/*"
                className="nj:sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) onPhoto(file)
                }}
              />
            </label>
          ) : (
            <Avatar user={user} size={30} />
          )}
        </span>
      ))}
    </span>
  )
}
