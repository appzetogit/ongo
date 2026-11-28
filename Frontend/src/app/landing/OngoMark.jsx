/**
 * Ongo brand marks, redrawn as SVG from the app-icon logo.
 *
 * The logo is an order leaving the O: yellow speed lines run into the gap in a
 * white O that holds a basket, a rider on a scooter rides out of it, a yellow
 * pin marks the drop, and a yellow arc is the road. Each of those is its own
 * group here so the landing page can assemble and move them; at rest every
 * part sits exactly in the logo's own pose.
 */

export const BRAND = {
  red: "#C70203",
  redLight: "#DA0203",
  redDeep: "#A70302",
  yellow: "#FCBD04",
  white: "#FFFFFF",
}

/** The full illustrated mark (no wordmark). viewBox 420 x 300. */
export function OngoMark({ className = "", title = "Ongo: an order riding out of the O to your door" }) {
  return (
    <svg className={`om ${className}`} viewBox="0 0 420 300" role="img" aria-label={title}>
      {/* Speed lines feeding the gap in the O */}
      <g className="om-speed" fill={BRAND.yellow}>
        <rect className="om-speed-1" x="34" y="141" width="92" height="11" rx="5.5" />
        <rect className="om-speed-2" x="10" y="160" width="116" height="11" rx="5.5" />
        <rect className="om-speed-3" x="48" y="179" width="78" height="11" rx="5.5" />
      </g>

      {/* The O, open on the left where the speed lines enter */}
      <g className="om-ring">
        <path
          d="M107.6 139.4 A72 72 0 1 1 107.6 190.6"
          fill="none"
          stroke={BRAND.white}
          strokeWidth="28"
        />
      </g>

      {/* Basket inside the O */}
      <g className="om-basket" fill="none" stroke={BRAND.white} strokeLinecap="round" strokeLinejoin="round">
        <path d="M156 158 Q180 112 204 158" strokeWidth="7" />
        <path d="M138 160 H222" strokeWidth="9" />
        <path d="M145 168 L155 204 H205 L215 168" strokeWidth="7" />
        <path d="M168 174 V196 M180 174 V196 M192 174 V196" strokeWidth="6" />
      </g>

      {/* Rider and scooter, riding out of the O */}
      <g className="om-rider">
        <g className="om-rider-body">
          {/* delivery box */}
          <rect x="258" y="150" width="58" height="52" rx="7" fill={BRAND.white} />
          <rect x="258" y="170" width="58" height="7" fill={BRAND.red} />
          {/* deck */}
          <path d="M258 238 Q258 214 284 214 H326 L344 238 Z" fill={BRAND.white} />
          {/* steering column and handlebar */}
          <path d="M352 240 L374 174" stroke={BRAND.white} strokeWidth="9" strokeLinecap="round" />
          <path d="M364 170 H388" stroke={BRAND.white} strokeWidth="8" strokeLinecap="round" />
          <path d="M360 244 Q382 222 404 244" fill="none" stroke={BRAND.white} strokeWidth="6" strokeLinecap="round" />
          {/* rider: a red outline under each limb separates it from the box, as in the logo */}
          <g stroke={BRAND.red} strokeLinecap="round" fill="none">
            <path d="M340 134 L326 194" strokeWidth="30" />
            <path d="M342 146 L372 172" strokeWidth="19" />
            <path d="M326 196 L354 204" strokeWidth="25" />
            <path d="M354 204 L350 230" strokeWidth="21" />
          </g>
          <g stroke={BRAND.white} strokeLinecap="round" fill="none">
            <path d="M340 134 L326 194" strokeWidth="22" />
            <path d="M354 204 L350 230" strokeWidth="13" />
            <path d="M326 196 L354 204" strokeWidth="17" />
            <path d="M342 146 L372 172" strokeWidth="11" />
          </g>
          <circle cx="348" cy="112" r="21" fill={BRAND.white} stroke={BRAND.red} strokeWidth="5" />
          <path d="M352 104 H368 A5 5 0 0 1 368 114 H352 Z" fill={BRAND.red} />
        </g>
        <g className="om-wheel om-wheel-back">
          <circle cx="280" cy="252" r="18" fill="none" stroke={BRAND.white} strokeWidth="7" />
          <circle cx="280" cy="252" r="5" fill={BRAND.yellow} />
          <path d="M280 247 V238" stroke={BRAND.yellow} strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="om-wheel om-wheel-front">
          <circle cx="382" cy="252" r="18" fill="none" stroke={BRAND.white} strokeWidth="7" />
          <circle cx="382" cy="252" r="5" fill={BRAND.yellow} />
          <path d="M382 247 V238" stroke={BRAND.yellow} strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      {/* Road arc under the scooter */}
      <path className="om-arc" d="M196 288 Q312 248 414 268 Q314 262 196 288 Z" fill={BRAND.yellow} />

      {/* Drop pin */}
      <g className="om-pin">
        <path
          d="M286 84 C270 64 260 52 260 38 A26 26 0 0 1 312 38 C312 52 302 64 286 84 Z"
          fill={BRAND.yellow}
        />
        <circle cx="286" cy="38" r="9" fill={BRAND.red} />
      </g>
    </svg>
  )
}

/** App icon: red rounded square, the O with its speed lines and basket. */
export function OngoIcon({ className = "", size, title = "Ongo" }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title}>
      <defs>
        <radialGradient id="ongo-icon-bg" cx="50%" cy="28%" r="80%">
          <stop offset="0" stopColor={BRAND.redLight} />
          <stop offset="1" stopColor={BRAND.redDeep} />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#ongo-icon-bg)" />
      <g fill={BRAND.yellow}>
        <rect x="6" y="26.5" width="17" height="3.4" rx="1.7" />
        <rect x="3" y="31.3" width="20" height="3.4" rx="1.7" />
        <rect x="8" y="36.1" width="15" height="3.4" rx="1.7" />
      </g>
      <path d="M21.4 25.9 A15 15 0 1 1 21.4 40.1" fill="none" stroke="#fff" strokeWidth="6.5" />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30.5 32 Q35.5 23.5 40.5 32" strokeWidth="1.9" />
        <path d="M28.5 32.4 H42.5" strokeWidth="2.4" />
        <path d="M29.8 34.2 L31.6 40.6 H39.4 L41.2 34.2" strokeWidth="1.9" />
      </g>
    </svg>
  )
}

/** Header lockup: icon + slanted wordmark. */
export function OngoLockup({ className = "", onDark = false }) {
  return (
    <span className={`ol-lockup ${onDark ? "is-dark" : ""} ${className}`}>
      <OngoIcon className="ol-lockup-icon" title="" />
      <span className="ol-wordmark" aria-hidden="true">ONGO</span>
      <span className="ol-sr">Ongo</span>
    </span>
  )
}

/** Small rider used on the scroll road and in the footer. viewBox 120 x 80. */
export function MiniRider({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 120 80" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="28" cy="64" r="10" strokeWidth="5" />
        <circle cx="92" cy="64" r="10" strokeWidth="5" />
      </g>
      <g fill="currentColor">
        <rect x="16" y="20" width="30" height="26" rx="4" />
        <path d="M14 58 Q14 46 28 46 H56 L66 58 Z" />
        <circle cx="68" cy="12" r="10" />
      </g>
      <g stroke="currentColor" strokeLinecap="round" fill="none">
        <path d="M64 24 L54 46" strokeWidth="11" />
        <path d="M64 30 L84 42" strokeWidth="6" />
        <path d="M54 48 L70 52 L68 62" strokeWidth="7" />
        <path d="M78 62 L90 28 M84 26 H98" strokeWidth="5" />
      </g>
    </svg>
  )
}
