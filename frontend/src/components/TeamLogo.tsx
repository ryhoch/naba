"use client"

interface Props {
  logoUrl?: string | null
  name: string
  size?: number
}

export default function TeamLogo({ logoUrl, name, size = 24 }: Props) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-full bg-[#1B4FA8] flex items-center justify-center flex-shrink-0 font-heading font-black text-white"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}
