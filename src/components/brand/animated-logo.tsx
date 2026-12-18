import { useState } from "react"

import accent from "@/assets/logo/accent.png"
import d from "@/assets/logo/d.png"
import m from "@/assets/logo/m.png"
import ring from "@/assets/logo/ring.png"
import s from "@/assets/logo/s.png"
import streaks from "@/assets/logo/streaks.png"
import swoosh from "@/assets/logo/swoosh.png"
import truck from "@/assets/logo/truck.png"
import { cn } from "@/lib/utils"

// The logo cut into layers. Order = paint order; the class picks the animation (index.css).
const LAYERS = [
  { src: streaks, className: "logo-streaks" },
  { src: ring, className: "logo-ring" },
  { src: truck, className: "logo-truck" },
  { src: d, className: "logo-letter logo-d" },
  { src: m, className: "logo-letter logo-m" },
  { src: s, className: "logo-letter logo-s" },
  { src: accent, className: "logo-accent" },
  { src: swoosh, className: "logo-swoosh" },
]

interface AnimatedLogoProps {
  className?: string
}

/**
 * ODMS logo that builds itself: the ring spins in, the truck drives in,
 * the speed streaks trail behind it, then D-M-S and the swoosh.
 * Click it to play again.
 */
export function AnimatedLogo({ className }: AnimatedLogoProps) {
  // Changing the key remounts the layers, which restarts the CSS animations.
  const [playKey, setPlayKey] = useState(0)

  return (
    <div
      role="img"
      aria-label="ODMS"
      title="ODMS"
      onClick={() => setPlayKey((k) => k + 1)}
      className={cn("relative aspect-[739/187] w-full cursor-pointer select-none", className)}
    >
      {LAYERS.map((layer) => (
        <img
          key={`${layer.className}-${playKey}`}
          src={layer.src}
          alt=""
          draggable={false}
          className={cn("logo-piece", layer.className)}
        />
      ))}
    </div>
  )
}
