import { useState } from "react"
import { TELEMETRY_HOTSPOTS, type TelemetryHotspot } from "./landing-data"

interface HeroCarStageProps {
  activeChapter: number
  onSelectChapter?: (chapterIdx: number) => void
  compact?: boolean
  frameless?: boolean
}

// GPU-composited camera focus transforms per active chapter (transform-only = 60fps on integrated GPU & mobile)
const STAGE_TRANSFORMS: Record<number, string> = {
  0: "scale(1) translate3d(0%, 0%, 0)",
  1: "scale(1.06) translate3d(-4%, 2%, 0)",
  2: "scale(1.05) translate3d(2%, -3%, 0)",
  3: "scale(1.02) translate3d(0%, 1%, 0)",
  4: "scale(0.96) translate3d(0%, 0%, 0)",
}

const CHAPTER_STATUS: Record<number, { code: string; label: string; accent: string }> = {
  0: { code: "SYS · ONLINE", label: "Телеметрия 159 400 км", accent: "text-sky-300" },
  1: { code: "AI · IVANYCH", label: "Регламент ТО · Осталось 600 км", accent: "text-[#FF6340]" },
  2: { code: "GARAGE · STOCK", label: "Шины 6.8 мм · Склад синхронизирован", accent: "text-sky-300" },
  3: { code: "DOC · PDF + QR", label: "Заказ-наряд и паспорт авто (+15%)", accent: "text-[#FF6340]" },
  4: { code: "PWA · OFFLINE", label: "iOS & Android · Мгновенный запуск", accent: "text-emerald-300" },
}

export function HeroCarStage({
  activeChapter,
  onSelectChapter,
  compact = false,
  frameless = false,
}: HeroCarStageProps) {
  const [selectedPinId, setSelectedPinId] = useState<string>("engine")

  const activePin: TelemetryHotspot =
    TELEMETRY_HOTSPOTS.find((p) => p.id === selectedPinId) || TELEMETRY_HOTSPOTS[0]

  const status = CHAPTER_STATUS[activeChapter] || CHAPTER_STATUS[0]
  const stageTransform = compact ? "none" : STAGE_TRANSFORMS[activeChapter] || STAGE_TRANSFORMS[0]

  return (
    <div className="relative w-full select-none">
      {/* Subtle static ambient studio aura (zero animated filter blur for integrated-GPU friendliness) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 -inset-y-6 rounded-full opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 68% 52% at 50% 58%, rgba(56,189,248,0.16) 0%, rgba(166,93,180,0.10) 45%, rgba(6,10,61,0) 76%)",
        }}
      />

      {/* Top status micro-telemetry bar */}
      <div className="relative z-10 mb-3 flex items-center justify-between gap-3 px-1 font-mono text-[11px] tracking-wider uppercase text-white/60">
        <span className="inline-flex items-center gap-2 min-w-0">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className={`font-semibold ${status.accent} shrink-0`}>{status.code}</span>
          <span className="hidden sm:inline text-white/40">/</span>
          <span className="truncate text-white/80">{status.label}</span>
        </span>
        <span className="hidden sm:inline text-white/45 shrink-0">OBD · OEM · WEBP</span>
      </div>

      {/* Main Car Telemetry Canvas (Pure crisp SVG + GPU transform, <15KB, 0 WebGL overhead) */}
      <div
        className={
          frameless
            ? "relative overflow-hidden rounded-2xl px-1 pt-2 pb-2 sm:px-3"
            : "relative overflow-hidden rounded-2xl border border-white/10 bg-[#080E42]/70 px-2 pt-4 pb-3 sm:px-5 sm:pt-6 sm:pb-5"
        }
      >
        {/* Perspective ground blueprint grid */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 420"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="gridFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          {/* Subtle floor horizon lines */}
          <line x1="0" y1="298" x2="800" y2="298" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="0" y1="322" x2="800" y2="322" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1" />
          <line x1="0" y1="352" x2="800" y2="352" stroke="#38BDF8" strokeOpacity="0.14" strokeWidth="1" />
          <line x1="0" y1="388" x2="800" y2="388" stroke="#38BDF8" strokeOpacity="0.08" strokeWidth="1" />
          {/* Perspective rays */}
          <line x1="400" y1="220" x2="60" y2="420" stroke="url(#gridFade)" strokeWidth="1" />
          <line x1="400" y1="220" x2="220" y2="420" stroke="url(#gridFade)" strokeWidth="1" />
          <line x1="400" y1="220" x2="400" y2="420" stroke="url(#gridFade)" strokeWidth="1" />
          <line x1="400" y1="220" x2="580" y2="420" stroke="url(#gridFade)" strokeWidth="1" />
          <line x1="400" y1="220" x2="740" y2="420" stroke="url(#gridFade)" strokeWidth="1" />
        </svg>

        {/* Sculpted Sport Fastback Container with smooth GPU transform */}
        <div
          className={`relative mx-auto w-full transition-transform duration-700 ease-out motion-reduce:transition-none ${
            frameless ? "aspect-[16/8.2] max-h-[290px] xl:max-h-[360px]" : "aspect-[16/9]"
          }`}
          style={{ transform: stageTransform }}
        >
          <svg
            viewBox="0 0 900 470"
            className="h-full w-full"
            role="img"
            aria-label="Телеметрия автомобиля AutoNotes"
          >
            <defs>
              {/* Metallic midnight body fill */}
              <linearGradient id="carBodyFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E3A73" />
                <stop offset="42%" stopColor="#0E1E4A" />
                <stop offset="80%" stopColor="#081236" />
                <stop offset="100%" stopColor="#050A24" />
              </linearGradient>
              {/* Crisp cyan/ice studio roof highlight */}
              <linearGradient id="roofRim" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF5A36" stopOpacity="0.85" />
                <stop offset="22%" stopColor="#89AEFF" stopOpacity="0.95" />
                <stop offset="68%" stopColor="#E0F2FE" stopOpacity="1" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.95" />
              </linearGradient>
              {/* Tinted cabin glass */}
              <linearGradient id="cabinGlass" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
                <stop offset="50%" stopColor="#0E2252" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#050B24" stopOpacity="0.95" />
              </linearGradient>
              {/* Floor reflection glow */}
              <linearGradient id="floorGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF5A36" stopOpacity="0.36" />
                <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.22" />
                <stop offset="85%" stopColor="#38BDF8" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
              {/* Headlight beam */}
              <linearGradient id="headlightCone" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.55" />
                <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
              {/* Taillight glow */}
              <linearGradient id="tailGlow" x1="100%" y1="50%" x2="0%" y2="50%">
                <stop offset="0%" stopColor="#FF5A36" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#FF5A36" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FF5A36" stopOpacity="0" />
              </linearGradient>
              {/* Alloy wheel gradient */}
              <radialGradient id="wheelMetal" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
                <stop offset="40%" stopColor="#1B3263" />
                <stop offset="82%" stopColor="#0B1536" />
                <stop offset="100%" stopColor="#04071A" />
              </radialGradient>
            </defs>

            {/* Headlight & taillight subtle cones */}
            <polygon points="798,250 900,206 900,326 792,272" fill="url(#headlightCone)" />
            <polygon points="108,238 0,206 0,310 112,268" fill="url(#tailGlow)" />

            {/* Under-chassis light reflection ellipse */}
            <ellipse cx="456" cy="346" rx="348" ry="18" fill="#020518" opacity="0.88" />
            <ellipse cx="456" cy="343" rx="312" ry="7" fill="url(#floorGlow)" />

            {/* Blueprint measurement dimension ticks (shown subtly, brighter in Chapter 3 PDF mode) */}
            <g
              stroke="#38BDF8"
              strokeWidth="1"
              className="transition-opacity duration-500"
              opacity={activeChapter === 3 ? 0.65 : 0.25}
            >
              <line x1="104" y1="386" x2="808" y2="386" strokeDasharray="4 6" />
              <line x1="104" y1="376" x2="104" y2="394" />
              <line x1="808" y1="376" x2="808" y2="394" />
              <line x1="238" y1="372" x2="238" y2="394" />
              <line x1="668" y1="372" x2="668" y2="394" />
              <text x="456" y="405" textAnchor="middle" fill="#89AEFF" fontSize="11" fontFamily="monospace">
                WHEELBASE 2 851 MM · FULL DIGITAL SERVICE HISTORY
              </text>
            </g>

            {/* Subtle radar arcs around engine / chassis depending on active chapter */}
            <g
              className="transition-opacity duration-500"
              opacity={activeChapter === 1 || activeChapter === 3 ? 0.55 : 0.18}
            >
              <circle cx="622" cy="232" r="78" fill="none" stroke="#FF5A36" strokeWidth="1" strokeDasharray="5 7" />
              <circle cx="622" cy="232" r="46" fill="none" stroke="#38BDF8" strokeWidth="1" strokeOpacity="0.6" />
            </g>

            {/* MAIN SCULPTED SPORT FASTBACK BODY */}
            <g>
              {/* Main lower & upper hull */}
              <path
                d="M112,258
                   C104,244 106,222 122,208
                   L164,196
                   C218,162 292,126 392,122
                   C482,118 552,140 618,186
                   L736,204
                   C784,212 812,232 814,258
                   C816,276 806,296 792,304
                   L744,308
                   C736,260 704,234 666,234
                   C628,234 596,262 590,310
                   L316,312
                   C310,262 278,234 240,234
                   C202,234 170,260 162,308
                   L122,300
                   C108,292 106,274 112,258 Z"
                fill="url(#carBodyFill)"
                stroke="url(#roofRim)"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />

              {/* Cabin Greenhouse (Fastback Window Silhouette) */}
              <path
                d="M214,196
                   C272,158 334,138 408,136
                   C474,135 530,154 584,194
                   L542,200
                   L242,202 Z"
                fill="url(#cabinGlass)"
                stroke="#7DD3FC"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              {/* B-pillar & C-pillar glass dividers */}
              <line x1="418" y1="138" x2="404" y2="200" stroke="#081236" strokeWidth="7" />
              <line x1="418" y1="138" x2="404" y2="200" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1" />
              <line x1="518" y1="158" x2="544" y2="198" stroke="#38BDF8" strokeOpacity="0.25" strokeWidth="1.2" />

              {/* Side Mirror */}
              <path
                d="M532,190 L558,184 C568,184 570,196 558,200 L534,200 Z"
                fill="#162D60"
                stroke="#7DD3FC"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />

              {/* Sculpted Side Character Crease & Rocker Accent */}
              <path
                d="M148,224 C280,218 475,212 752,226"
                fill="none"
                stroke="#89AEFF"
                strokeOpacity="0.52"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M324,288 L582,286"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.48"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Door seam lines */}
              <path
                d="M412,202 L404,288 M558,204 C562,238 564,264 560,286"
                fill="none"
                stroke="#6495ED"
                strokeOpacity="0.26"
                strokeWidth="1.2"
              />
              {/* Flush door handles */}
              <line x1="342" y1="224" x2="372" y2="223" stroke="#E0F2FE" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="484" y1="223" x2="514" y2="223" stroke="#E0F2FE" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />

              {/* Crisp Front LED DRL Headlight */}
              <path
                d="M736,226 L798,236 L784,248 L742,240 Z"
                fill="#E0F2FE"
              />
              <path
                d="M732,228 L802,238"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Crisp Coral-Orange Rear Taillight Bar */}
              <path
                d="M110,224 L154,226 L146,238 L108,236 Z"
                fill="#FF5A36"
              />
              <line x1="106" y1="230" x2="162" y2="230" stroke="#FF8266" strokeWidth="2.6" strokeLinecap="round" />

              {/* Front Air Intake & Diffuser Detail */}
              <path d="M754,282 L802,280 L794,296 L750,296 Z" fill="#04081D" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1" />

              {/* REAR WHEEL (240, 304) */}
              <g transform="translate(240, 304)">
                <circle r="54" fill="#05091F" stroke="#1E356B" strokeWidth="2.5" />
                <circle
                  r="41"
                  fill="url(#wheelMetal)"
                  stroke={activeChapter === 2 ? "#38BDF8" : "#7DD3FC"}
                  strokeWidth={activeChapter === 2 ? "2.6" : "1.8"}
                />
                {/* Brake caliper accent */}
                <path d="M12,-24 A26,26 0 0,1 26,-6" fill="none" stroke="#FF5A36" strokeWidth="5" strokeLinecap="round" />
                {/* 5-twin-spoke geometry */}
                <g stroke="#CBD5E1" strokeOpacity="0.72" strokeWidth="2" strokeLinecap="round">
                  <line x1="0" y1="-37" x2="0" y2="-11" />
                  <line x1="35" y1="-11" x2="10" y2="-3" />
                  <line x1="22" y1="30" x2="6" y2="9" />
                  <line x1="-22" y1="30" x2="-6" y2="9" />
                  <line x1="-35" y1="-11" x2="-10" y2="-3" />
                </g>
                <circle r="10" fill="#0B1538" stroke="#38BDF8" strokeWidth="2" />
                <circle r="3.5" fill="#E0F2FE" />
              </g>

              {/* FRONT WHEEL (666, 304) */}
              <g transform="translate(666, 304)">
                <circle r="54" fill="#05091F" stroke="#1E356B" strokeWidth="2.5" />
                <circle
                  r="41"
                  fill="url(#wheelMetal)"
                  stroke={activeChapter === 2 ? "#38BDF8" : "#7DD3FC"}
                  strokeWidth={activeChapter === 2 ? "2.6" : "1.8"}
                />
                {/* Brake caliper accent */}
                <path d="M-26,-6 A26,26 0 0,1 -12,-24" fill="none" stroke="#FF5A36" strokeWidth="5" strokeLinecap="round" />
                {/* 5-twin-spoke geometry */}
                <g stroke="#CBD5E1" strokeOpacity="0.72" strokeWidth="2" strokeLinecap="round">
                  <line x1="0" y1="-37" x2="0" y2="-11" />
                  <line x1="35" y1="-11" x2="10" y2="-3" />
                  <line x1="22" y1="30" x2="6" y2="9" />
                  <line x1="-22" y1="30" x2="-6" y2="9" />
                  <line x1="-35" y1="-11" x2="-10" y2="-3" />
                </g>
                <circle r="10" fill="#0B1538" stroke="#38BDF8" strokeWidth="2" />
                <circle r="3.5" fill="#E0F2FE" />
              </g>
            </g>
          </svg>

          {/* Interactive Telemetry Hotspot Pins (Lightweight DOM buttons, zero heavy shaders) */}
          {TELEMETRY_HOTSPOTS.map((pin) => {
            const isActive = pin.id === activePin.id || (activeChapter > 0 && pin.chapterIndex === activeChapter)
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => {
                  setSelectedPinId(pin.id)
                  onSelectChapter?.(pin.chapterIndex)
                }}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 p-2 focus:outline-none"
                aria-label={`${pin.label}: ${pin.metric}`}
              >
                <span
                  className={`relative flex h-4 w-4 items-center justify-center rounded-full border transition-transform duration-300 ${
                    pin.accent === "coral"
                      ? isActive
                        ? "scale-125 border-[#FF5A36] bg-[#FF5A36]/25"
                        : "border-[#FF5A36]/70 bg-[#FF5A36]/15 hover:scale-115"
                      : isActive
                        ? "scale-125 border-sky-400 bg-sky-400/25"
                        : "border-sky-400/70 bg-sky-400/15 hover:scale-115"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      pin.accent === "coral" ? "bg-[#FF5A36]" : "bg-sky-300"
                    }`}
                  />
                </span>
              </button>
            )
          })}
        </div>

        {/* Active Hotspot Live Readout Strip */}
        <div className="relative z-10 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1547]/80 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                activePin.accent === "coral" ? "bg-[#FF5A36]" : "bg-sky-400"
              }`}
            />
            <span className="font-semibold text-white shrink-0">{activePin.label}</span>
            <span className="hidden sm:inline text-white/35">·</span>
            <span className="truncate text-white/70">{activePin.detail}</span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0">
            {activePin.metric}
          </span>
        </div>
      </div>

      {/* Quick Telemetry Switcher Pills (Great on Mobile & Desktop) */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {TELEMETRY_HOTSPOTS.map((pin) => {
          const isSelected = pin.id === activePin.id
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => {
                setSelectedPinId(pin.id)
                onSelectChapter?.(pin.chapterIndex)
              }}
              className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                isSelected
                  ? "border-[#FF5A36]/70 bg-[#FF5A36]/15 text-white"
                  : "border-white/10 bg-white/5 text-white/65 hover:border-white/25 hover:text-white"
              }`}
            >
              {pin.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
