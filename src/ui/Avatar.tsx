import { AVATARS } from './avatarArt'

export function Avatar({ index, size = 40 }: { index: number; size?: number }) {
  const avatar = AVATARS[index] ?? AVATARS[0]
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 64 64" style={{ background: avatar.background }} aria-hidden="true">
      {avatar.art}
    </svg>
  )
}
