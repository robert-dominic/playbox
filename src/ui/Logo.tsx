/** An open toy box with a play button for a front panel. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 20L48 6l4 10-40 14z" fill="#ff5f57" />
      <rect x="8" y="24" width="48" height="34" rx="7" fill="#ffd23f" />
      <path d="M27 32.5v17l15-8.5z" fill="#15171f" stroke="#15171f" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

export const Logo = () => (
  <span className="logo">
    <LogoMark />
    <span>Playbox</span>
  </span>
)
