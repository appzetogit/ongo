/**
 * Ongo illustration set. Same drawing rules as the logo: white shapes with
 * rounded joins on Ongo red, yellow for motion and highlights, everything
 * leaning slightly forward. No outlines, no gradients inside the drawings.
 */
const W = "#FFFFFF"
const Y = "#FCBD04"
const R = "#C70203"

function Speed({ x = 0, y = 0 }) {
  return (
    <g className="il-speed" fill={Y} transform={`translate(${x} ${y})`}>
      <rect x="10" y="0" width="34" height="7" rx="3.5" />
      <rect x="0" y="13" width="44" height="7" rx="3.5" />
      <rect x="16" y="26" width="28" height="7" rx="3.5" />
    </g>
  )
}

/** Food: a bowl, steam rising, chopsticks. */
export function FoodArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true">
      <Speed x="6" y="96" />
      <g className="il-steam" fill="none" stroke={Y} strokeWidth="7" strokeLinecap="round">
        <path d="M112 66 C102 54 122 46 112 32" />
        <path d="M136 66 C126 54 146 46 136 32" />
        <path d="M160 66 C150 54 170 46 160 32" />
      </g>
      <g className="il-sticks" stroke={W} strokeWidth="7" strokeLinecap="round">
        <path d="M178 22 L150 84" />
        <path d="M196 28 L160 86" />
      </g>
      <path d="M70 88 H222 A76 64 0 0 1 70 88 Z" fill={W} />
      <rect x="70" y="80" width="152" height="12" rx="6" fill={W} />
      <path d="M118 150 H174 L168 160 H124 Z" fill={W} />
      <path d="M96 106 Q146 126 196 106" fill="none" stroke={R} strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

/** Groceries & essentials: a full basket. */
export function MartArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true">
      <Speed x="6" y="104" />
      {/* produce peeking out */}
      <g className="il-goods">
        <rect x="150" y="30" width="22" height="58" rx="6" fill={Y} transform="rotate(12 161 59)" />
        <rect x="155" y="22" width="12" height="12" rx="3" fill={W} transform="rotate(12 161 28)" />
        <circle cx="112" cy="74" r="20" fill={W} />
        <path d="M112 54 Q118 40 132 38 Q126 52 112 54 Z" fill={Y} />
        <ellipse cx="140" cy="80" rx="22" ry="14" fill={Y} />
      </g>
      <path d="M86 92 Q136 20 186 92" fill="none" stroke={W} strokeWidth="8" strokeLinecap="round" />
      <rect x="66" y="88" width="140" height="16" rx="8" fill={W} />
      <path d="M76 110 H196 L184 160 H88 Z" fill={W} />
      <g stroke={R} strokeWidth="6" strokeLinecap="round">
        <path d="M112 122 V148 M136 122 V148 M160 122 V148" />
      </g>
    </svg>
  )
}

/** Partners: a shopfront with an awning, open for orders. */
export function StoreArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true">
      <Speed x="4" y="120" />
      <rect x="64" y="70" width="152" height="94" rx="6" fill={W} />
      <g>
        <path d="M56 46 H224 L216 76 H64 Z" fill={W} />
        <path d="M84 46 L80 76 H108 L112 46 Z M140 46 L136 76 H164 L168 46 Z M196 46 L192 76 H216 L224 46 Z" fill={Y} />
        <path d="M64 76 Q78 90 92 76 Q106 90 120 76 Q134 90 148 76 Q162 90 176 76 Q190 90 204 76 Q210 84 216 76" fill="none" stroke={W} strokeWidth="6" strokeLinejoin="round" />
      </g>
      <rect x="84" y="102" width="44" height="62" rx="4" fill={R} />
      <circle cx="120" cy="134" r="3.5" fill={Y} />
      <rect x="144" y="102" width="56" height="34" rx="4" fill={R} />
      <path d="M152 122 L164 112 L174 120 L192 108" fill="none" stroke={Y} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M58 166 H222" stroke={Y} strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

/** Step: set your address (pin on a road). */
export function StepPinArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 96 96" aria-hidden="true">
      <path d="M8 80 Q48 66 88 76" fill="none" stroke={Y} strokeWidth="7" strokeLinecap="round" />
      <path d="M48 70 C34 52 26 42 26 30 A22 22 0 0 1 70 30 C70 42 62 52 48 70 Z" fill={R} />
      <circle cx="48" cy="30" r="8" fill={W} />
    </svg>
  )
}

/** Step: pick and pay (a card and a coin). */
export function StepPayArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 96 96" aria-hidden="true">
      <rect x="10" y="24" width="60" height="42" rx="8" fill={R} transform="rotate(-8 40 45)" />
      <rect x="12" y="34" width="56" height="8" fill="#8F0405" transform="rotate(-8 40 38)" />
      <circle cx="66" cy="62" r="18" fill={Y} />
      <path d="M60 62 H72 M66 56 V68" stroke="#3A0A0A" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** Step: track it home (route ending at a door). */
export function StepTrackArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 96 96" aria-hidden="true">
      <path d="M12 76 C30 76 26 44 48 44 S68 22 70 22" fill="none" stroke={Y} strokeWidth="7" strokeLinecap="round" strokeDasharray="1 13" />
      <circle cx="12" cy="76" r="8" fill={R} />
      <path d="M58 40 L74 26 L90 40 V68 H58 Z" fill={R} />
      <rect x="69" y="50" width="10" height="18" rx="2" fill={W} />
    </svg>
  )
}
