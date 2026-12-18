import { PackageCheck, Route, Truck } from "lucide-react"

import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion"

// One delivery route drawn across the panel. The truck dot travels along it.
const ROUTE =
  "M 40 360 C 140 360, 150 250, 250 250 S 380 330, 450 230 S 520 90, 620 110"

const STOPS = [
  { x: 40, y: 360, label: "Depot" },
  { x: 250, y: 250, label: "Pharmacy" },
  { x: 450, y: 230, label: "Clinic" },
  { x: 620, y: 110, label: "Hospital" },
]

const FEATURES = [
  { icon: Truck, text: "Delivery assistants and their routes, day by day" },
  { icon: PackageCheck, text: "Invoices, returns and cash collection in one place" },
  { icon: Route, text: "Every depot, hub and region under the right people" },
]

/** Left side of the login page: brand panel with an animated delivery route. */
export function LoginHero() {
  const reduceMotion = usePrefersReducedMotion()

  return (
    <div className="relative hidden overflow-hidden bg-sidebar text-white lg:flex lg:flex-col">
      {/* Speed streaks crossing the panel, the same idea as the logo. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {[12, 24, 38, 50, 62].map((top, i) => (
          <span
            key={top}
            className="hero-streak absolute h-[3px] rounded-full bg-gradient-to-r from-transparent via-brand-red/70 to-transparent"
            style={{
              top: `${top}%`,
              width: `${22 + (i % 3) * 8}%`,
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${3 + (i % 2) * 1.4}s`,
            }}
          />
        ))}
        {/* Faint grid, like a map. */}
        <svg className="absolute inset-0 size-full opacity-[0.07]">
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-between p-12 xl:p-16">
        <div className="fade-up flex items-center gap-3 text-sm font-semibold tracking-wide text-sidebar-foreground">
          <span className="inline-block size-2 rounded-full bg-brand-red" />
          ODMS Panel
        </div>

        <div className="hero-float mx-auto w-full max-w-[640px]">
          <svg viewBox="0 0 660 420" className="w-full" role="img" aria-label="A delivery route from the depot to its customers">
            <path d={ROUTE} fill="none" stroke="white" strokeOpacity="0.12" strokeWidth="18" strokeLinecap="round" />
            <path
              d={ROUTE}
              fill="none"
              stroke="white"
              strokeOpacity="0.55"
              strokeWidth="2.5"
              strokeDasharray="10 12"
              strokeLinecap="round"
            >
              {!reduceMotion && (
                <animate attributeName="stroke-dashoffset" from="0" to="-44" dur="1.2s" repeatCount="indefinite" />
              )}
            </path>

            {STOPS.map((stop, i) => (
              <g key={stop.label}>
                <circle cx={stop.x} cy={stop.y} r="22" fill="#e80c4b" fillOpacity="0.14">
                  {!reduceMotion && (
                    <animate attributeName="r" values="14;26;14" dur="2.4s" begin={`${i * 0.6}s`} repeatCount="indefinite" />
                  )}
                </circle>
                <circle cx={stop.x} cy={stop.y} r="9" fill={i === 0 ? "#e80c4b" : "#ffffff"} />
                <text x={stop.x} y={stop.y + 36} textAnchor="middle" fill="#c3cfdf" fontSize="13" fontWeight="600">
                  {stop.label}
                </text>
              </g>
            ))}

            {/* The truck: a red dot with a glow, driving the route. */}
            <g>
              <circle r="16" fill="#e80c4b" fillOpacity="0.25" />
              <circle r="8" fill="#e80c4b" stroke="#ffffff" strokeWidth="3" />
              {reduceMotion ? (
                <animateMotion dur="1s" path={ROUTE} keyPoints="0.55;0.55" keyTimes="0;1" calcMode="linear" fill="freeze" />
              ) : (
                <animateMotion dur="7s" path={ROUTE} repeatCount="indefinite" rotate="auto" />
              )}
            </g>
          </svg>
        </div>

        <div className="max-w-lg space-y-6">
          <h2 className="fade-up text-4xl leading-tight font-bold xl:text-[42px]" style={{ animationDelay: "0.15s" }}>
            Every delivery,
            <br />
            every invoice, <span className="whitespace-nowrap text-brand-red">one panel.</span>
          </h2>
          <ul className="space-y-3">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <li
                key={text}
                className="fade-up flex items-center gap-3 text-[15px] text-sidebar-foreground"
                style={{ animationDelay: `${0.3 + i * 0.1}s` }}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                  <Icon className="size-4 text-white" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
