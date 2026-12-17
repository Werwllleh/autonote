import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import Lenis from "lenis"
import {
  ArrowDown,
  ArrowRight,
  Boxes,
  Camera,
  Check,
  ChevronRight,
  Disc,
  ExternalLink,
  FileText,
  Gauge,
  Plus,
  QrCode,
  ShieldCheck,
  Smartphone,
  WifiOff,
  Wrench,
  X,
} from "lucide-react"
import { useAuthStore } from "@/lib/auth-store"
import { BrandLogo } from "@/components/brand-logo"
import { MadarHeader } from "@/components/landing/madar-header"
import { HeroCar3D } from "@/components/landing/hero-car-3d"
import { IvanychTerminal } from "@/components/landing/ivanych-terminal"
import { FlickerText } from "@/components/landing/flicker-text"
import {
  BATTLE_COMPARISON,
  BRAND_CARDS,
  CASE_PROJECTS,
  FAQ_LIST,
  KEY_FIGURES,
} from "@/components/landing/landing-data"

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1))
  return t * t * (3 - 2 * t)
}

export function LandingTestPage() {
  const isAuthed = useAuthStore((s) => !!s.accessToken)
  // 0 = Hero/Statement, 1..4 = Chapters 01..04
  const [activeChapter, setActiveChapter] = useState<number>(0)
  // Which card is active in Chapter 01's 2-card stacked wipe (0 or 1)
  const [ch1SubCard, setCh1SubCard] = useState<number>(0)
  // Reveal flags for kinetic Madar FlickerText titles & statement
  const [revealed, setRevealed] = useState({
    statement: false,
    ch1: false,
    ch2: false,
    ch3: false,
    ch4: false,
    brands: false,
  })
  const [isLightHeader, setIsLightHeader] = useState<boolean>(false)
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  const heroScrollRef = useRef<HTMLElement>(null)
  const brandsHeadingRef = useRef<HTMLDivElement>(null)

  // Direct DOM refs for 60fps Lenis-synced Madar clip-path curtains & chapter titles (zero React re-renders!)
  const ch1TitleRef = useRef<HTMLDivElement>(null)
  const ch2TitleRef = useRef<HTMLDivElement>(null)
  const ch3TitleRef = useRef<HTMLDivElement>(null)
  const ch4TitleRef = useRef<HTMLDivElement>(null)
  const card1ARef = useRef<HTMLElement>(null)
  const card1AInnerRef = useRef<HTMLDivElement>(null)
  const card1BRef = useRef<HTMLElement>(null)
  const ch1RailRef = useRef<HTMLDivElement>(null)
  const card2Ref = useRef<HTMLElement>(null)
  const card3Ref = useRef<HTMLElement>(null)
  const card4Ref = useRef<HTMLElement>(null)

  const parallaxSectionRefs = useRef<Array<HTMLElement | null>>([])
  const parallaxImgRefs = useRef<Array<HTMLImageElement | null>>([])
  const lightSectionRefs = useRef<Array<HTMLElement | null>>([])
  const lastChapterRef = useRef<number>(0)
  const lastCh1SubRef = useRef<number>(0)
  const revealedRef = useRef({
    statement: false,
    ch1: false,
    ch2: false,
    ch3: false,
    ch4: false,
    brands: false,
  })

  useEffect(() => {
    document.documentElement.classList.remove("dark")
  }, [])

  // Unified Lenis rAF loop:
  // 1) Syncs active chapter badge (01..04) & kinetic text reveals
  // 2) Drives Madar's exact clip-path: inset(100% 0 0 0) -> inset(0 0 0 0) + scale(1.05 -> 1) curtains at 60fps
  // 3) Drives HD full-bleed background parallax on Key Figures, Cases, Footer
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let lenis: Lenis | null = null
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.25,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.35,
      })
    }

    const applyCurtain = (el: HTMLElement | null, p: number) => {
      if (!el) return
      const insetTop = ((1 - p) * 100).toFixed(2)
      const scale = (1 + (1 - p) * 0.045).toFixed(4)
      el.style.clipPath = `inset(${insetTop}% 0% 0% 0%)`
      el.style.transform = `scale(${scale})`
      el.style.pointerEvents = p > 0.2 ? "auto" : "none"
    }

    const resetCurtain = (el: HTMLElement | null) => {
      if (!el) return
      el.style.clipPath = "none"
      el.style.transform = "none"
      el.style.pointerEvents = "auto"
    }

    const applyTitleFadeOut = (el: HTMLElement | null, outProgress: number) => {
      if (!el) return
      const vis = 1 - clamp01(outProgress)
      el.style.opacity = vis.toFixed(3)
      el.style.transform = `translate3d(0, ${(-outProgress * 28).toFixed(1)}px, 0)`
    }

    const resetTitle = (el: HTMLElement | null) => {
      if (!el) return
      el.style.opacity = "1"
      el.style.transform = "none"
    }

    let rafId = 0
    const updateScrollEffects = () => {
      const vh = Math.max(1, window.innerHeight)
      const isDesktop = window.innerWidth >= 1024
      const heroEl = heroScrollRef.current

      if (heroEl) {
        const rect = heroEl.getBoundingClientRect()
        const maxScroll = Math.max(1, heroEl.offsetHeight - vh)
        // Normalized 0..1 progress matching HeroCar3D DESKTOP_KEYFRAMES 1:1
        const t = clamp01(-rect.top / maxScroll)

        // Active bottom-left badge 01..04 synced to 1200svh (maxScroll = 1100svh) chapter boundaries
        const nextChapter =
          t < 0.175 ? 0 : t < 0.45 ? 1 : t < 0.65 ? 2 : t < 0.85 ? 3 : 4
        if (nextChapter !== lastChapterRef.current) {
          lastChapterRef.current = nextChapter
          setActiveChapter(nextChapter)
        }

        // Trigger kinetic FlickerText reveals once as each stage arrives
        let changed = false
        const r = revealedRef.current
        if (!r.statement && t > 0.065) {
          r.statement = true
          changed = true
        }
        if (!r.ch1 && t > 0.17) {
          r.ch1 = true
          changed = true
        }
        if (!r.ch2 && t > 0.45) {
          r.ch2 = true
          changed = true
        }
        if (!r.ch3 && t > 0.65) {
          r.ch3 = true
          changed = true
        }
        if (!r.ch4 && t > 0.85) {
          r.ch4 = true
          changed = true
        }
        if (brandsHeadingRef.current && !r.brands) {
          const bTop = brandsHeadingRef.current.getBoundingClientRect().top
          if (bTop < vh * 0.88) {
            r.brands = true
            changed = true
          }
        }
        if (changed) {
          setRevealed({ ...r })
        }

        // Desktop Madar bottom-to-top glass curtain wipes locked strictly INSIDE each chapter's sticky window!
        // Total height = 1200svh, maxScroll = 1100svh:
        //   Ch1 sticky: t = 0.182..0.382 | Ch2 sticky: t = 0.473..0.582
        //   Ch3 sticky: t = 0.673..0.782 | Ch4 sticky: t = 0.873..1.000
        if (isDesktop && !prefersReduced) {
          // Chapter 01: Title fades (0.225..0.252) -> Card 1A wipes in (0.235..0.28) -> Card 1B wipes OVER 1A (0.312..0.352)
          const p1A = smoothstep(0.235, 0.28, t)
          const p1B = smoothstep(0.312, 0.352, t)
          applyTitleFadeOut(ch1TitleRef.current, smoothstep(0.225, 0.255, t))
          applyCurtain(card1ARef.current, p1A)
          applyCurtain(card1BRef.current, p1B)

          if (card1AInnerRef.current) {
            card1AInnerRef.current.style.opacity = (1 - p1B * 0.88).toFixed(3)
            card1AInnerRef.current.style.transform = `translate3d(0, ${(-p1B * 2.5).toFixed(2)}svh, 0)`
          }
          if (ch1RailRef.current) {
            const railVis = p1A * (1 - smoothstep(0.375, 0.405, t))
            ch1RailRef.current.style.opacity = railVis.toFixed(3)
          }

          const nextSub = p1B > 0.45 ? 1 : 0
          if (nextSub !== lastCh1SubRef.current) {
            lastCh1SubRef.current = nextSub
            setCh1SubCard(nextSub)
          }

          // Chapter 02: Title fades (0.505..0.532) -> Card 2 wipes in (0.515..0.555) & dwells pinned until 0.582
          const p2 = smoothstep(0.515, 0.555, t)
          applyTitleFadeOut(ch2TitleRef.current, smoothstep(0.505, 0.532, t))
          applyCurtain(card2Ref.current, p2)

          // Chapter 03: Title fades (0.705..0.732) -> Card 3 wipes in (0.715..0.755) & dwells pinned until 0.782
          const p3 = smoothstep(0.715, 0.755, t)
          applyTitleFadeOut(ch3TitleRef.current, smoothstep(0.705, 0.732, t))
          applyCurtain(card3Ref.current, p3)

          // Chapter 04: Title fades (0.910..0.935) -> Card 4 wipes in (0.920..0.962) & dwells pinned until 1.000
          const p4 = smoothstep(0.92, 0.962, t)
          applyTitleFadeOut(ch4TitleRef.current, smoothstep(0.91, 0.935, t))
          applyCurtain(card4Ref.current, p4)
        } else {
          resetTitle(ch1TitleRef.current)
          resetTitle(ch2TitleRef.current)
          resetTitle(ch3TitleRef.current)
          resetTitle(ch4TitleRef.current)
          resetCurtain(card1ARef.current)
          resetCurtain(card1BRef.current)
          resetCurtain(card2Ref.current)
          resetCurtain(card3Ref.current)
          resetCurtain(card4Ref.current)
          if (card1AInnerRef.current) {
            card1AInnerRef.current.style.opacity = "1"
            card1AInnerRef.current.style.transform = "none"
          }
        }
      }

      // Smooth scroll parallax motion on full-bleed HD section backgrounds (Key Figures, Cases, Footer)
      if (!prefersReduced) {
        const range = isDesktop ? 96 : 42
        for (let i = 0; i < 3; i++) {
          const sec = parallaxSectionRefs.current[i]
          const img = parallaxImgRefs.current[i]
          if (!sec || !img) continue
          const rect = sec.getBoundingClientRect()
          if (rect.bottom < -120 || rect.top > vh + 120) continue
          const centerDelta = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh + rect.height)
          const shiftY = -centerDelta * range * 2
          img.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(1.16)`
        }
      }
    }

    const raf = (time: number) => {
      lenis?.raf(time)
      updateScrollEffects()
      rafId = window.requestAnimationFrame(raf)
    }
    rafId = window.requestAnimationFrame(raf)

    // Smooth anchor links via Lenis
    const onAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        'a[href^="#"]'
      ) as HTMLAnchorElement | null
      if (!target) return
      const hash = target.getAttribute("href")
      if (!hash || hash === "#") return
      const dest = document.querySelector(hash)
      if (!dest) return
      e.preventDefault()
      if (lenis) {
        lenis.scrollTo(dest as HTMLElement, { offset: 0 })
      } else {
        dest.scrollIntoView({ behavior: "auto" })
      }
    }
    document.addEventListener("click", onAnchorClick)

    return () => {
      document.removeEventListener("click", onAnchorClick)
      window.cancelAnimationFrame(rafId)
      lenis?.destroy()
    }
  }, [])

  // Header light/dark theme switching over pure white sections
  useEffect(() => {
    const lightSections = lightSectionRefs.current.filter(
      (el): el is HTMLElement => el !== null
    )
    if (lightSections.length === 0) return

    const visibleLight = new Set<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleLight.add(entry.target)
          else visibleLight.delete(entry.target)
        }
        setIsLightHeader(visibleLight.size > 0)
      },
      { rootMargin: "-10px 0px -88% 0px", threshold: 0 }
    )

    lightSections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const activeCase = CASE_PROJECTS[activeCaseIdx] || CASE_PROJECTS[0]
  const ctaTarget = isAuthed ? "/dashboard" : "/register"

  return (
    <div
      id="top"
      className="font-landing min-h-screen bg-[#040736] text-white antialiased selection:bg-[#FF5A36] selection:text-white overflow-x-clip"
    >
      {/* ================================================================= */}
      {/* 00 / MODULAR TOP-LEFT HEADER (SMOOTH OPEN + CLICK-OUTSIDE CLOSE)  */}
      {/* ================================================================= */}
      <MadarHeader isAuthed={isAuthed} isLightSurface={isLightHeader} />

      {/* ================================================================= */}
      {/* 01 / CONTINUOUS 1100svh 3D NEON LINE-ART JOURNEY (6 ZONES)        */}
      {/* ================================================================= */}
      <section ref={heroScrollRef} className="relative bg-[#040736] text-white">
        {/* Sticky 100vw × 100svh Three.js WebGL Line-Art Viewport */}
        <div className="sticky top-0 z-0 h-[100svh] w-full overflow-hidden">
          <HeroCar3D scrollContainerRef={heroScrollRef} activeChapter={activeChapter} />
        </div>

        {/* Scrollable Content Layer synced 1:1 with the 1000svh camera timeline (100svh = 0.10 t) */}
        <div className="relative z-10 -mt-[100svh] pointer-events-none">
          {/* --------------------------------------------------------------- */}
          {/* ZONE 0 (t = 0.00..0.10): HERO BMW M5 LINE-ART SILHOUETTE        */}
          {/* --------------------------------------------------------------- */}
          <div className="min-h-[100svh] lg:h-[100svh] w-full flex flex-col justify-between px-5 pt-20 pb-6 sm:px-8 sm:pt-20 sm:pb-8 lg:px-10">
            {/* Top-Right Monumental Swiss Display H1 */}
            <div className="flex flex-col items-start lg:items-end lg:text-right pt-2 sm:pt-3">
              <h1 className="font-light tracking-[-0.04em] leading-[0.92] text-[46px] sm:text-[72px] md:text-[90px] lg:text-[108px] xl:text-[134px]">
                <span className="block text-[#FF5A36]">Цифровой</span>
                <span className="block text-white">Гараж</span>
                <span className="block text-white">Автомобиля</span>
              </h1>
            </div>

            {/* Bottom-Left Sharp Translucent Frosted Glass Card (glowing neon tracks shine through!) */}
            <div className="pointer-events-auto w-full max-w-[460px] xl:max-w-[520px] rounded-none border border-white/10 bg-[#0B174D]/34 p-6 sm:p-8 backdrop-blur-2xl flex flex-col justify-between min-h-[210px] sm:min-h-[268px]">
              <p className="text-[16px] sm:text-[20px] xl:text-[22px] font-light leading-[1.38] tracking-[-0.01em] text-white/95">
                Умный онлайн-учёт расходов, электронная сервисная книжка и контроль ТО с личным
                AI-механиком Иванычем. Фиксируйте заправки за 2 секунды, находите OEM-запчасти и
                сохраняйте чеки навсегда.
              </p>

              <div className="mt-8 flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                  Иваныч онлайн · 100+ марок
                </span>
                <a
                  href="#statement"
                  aria-label="Листать далее"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-white/20 bg-white/8 text-white hover:bg-white/16 transition-colors"
                >
                  <ArrowDown className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* ZONE 1 (t = 0.10..0.20): STATEMENT OVER S-CURVE NEON HIGHWAY    */}
          {/* --------------------------------------------------------------- */}
          <div
            id="statement"
            className="flex min-h-[85svh] lg:h-[100svh] w-full items-center px-5 py-20 sm:px-8 lg:px-10"
          >
            <div className="w-full lg:ml-auto lg:w-[50vw] lg:pr-10">
              <div className="text-xs sm:text-sm font-normal tracking-wide text-white/80">
                Единая платформа владения автомобилем
              </div>
              <div className="mt-4 h-px w-full bg-white/20" />
              <p className="mt-8 text-2xl sm:text-4xl lg:text-[38px] xl:text-[46px] font-light leading-[1.2] tracking-[-0.025em] text-white">
                <FlickerText
                  mode="words"
                  active={revealed.statement}
                  text="AutoNotes объединяет бортовой журнал, регламент ТО 100+ марок, оцифровку чеков в WebP, гаражный склад запчастей и AI-механика Иваныча. Переведите обслуживание авто в цифру за 30 секунд — без таблиц, блокнотов и переплат в сервисах."
                />
              </p>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* ZONE 2: CHAPTER 01 / 04 (height 320svh -> sticky t = 0.182..0.382) */}
          <div id="capabilities" className="relative w-full lg:h-[320svh]">
            {/* Desktop Sticky Right-Half 2-Card Deck (Card 1A -> Card 1B clip-path wipe!) */}
            <div className="lg:sticky lg:top-0 lg:h-[100svh] w-full pointer-events-none">
              {/* Chapter 01 Intro Title on Left (fades cleanly before waves slide left during Cards 1A/1B!) */}
              <div
                ref={ch1TitleRef}
                className="px-5 pt-16 pb-8 sm:px-8 lg:px-10 lg:py-0 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[46vw] lg:items-center will-change-transform"
              >
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF5A36] mb-3 lg:hidden">
                    01 / 04 · AI-МЕХАНИК
                  </div>
                  <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[40px] sm:text-[62px] lg:text-[68px] xl:text-[96px] text-white">
                    <FlickerText
                      mode="chars"
                      active={revealed.ch1}
                      text={"AI-механик\nИваныч"}
                    />
                  </h2>
                </div>
              </div>

              {/* Vertical 2-segment coral progress rail beside the right-half glass panel (frame_012!) */}
              <div
                ref={ch1RailRef}
                aria-hidden="true"
                style={{ opacity: 0 }}
                className="hidden lg:flex pointer-events-none absolute top-6 left-[calc(50vw-20px)] z-40 h-28 flex-col gap-2 transition-opacity duration-300"
              >
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className={`w-[2px] flex-1 transition-colors duration-300 ${
                      ch1SubCard === idx ? "bg-[#FF5A36]" : "bg-white/20"
                    }`}
                  />
                ))}
              </div>

              {/* Right-Half Pinned Glass Deck (Card 1A + Card 1B stacked via clip-path on Desktop, stacked vertically on Mobile) */}
              <div className="relative lg:absolute lg:top-0 lg:right-0 lg:w-[50vw] lg:h-[100svh] space-y-6 lg:space-y-0 px-0">
                {/* CARD 1A: AI-МЕХАНИК ИВАНЫЧ В РЕАЛЬНОМ ВРЕМЕНИ */}
                <article
                  ref={card1ARef}
                  className="pointer-events-auto lg:absolute lg:inset-0 overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/12 bg-[#0A164E]/56 backdrop-blur-2xl will-change-transform"
                >
                  <div
                    ref={card1AInnerRef}
                    className="h-full w-full px-5 py-8 sm:px-8 sm:py-10 lg:px-10 xl:px-14 lg:py-7 xl:py-10 flex flex-col justify-between gap-4 will-change-transform"
                  >
                    <div>
                      <h3 className="text-2xl sm:text-3xl lg:text-[32px] xl:text-[44px] font-light tracking-[-0.03em] leading-[1.08] text-white">
                        AI-механик Иваныч в реальном времени
                      </h3>
                    </div>

                    <div className="w-full max-w-[660px] mx-auto">
                      <IvanychTerminal />
                    </div>

                    <div>
                      <div className="h-px w-full bg-white/18 mb-4" />
                      <p className="text-sm sm:text-base xl:text-[17px] font-light leading-[1.45] text-white/85 max-w-2xl">
                        Иваныч помнит одометр вашего автомобиля, следит за межсервисными интервалами
                        и подбирает точные OEM-артикулы со ссылками на Autodoc.ru. Запись расхода
                        занимает 2 секунды — достаточно написать одну фразу в чате.
                      </p>
                      <div className="mt-4 xl:mt-6 flex justify-end">
                        <Link
                          to={ctaTarget}
                          className="inline-flex h-11 xl:h-12 min-w-[190px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#040736] hover:bg-[#E1E1ED] transition-colors"
                        >
                          <span>Попробовать</span>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>

                {/* CARD 1B: КОНТРОЛЬ РЕГЛАМЕНТА ТО И OEM (wipes smoothly UP over Card 1A via clip-path!) */}
                <article
                  ref={card1BRef}
                  className="pointer-events-auto lg:absolute lg:inset-0 lg:z-20 overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/14 bg-[#0B1752]/68 backdrop-blur-2xl will-change-transform"
                >
                  <div className="h-full w-full px-5 py-8 sm:px-8 sm:py-10 lg:px-10 xl:px-14 lg:py-7 xl:py-10 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="text-2xl sm:text-3xl lg:text-[32px] xl:text-[44px] font-light tracking-[-0.03em] leading-[1.08] text-white">
                        Контроль регламента ТО и OEM-подбор
                      </h3>
                    </div>

                    <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto space-y-3.5">
                      <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#FF5A36]/15 text-[#FF5A36]">
                          <Gauge className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-base font-medium text-white">
                            Умные интервалы по пробегу и времени
                          </div>
                          <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                            Система автоматически отслеживает ресурс масла, фильтров, свечей, ГРМ и
                            тормозной жидкости — предупреждая за 1 000 км до планового визита.
                          </p>
                        </div>
                      </div>

                      <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-sky-400/15 text-sky-300">
                          <Wrench className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-base font-medium text-white">
                            Проверенные аналоги и допуски производителей
                          </div>
                          <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                            Заводские карты ТО для 100+ марок: BMW LL-04, VW 504/507, MB 229.52,
                            Toyota, Kia/Hyundai, Geely и Chery — с прямыми артикулами MAHLE, MANN и
                            Brembo.
                          </p>
                        </div>
                      </div>

                      <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-emerald-400/15 text-emerald-300">
                          <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-base font-medium text-white">
                            Защита от навязанных услуг на СТО
                          </div>
                          <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                            Видите всю историю замен за 3 секунды на экране телефона — сервис больше
                            не продаст лишнюю промывку или преждевременную замену узла.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4">
                      <div className="h-px w-full bg-white/18 mb-5" />
                      <p className="text-sm sm:text-base xl:text-[17px] font-light leading-[1.48] text-white/85 max-w-2xl">
                        Полная прозрачность обслуживания каждого автомобиля в семье: от точного
                        литража масла до экономии до 40% на расходниках.
                      </p>
                      <div className="mt-6 flex justify-end">
                        <Link
                          to={ctaTarget}
                          className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#040736] hover:bg-[#E1E1ED] transition-colors"
                        >
                          <span>Проверить регламент</span>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* ZONE 3: CHAPTER 02 / 04 (height 220svh -> sticky t = 0.473..0.582) */}
          <div id="chapter-garage" className="relative w-full lg:h-[220svh]">
            <div className="lg:sticky lg:top-0 lg:h-[100svh] w-full pointer-events-none">
              {/* Chapter 02 Intro Title on Left (exact frame_014!) */}
              <div
                ref={ch2TitleRef}
                className="px-5 pt-16 pb-8 sm:px-8 lg:px-10 lg:py-0 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[46vw] lg:items-center will-change-transform"
              >
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-300 mb-3 lg:hidden">
                    02 / 04 · СКЛАД И ЧЕКИ
                  </div>
                  <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[40px] sm:text-[62px] lg:text-[64px] xl:text-[90px] text-white">
                    <FlickerText
                      mode="chars"
                      active={revealed.ch2}
                      text={"Цифровой\nГараж и Чеки"}
                    />
                  </h2>
                </div>
              </div>

              {/* Right-Half Frosted Glass Card 2 (wipes up via clip-path over the 3D tracks!) */}
              <article
                ref={card2Ref}
                className="pointer-events-auto lg:absolute lg:top-0 lg:right-0 lg:w-[50vw] lg:h-[100svh] overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/12 bg-[#0A164E]/60 backdrop-blur-2xl will-change-transform"
              >
                <div className="h-full w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between">
                  <div className="pt-1">
                    <h3 className="text-3xl sm:text-4xl xl:text-[48px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      Чеки с камеры, склад запчастей и шины
                    </h3>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto space-y-3.5">
                    <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#FF5A36]/15 text-[#FF5A36]">
                        <Camera className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-medium text-white">
                          Оцифровка чеков в WebP 1600px
                        </div>
                        <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                          Снимите чек на АЗС или заказ-наряд в автосервисе — алгоритм сжимает снимок
                          без потери чёткости печатей и привязывает к расходу навсегда.
                        </p>
                      </div>
                    </div>

                    <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-sky-400/15 text-sky-300">
                        <Boxes className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-medium text-white">
                          Гаражный склад без повторных покупок
                        </div>
                        <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                          Учёт купленных фильтров, колодок и масел на полке. Иваныч напомнит об
                          остатках и выгрузит выборочный список запчастей без цен в 1 клик.
                        </p>
                      </div>
                    </div>

                    <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-5 flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-emerald-400/15 text-emerald-300">
                        <Disc className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-medium text-white">
                          Сезонный учёт шин и протектора (мм)
                        </div>
                        <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                          Пробег летнего и зимнего комплектов, глубина протектора и место хранения
                          колёс всегда под контролем.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <div className="h-px w-full bg-white/18 mb-5" />
                    <p className="text-sm sm:text-base xl:text-[17px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Больше никаких выцветших чеков и случайно купленных дублей: вся техническая
                      жизнь автомобиля синхронизирована в едином цифровом гараже.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#040736] hover:bg-[#E1E1ED] transition-colors"
                      >
                        <span>Открыть склад</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* ZONE 4: CHAPTER 03 / 04 (height 220svh -> sticky t = 0.673..0.782) */}
          <div id="chapter-pdf" className="relative w-full lg:h-[220svh]">
            <div className="lg:sticky lg:top-0 lg:h-[100svh] w-full pointer-events-none">
              {/* Chapter 03 Intro Title on Left (exact frame_017!) */}
              <div
                ref={ch3TitleRef}
                className="px-5 pt-16 pb-8 sm:px-8 lg:px-10 lg:py-0 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[46vw] lg:items-center will-change-transform"
              >
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF5A36] mb-3 lg:hidden">
                    03 / 04 · ДОКУМЕНТЫ PDF
                  </div>
                  <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[40px] sm:text-[62px] lg:text-[64px] xl:text-[90px] text-white">
                    <FlickerText
                      mode="chars"
                      active={revealed.ch3}
                      text={"Заказ-наряды\nи PDF-паспорт"}
                    />
                  </h2>
                </div>
              </div>

              {/* Right-Half Frosted Glass Card 3 */}
              <article
                ref={card3Ref}
                className="pointer-events-auto lg:absolute lg:top-0 lg:right-0 lg:w-[50vw] lg:h-[100svh] overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/12 bg-[#0A164E]/60 backdrop-blur-2xl will-change-transform"
              >
                <div className="h-full w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between">
                  <div className="pt-1">
                    <h3 className="text-3xl sm:text-4xl xl:text-[48px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      Заказ-наряды PDF и сервисный паспорт
                    </h3>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto bg-white text-[#040736] p-6 sm:p-8 shadow-[0_28px_70px_rgba(2,5,24,0.55)]">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4 gap-3">
                      <div className="flex items-center gap-2.5">
                        <BrandLogo className="h-7 w-7" />
                        <span className="text-sm font-extrabold tracking-wider uppercase">
                          AutoNotes
                        </span>
                      </div>
                      <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
                        Заказ-наряд · PDF
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Автомобиль</span>
                        <span className="font-semibold">BMW M5 / 320d G20</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">VIN</span>
                        <span className="font-mono font-semibold">WBA5V51090FH12345</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Пробег</span>
                        <span className="font-mono font-semibold">112 450 км</span>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="truncate pr-3">Фильтр масляный MAHLE Original</span>
                        <span className="font-mono text-slate-500 shrink-0">OX 813/1D · 1 шт.</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="truncate pr-3">Колодки тормозные передние Brembo</span>
                        <span className="font-mono text-slate-500 shrink-0">P 06 106 · 1 шт.</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="truncate pr-3">Масло моторное BMW TwinPower 5W-30</span>
                        <span className="font-mono text-slate-500 shrink-0">83212465849 · 5 л</span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2.5 text-xs text-slate-500">
                        <QrCode className="h-6 w-6 text-[#040736]" />
                        <span>Фирменный QR-код · Выгрузка PDF / Excel / CSV / Текст</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700">
                        <FileText className="h-3.5 w-3.5" />
                        Без цен
                      </span>
                    </div>
                  </div>

                  <div className="pt-4">
                    <div className="h-px w-full bg-white/18 mb-5" />
                    <p className="text-sm sm:text-base xl:text-[17px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Генерируйте заказ-наряды по одному визиту или сводно по всему ТО, отправляйте
                      список запчастей без цен и повышайте ликвидность авто на 10–15% при продаже.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#040736] hover:bg-[#E1E1ED] transition-colors"
                      >
                        <span>Создать PDF</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* ZONE 5: CHAPTER 04 / 04 (height 240svh -> sticky t = 0.873..1.000) */}
          <div id="chapter-pwa" className="relative w-full lg:h-[240svh]">
            <div className="lg:sticky lg:top-0 lg:h-[100svh] w-full pointer-events-none">
              {/* Chapter 04 Intro Title on Left (exact frame_019!) */}
              <div
                ref={ch4TitleRef}
                className="px-5 pt-16 pb-8 sm:px-8 lg:px-10 lg:py-0 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[46vw] lg:items-center will-change-transform"
              >
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-300 mb-3 lg:hidden">
                    04 / 04 · МОБИЛЬНОЕ PWA
                  </div>
                  <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[40px] sm:text-[62px] lg:text-[62px] xl:text-[86px] text-white">
                    <FlickerText
                      mode="chars"
                      active={revealed.ch4}
                      text={"Мобильное\nPWA-приложение"}
                    />
                  </h2>
                </div>
              </div>

              {/* Right-Half Frosted Glass Card 4 */}
              <article
                ref={card4Ref}
                className="pointer-events-auto lg:absolute lg:top-0 lg:right-0 lg:w-[50vw] lg:h-[100svh] overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/12 bg-[#0A164E]/60 backdrop-blur-2xl will-change-transform"
              >
                <div className="h-full w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between">
                  <div className="pt-1">
                    <h3 className="text-3xl sm:text-4xl xl:text-[48px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      PWA-приложение за один клик
                    </h3>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-6">
                      <Smartphone className="h-6 w-6 text-[#FF5A36]" />
                      <div className="mt-4 text-lg font-normal text-white">
                        Без App Store и Google Play
                      </div>
                      <p className="mt-2 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                        Добавьте ярлык AutoNotes на экран iPhone или Android прямо из Safari или
                        Chrome за 3 секунды.
                      </p>
                    </div>
                    <div className="border border-white/14 bg-[#060E3C]/65 backdrop-blur-md p-6">
                      <WifiOff className="h-6 w-6 text-sky-300" />
                      <div className="mt-4 text-lg font-normal text-white">
                        Мгновенный запуск и офлайн
                      </div>
                      <p className="mt-2 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                        Вносите заправки, проверяйте одометр и открывайте склад запчастей даже на
                        трассе без стабильной связи.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4">
                    <div className="h-px w-full bg-white/18 mb-5" />
                    <p className="text-sm sm:text-base xl:text-[17px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Базовый функционал — учёт расходов, одометр, AI-механик Иваныч, гаражный склад
                      и заказ-наряды PDF — предоставляется бесплатно.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-[#FF5A36] px-5 text-xs sm:text-sm font-medium text-white hover:bg-[#FB441A] transition-colors"
                      >
                        <span>Открыть гараж</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 02 / EDGE-TO-EDGE CONTINUOUS MARQUEE (NEVER PAUSES ON HOVER!)     */}
      {/* ================================================================= */}
      <section
        id="brands"
        ref={(el) => {
          lightSectionRefs.current[0] = el
        }}
        className="scroll-mt-24 bg-white text-[#172E64] py-20 sm:py-28 xl:py-36 overflow-hidden"
      >
        <div ref={brandsHeadingRef} className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-8">
            <div className="lg:col-span-5">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF5A36]">
                База регламентов и допусков
              </div>
              <p className="mt-3 text-base xl:text-lg font-light text-[#172E64]/70 max-w-md leading-relaxed">
                Заводские карты ТО, объёмы жидкостей, OEM-артикулы и проверенные аналоги для 100+
                мировых марок.
              </p>
            </div>
            <div className="lg:col-span-7">
              <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[42px] sm:text-[64px] lg:text-[72px] xl:text-[96px] text-[#172E64]">
                <FlickerText
                  mode="chars"
                  active={revealed.brands}
                  text={"Регламенты 100+\nмировых марок"}
                />
              </h2>
            </div>
          </div>
        </div>

        {/* Full-bleed edge-to-edge continuous marquee (1 brand per card, real SVG logos, continuous motion on hover) */}
        <div className="mt-14 sm:mt-16 w-full overflow-hidden">
          <div className="animate-marquee-brands flex gap-5 pr-5">
            {[...BRAND_CARDS, ...BRAND_CARDS].map((item, idx) => (
              <div
                key={`${item.brand}-${idx}`}
                className="shrink-0 w-[290px] sm:w-[370px] xl:w-[430px] rounded-none bg-[#F4F5FA] p-7 sm:p-9 flex flex-col justify-between min-h-[320px] sm:min-h-[390px] xl:min-h-[440px] transition-colors hover:bg-[#ECEEF6]"
              >
                <div>
                  <div className="text-base font-medium text-[#172E64]">{item.brand}</div>
                  <div className="mt-0.5 text-sm font-light text-[#172E64]/50">{item.segment}</div>
                  <div className="mt-6 h-px w-full bg-[#172E64]/12" />
                </div>

                <div className="my-8 flex items-center justify-center h-24 sm:h-28">
                  <img
                    src={item.logo}
                    alt={item.brand}
                    loading="eager"
                    decoding="async"
                    className="max-h-20 sm:max-h-24 max-w-[150px] sm:max-w-[180px] w-auto h-auto object-contain"
                  />
                </div>

                <div className="text-xs sm:text-sm font-mono text-[#172E64]/60 leading-snug">
                  {item.spec}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 03 / FULL-BLEED HD PHOTO WITH PARALLAX: КЛЮЧЕВЫЕ ЦИФРЫ            */}
      {/* ================================================================= */}
      <section
        id="figures"
        ref={(el) => {
          parallaxSectionRefs.current[0] = el
        }}
        className="scroll-mt-24 relative overflow-hidden bg-[#0E3A7A] text-white py-16 sm:py-24 xl:py-28"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/key-figures-bg-sm.webp" />
          <img
            ref={(el) => {
              parallaxImgRefs.current[0] = el
            }}
            src="/landing/key-figures-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-transform"
            style={{ transform: "scale(1.16)" }}
          />
        </picture>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06183D]/35 via-transparent to-[#06183D]/45"
        />

        <div className="relative z-10 w-full px-5 sm:px-8 lg:px-10 xl:px-12 flex flex-col justify-between min-h-[78svh] lg:min-h-[90svh]">
          <div className="flex justify-start md:justify-center lg:pl-[14vw]">
            <h2 className="font-light tracking-[-0.04em] leading-[0.92] text-[56px] sm:text-[88px] xl:text-[136px] text-white">
              Ключевые
              <br />
              цифры
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-12 gap-4 xl:gap-5">
            {KEY_FIGURES.map((fig) => {
              const cardStyle =
                fig.variant === "accent"
                  ? "bg-[#FF5A36] text-white"
                  : fig.variant === "glass"
                    ? "bg-[#60A5FA]/24 backdrop-blur-2xl text-white"
                    : "bg-[#0A2558]/36 backdrop-blur-2xl text-white"

              return (
                <div
                  key={fig.value}
                  className={`${fig.spanClass} ${cardStyle} overflow-hidden rounded-none p-7 sm:p-8 lg:p-9 xl:p-11 flex flex-col justify-between min-h-[260px] sm:min-h-[360px] xl:min-h-[430px]`}
                >
                  <div className="font-light tracking-[-0.04em] leading-none whitespace-nowrap text-5xl sm:text-6xl lg:text-[62px] xl:text-[72px] 2xl:text-[96px]">
                    {fig.value}
                  </div>
                  <div className="mt-10 pt-5 border-t border-white/25 text-xs sm:text-sm xl:text-base font-normal text-white/95 text-right">
                    {fig.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 04 / FULL-BLEED HD PHOTO WITH PARALLAX: РЕАЛЬНЫЕ КЕЙСЫ            */}
      {/* ================================================================= */}
      <section
        id="cases"
        ref={(el) => {
          parallaxSectionRefs.current[1] = el
        }}
        className="scroll-mt-24 relative overflow-hidden bg-[#262B36] text-white min-h-[85svh] lg:min-h-[100svh] flex flex-col justify-between"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/case-study-bg-sm.webp" />
          <img
            ref={(el) => {
              parallaxImgRefs.current[1] = el
            }}
            src="/landing/case-study-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-transform"
            style={{ transform: "scale(1.16)" }}
          />
        </picture>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#060A3D]/60 via-[#060A3D]/20 to-[#060A3D]/45"
        />

        <div className="relative z-10 w-full px-5 pt-20 pb-8 sm:px-8 lg:px-10 xl:px-12 flex-1 flex flex-col justify-between">
          <h2 className="font-light tracking-[-0.04em] leading-[0.94] text-[52px] sm:text-[84px] xl:text-[124px] text-white">
            Реальные
            <br />
            кейсы
          </h2>

          <div className="mt-12 lg:mt-0 lg:ml-auto w-full lg:w-[50vw] rounded-none bg-[#2D3342]/74 backdrop-blur-2xl p-6 sm:p-10 xl:p-14 flex flex-col justify-between min-h-[480px] xl:min-h-[580px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {CASE_PROJECTS.map((proj, idx) => (
                    <button
                      key={proj.num}
                      type="button"
                      onClick={() => setActiveCaseIdx(idx)}
                      className={`rounded-[3px] px-3.5 py-2 font-mono text-xs transition-colors ${
                        activeCaseIdx === idx
                          ? "bg-[#FF5A36] text-white font-semibold"
                          : "bg-white/12 text-white/80 hover:bg-white/20 hover:text-white"
                      }`}
                    >
                      {proj.num} · {proj.car.split(" ")[0]} {proj.car.split(" ")[1]}
                    </button>
                  ))}
                </div>
                <span className="bg-emerald-500/20 border border-emerald-400/35 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300">
                  Экономия {activeCase.savings}
                </span>
              </div>

              <div className="mt-7">
                <div className="font-mono text-xs uppercase tracking-wider text-sky-300">
                  {activeCase.car} · {activeCase.tag}
                </div>
                <h3 className="mt-2.5 text-3xl sm:text-4xl xl:text-[48px] font-light tracking-[-0.03em] leading-[1.08] text-white">
                  {activeCase.headline}
                </h3>
              </div>

              <div className="my-7 h-px w-full bg-white/25" />

              <div className="space-y-3.5 text-sm sm:text-base xl:text-[18px] font-light leading-relaxed">
                <p className="text-white/75">
                  <span className="font-medium text-white">Владелец:</span> «{activeCase.dialog.user}»
                </p>
                <p className="text-white/95">
                  <span className="font-medium text-[#FF5A36]">Иваныч:</span>{" "}
                  {activeCase.dialog.assistant}
                </p>
              </div>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeCase.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="border border-white/15 bg-white/8 px-4 py-3 flex sm:block items-center justify-between gap-2"
                  >
                    <div className="font-mono text-[10px] uppercase text-white/65">{m.label}</div>
                    <div className="sm:mt-1 font-mono text-sm font-semibold text-white whitespace-nowrap">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={activeCase.partLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 min-w-[210px] items-center justify-between gap-4 rounded-[3px] bg-white/15 px-5 text-xs sm:text-sm font-medium text-white hover:bg-white/25 transition-colors"
              >
                <span>{activeCase.partLabel}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <Link
                to={ctaTarget}
                className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-[#FF5A36] px-5 text-xs sm:text-sm font-medium text-white hover:bg-[#FB441A] transition-colors"
              >
                <span>Запустить гараж</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 05 / WIDE LIGHT SWISS EDITORIAL: БАТТЛ + SMOOTH FAQ               */}
      {/* ================================================================= */}
      <section
        id="battle"
        ref={(el) => {
          lightSectionRefs.current[1] = el
        }}
        className="scroll-mt-16 bg-white text-[#172E64] py-20 sm:py-28 xl:py-36"
      >
        <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-start">
            <div className="lg:col-span-4">
              <h2 className="font-light tracking-[-0.04em] leading-[0.94] text-[48px] sm:text-[72px] xl:text-[96px] text-[#172E64]">
                Почему
                <br />
                AutoNotes
              </h2>
              <p className="mt-6 text-base xl:text-lg font-light text-[#172E64]/70 leading-relaxed max-w-md">
                Честное сравнение с бумажным блокнотом в бардачке и таблицами Excel на смартфоне.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="rounded-none border border-[#172E64]/10 bg-[#F4F5FA] p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs uppercase text-[#172E64]/45 pb-4 border-b border-[#172E64]/10">
                      <span>01 / Блокнот</span>
                      <span>Старый метод</span>
                    </div>
                    <h3 className="mt-5 text-xl font-medium text-[#172E64]">Тетрадь в бардачке</h3>
                    <div className="mt-6 space-y-5">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs sm:text-sm space-y-1">
                          <div className="font-mono text-[10px] uppercase text-[#172E64]/45">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-[#172E64]/75 leading-snug">
                            <X className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                            <span>{row.notebook}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#172E64]/10 font-mono text-xs text-[#172E64]/50">
                    Чеки выцветают, пробег забывается
                  </div>
                </div>

                <div className="rounded-none border border-[#172E64]/10 bg-[#F4F5FA] p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs uppercase text-[#172E64]/45 pb-4 border-b border-[#172E64]/10">
                      <span>02 / Excel</span>
                      <span>Ручной труд</span>
                    </div>
                    <h3 className="mt-5 text-xl font-medium text-[#172E64]">Таблицы со смартфона</h3>
                    <div className="mt-6 space-y-5">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs sm:text-sm space-y-1">
                          <div className="font-mono text-[10px] uppercase text-[#172E64]/45">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-[#172E64]/75 leading-snug">
                            <X className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                            <span>{row.excel}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#172E64]/10 font-mono text-xs text-[#172E64]/50">
                    80% водителей бросают через 2 месяца
                  </div>
                </div>

                <div className="rounded-none bg-[#040736] text-white p-6 sm:p-8 flex flex-col justify-between shadow-[0_24px_56px_rgba(4,7,54,0.18)]">
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs uppercase text-[#FF5A36] pb-4 border-b border-white/14">
                      <span>03 / AutoNotes</span>
                      <span className="text-emerald-300">Стандарт</span>
                    </div>
                    <h3 className="mt-5 text-xl font-medium text-white">AutoNotes & Иваныч</h3>
                    <div className="mt-6 space-y-5">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs sm:text-sm space-y-1">
                          <div className="font-mono text-[10px] uppercase text-white/45">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-white/95 leading-snug">
                            <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{row.autonote}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-8 pt-5 border-t border-white/14">
                    <Link
                      to={ctaTarget}
                      className="flex h-12 w-full items-center justify-between rounded-[3px] bg-[#FF5A36] px-5 text-xs sm:text-sm font-medium text-white hover:bg-[#FB441A] transition-colors"
                    >
                      <span>Выбрать AutoNotes</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Smooth Grid-Rows FAQ Accordion */}
          <div
            id="faq"
            className="scroll-mt-24 mt-28 sm:mt-36 pt-20 border-t border-[#172E64]/12 grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14"
          >
            <div className="lg:col-span-4">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF5A36]">
                Частые вопросы
              </div>
              <h2 className="mt-3 font-light tracking-[-0.04em] leading-[0.98] text-[42px] sm:text-[60px] xl:text-[74px] text-[#172E64]">
                Ответы об AutoNotes
              </h2>
              <p className="mt-5 text-base font-light text-[#172E64]/70">
                Поддержка:{" "}
                <a
                  href="mailto:support@auto-notes.ru"
                  className="text-[#172E64] underline decoration-[#FF5A36]/60 underline-offset-4 hover:text-[#FF5A36] transition-colors"
                >
                  support@auto-notes.ru
                </a>
              </p>
            </div>

            <div className="lg:col-span-8 border-t border-[#172E64]/15">
              {FAQ_LIST.map((item, idx) => {
                const isOpen = openFaqIdx === idx
                return (
                  <div key={item.q} className="border-b border-[#172E64]/15">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-6 sm:py-7 flex items-center justify-between gap-4 text-left group"
                    >
                      <span className="flex items-baseline gap-5 min-w-0">
                        <span className="font-mono text-xs sm:text-sm text-[#FF5A36] shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-lg sm:text-2xl font-light tracking-tight text-[#172E64] group-hover:text-[#040736]">
                          {item.q}
                        </span>
                      </span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border transition-colors duration-300 ${
                          isOpen
                            ? "border-[#172E64] bg-[#172E64] text-white"
                            : "border-[#172E64]/20 bg-transparent text-[#172E64] group-hover:border-[#172E64]/50"
                        }`}
                      >
                        <Plus
                          className={`h-4 w-4 transition-transform duration-300 ease-out ${
                            isOpen ? "rotate-45" : "rotate-0"
                          }`}
                        />
                      </span>
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-7 pl-9 sm:pl-12 pr-4 text-sm sm:text-base xl:text-lg font-light leading-relaxed text-[#172E64]/80">
                          {item.a}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 06 / FULL-BLEED HD FOOTER WITH PARALLAX (EXACT MADAR 2-CARD)      */}
      {/* ================================================================= */}
      <footer
        id="contacts"
        ref={(el) => {
          parallaxSectionRefs.current[2] = el
        }}
        className="relative overflow-hidden bg-[#04112E] text-white"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/footer-bg-sm.webp" />
          <img
            ref={(el) => {
              parallaxImgRefs.current[2] = el
            }}
            src="/landing/footer-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-transform"
            style={{ transform: "scale(1.16)" }}
          />
        </picture>

        <div className="relative z-10 w-full px-5 py-8 sm:px-8 sm:py-10 lg:px-10 xl:px-12 xl:py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-5">
            <Link
              to={ctaTarget}
              className="group relative flex min-h-[280px] sm:min-h-[420px] xl:min-h-[500px] flex-col justify-between rounded-none bg-[#0B2854]/42 p-7 sm:p-10 xl:p-12 backdrop-blur-2xl transition-colors hover:bg-[#0D3066]/54"
            >
              <h2 className="font-light tracking-[-0.04em] leading-none text-4xl sm:text-6xl xl:text-[84px] text-white">
                {isAuthed ? "Мой гараж" : "Открыть гараж"}
              </h2>
              <div className="flex justify-end">
                <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-white/12 text-white transition-transform duration-200 group-hover:translate-x-1">
                  <ChevronRight className="h-5 w-5" />
                </span>
              </div>
            </Link>

            <Link
              to={isAuthed ? "/dashboard" : "/login"}
              className="group relative flex min-h-[280px] sm:min-h-[420px] xl:min-h-[500px] flex-col justify-between rounded-none bg-[#0B2854]/42 p-7 sm:p-10 xl:p-12 backdrop-blur-2xl transition-colors hover:bg-[#0D3066]/54"
            >
              <h2 className="font-light tracking-[-0.04em] leading-none text-4xl sm:text-6xl xl:text-[84px] text-white">
                {isAuthed ? "Личный кабинет" : "Войти в кабинет"}
              </h2>
              <div className="flex justify-end">
                <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-white/12 text-white transition-transform duration-200 group-hover:translate-x-1">
                  <ChevronRight className="h-5 w-5" />
                </span>
              </div>
            </Link>
          </div>

          <div className="my-10 sm:my-14 h-px w-full bg-white/18" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 items-start">
            <div className="md:col-span-5 flex flex-wrap items-center gap-3">
              <Link
                to={ctaTarget}
                className="inline-flex h-12 min-w-[180px] items-center justify-between gap-4 rounded-[3px] bg-[#FF5A36] px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#FB441A] transition-colors"
              >
                <span>{isAuthed ? "Перейти в гараж" : "Начать бесплатно"}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthed ? "/dashboard" : "/login"}
                className="inline-flex h-12 min-w-[180px] items-center justify-between gap-4 rounded-[3px] border border-white/20 bg-[#0A2552]/55 backdrop-blur-xl px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#0E316B]/70 transition-colors"
              >
                <span>{isAuthed ? "Личный кабинет" : "Войти в кабинет"}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm xl:text-base font-light text-white/85">
              <div>
                <a href="#capabilities" className="hover:text-white transition-colors">
                  Возможности
                </a>
              </div>
              <div>
                <a href="#brands" className="hover:text-white transition-colors">
                  Марки и регламенты
                </a>
              </div>
              <div>
                <a href="#figures" className="hover:text-white transition-colors">
                  Ключевые цифры
                </a>
              </div>
              <div>
                <a href="#cases" className="hover:text-white transition-colors">
                  Реальные кейсы
                </a>
              </div>
              <div>
                <a href="#battle" className="hover:text-white transition-colors">
                  Сравнение
                </a>
              </div>
              <div>
                <a href="#faq" className="hover:text-white transition-colors">
                  Частые вопросы
                </a>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col md:items-end gap-3 text-xs sm:text-sm text-white/70">
              <div className="flex items-center gap-2.5 text-white">
                <BrandLogo className="h-7 w-7" />
                <span className="font-bold tracking-wider uppercase">AutoNotes</span>
              </div>
              <a
                href="mailto:support@auto-notes.ru"
                className="text-white/85 hover:text-[#FF5A36] transition-colors"
              >
                support@auto-notes.ru
              </a>
              <div className="font-mono text-[11px] text-white/45">
                &copy; {new Date().getFullYear()} AutoNotes
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
