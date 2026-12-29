import { useId } from 'react'

export type Hair = 'short' | 'curly' | 'long' | 'bun' | 'swept' | 'bob' | 'buzz' | 'waves'

// Stand-in look for a member without a photo yet (Team.css shows it in black and white until hovered)
export interface Look {
  hair: Hair
  skin: [string, string] // lit side, shaded side
  jacket: [string, string]
  hairTone: string
  flip?: boolean
}

// Hair behind the head, then hair in front of it
const HAIR: Record<Hair, { back?: string; front: string }> = {
  short: {
    front: 'M143 112C136 62 160 34 204 34c42 0 62 30 54 78-4-18-8-28-16-38-26 8-60 6-82-4-8 12-13 22-17 42Z',
  },
  curly: {
    front:
      'M142 122c-16-8-18-26-8-36-8-16 2-32 18-34 4-18 24-26 38-18 12-12 34-10 42 4 18-2 30 14 26 30 14 10 12 32-2 40l-4 14c-2-18-6-28-14-36-10 6-20 2-26-4-10 8-24 8-32 0-8 8-18 8-24 6-8 10-12 20-14 34Z',
  },
  long: {
    back: 'M200 30c-52 0-72 38-70 92 2 60-10 110-22 152 30 22 154 22 184 0-12-42-22-92-22-152 2-54-18-92-70-92Z',
    front: 'M142 134c-2-50 14-88 62-92 38 2 58 34 54 92-8-28-22-50-46-68-16 26-44 40-70 68Z',
  },
  bun: {
    back: 'M200 2a29 27 0 1 0 .1 0Z',
    front: 'M143 116c-6-52 18-82 57-82s63 30 57 82c-6-26-24-46-57-48-33 2-51 22-57 48Z',
  },
  swept: {
    front: 'M142 118c-10-40 2-66 24-74 24-20 78-18 90 16 8 20 6 40 1 58-3-16-7-26-13-34-34 4-62-4-78-18-12 14-20 28-24 52Z',
  },
  bob: {
    back: 'M200 30c-50 0-72 34-72 86 0 34-4 58-10 76 24 14 140 14 164 0-6-18-10-42-10-76 0-52-22-86-72-86Z',
    front: 'M143 122c-4-54 18-84 57-84s61 30 57 84c-4-16-8-26-14-34-30 4-62 2-86-2-8 8-12 20-14 36Z',
  },
  buzz: {
    front: 'M145 104c-4-42 18-66 55-66s59 24 55 66c-6-18-14-28-22-32-20-6-46-6-66 0-8 4-16 14-22 32Z',
  },
  waves: {
    back: 'M198 26c-54 0-78 36-70 84 4 28-20 44-14 74 6 26-12 40 2 62 40 18 128 18 168 0 14-22-4-36 2-62 6-30-18-46-14-74 6-48-20-84-74-84Z',
    front: 'M142 130c-8-54 18-92 60-90 40 0 62 38 56 90-4-26-16-42-34-52-24 14-60 14-82 52Z',
  },
}

export default function TeamPortrait({ look }: { look: Look }) {
  const id = useId()
  const url = (name: string) => `url(#${id}${name})`
  const hair = HAIR[look.hair]

  return (
    <svg
      className="team__portrait"
      viewBox="0 0 400 460"
      aria-hidden="true"
      style={look.flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id={`${id}skin`} x1="0" x2="1" y1="0.2" y2="0.6">
          <stop offset="0.25" stopColor={look.skin[0]} />
          <stop offset="1" stopColor={look.skin[1]} />
        </linearGradient>
        <linearGradient id={`${id}jacket`} x1="0" x2="1" y1="0" y2="0.7">
          <stop offset="0" stopColor={look.jacket[0]} />
          <stop offset="1" stopColor={look.jacket[1]} />
        </linearGradient>
        <linearGradient id={`${id}hair`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={look.hairTone} />
          <stop offset="0.7" stopColor="#0c0c0c" />
        </linearGradient>
        <linearGradient id={`${id}neck`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.5" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
        </linearGradient>
      </defs>

      {hair.back && <path d={hair.back} fill={url('hair')} />}

      {/* neck and shirt */}
      <path d="M170 150v62l-30 24 60 70 60-70-30-24v-62Z" fill={url('skin')} />
      <path d="M170 164h60v44c-20 16-44 14-60-6Z" fill={url('neck')} />
      <path d="M166 204l-34 26 50 230h40l46-230-34-26-34 62Z" fill="#f7f7f7" />
      <path d="M200 266l-6 194h12Z" fill="#c9c9c9" />

      {/* jacket, lapels, folded arms */}
      <path
        d="M152 208C104 228 62 232 44 270 24 318 16 390 18 460h364c2-70-6-142-26-190-18-38-60-42-108-62-4 62-22 118-48 164-26-46-44-102-48-164Z"
        fill={url('jacket')}
      />
      <path d="M152 208l-22 12-8 52 26 8-14 14 66 78c-26-46-44-102-48-164ZM248 208l22 12 8 52-26 8 14 14-66 78c26-46 44-102 48-164Z" fill="#fff" fillOpacity="0.09" />
      <path d="M70 460c0-50 4-90 14-122M330 460c0-50-4-90-14-122" fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="5" />
      <path d="M40 392c60-26 170-8 268 6 36 6 54 28 58 62H26c0-30 2-52 14-68Z" fill={url('jacket')} />
      <path d="M40 392c60-26 170-8 268 6 36 6 54 28 58 62" fill="none" stroke="#fff" strokeOpacity="0.13" strokeWidth="3" />
      <path d="M92 436c70-28 150-22 212-2" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="5" />
      <path d="M286 398c14-20 34-34 50-34 10 2 6 12-4 18 14-6 24-2 18 8 10 0 12 10 2 16 4 8-4 16-16 18-18 4-38-6-50-26Z" fill={url('skin')} />
      <path d="M276 392l14-6 14 40-14 4Z" fill="#f4f4f4" />

      {/* head */}
      <ellipse cx="146" cy="118" rx="9" ry="16" fill={look.skin[0]} />
      <ellipse cx="254" cy="118" rx="9" ry="16" fill={look.skin[1]} />
      <path d="M146 100c0-40 20-60 54-60s54 20 54 60c0 44-12 86-54 86s-54-42-54-86Z" fill={url('skin')} />
      <path d={hair.front} fill={url('hair')} />
    </svg>
  )
}
