"use client"

interface Props {
  headshotUrl?: string | null
  name: string
  size?: number
}

export default function PlayerAvatar({ headshotUrl, name, size = 24 }: Props) {
  if (headshotUrl) {
    return (
      <img
        src={headshotUrl}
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
      className="rounded-full bg-[#1e2230] flex items-center justify-center flex-shrink-0 font-heading font-black text-white"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}
