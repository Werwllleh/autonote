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
  Plus,
  QrCode,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react"
import { useAuthStore } from "@/lib/auth-store"
import { BrandLogo } from "@/components/brand-logo"
import { MadarHeader } from "@/components/landing/madar-header"
import { HeroCar3D } from "@/components/landing/hero-car-3d"
import { IvanychTerminal } from "@/components/landing/ivanych-terminal"
import {
  BATTLE_COMPARISON,
  BRAND_CARDS,
  CASE_PROJECTS,
  FAQ_LIST,
  KEY_FIGURES,
} from "@/components/landing/landing-data"

export function LandingTestPage() {
  const isAuthed = useAuthStore((s) => !!s.accessToken)
  // 0 = Hero BMW, 1 = Statement, 2..5 = Chapters 01..04
  const [activeStage, setActiveStage] = useState<number>(0)
  const [statementVisible, setStatementVisible] = useState<boolean>(false)
  const [isLightHeader, setIsLightHeader] = useState<boolean>(false)
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  const heroScrollRef = useRef<HTMLElement>(null)
  const stageRefs = useRef<Array<HTMLElement | null>>([])
  const slideContentRefs = useRef<Array<HTMLDivElement | null>>([])
  const slideCrestRefs = useRef<Array<SVGSVGElement | null>>([])
  const parallaxSectionRefs = useRef<Array<HTMLElement | null>>([])
  const parallaxImgRefs = useRef<Array<HTMLImageElement | null>>([])
  const lightSectionRefs = useRef<Array<HTMLElement | null>>([])
  const lastStageRef = useRef<number>(0)
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    document.documentElement.classList.remove("dark")
  }, [])

  // Single unified rAF loop: Lenis smooth scroll + rolling-wave slide takeover + HD background parallax
  // Zero React re-renders during scroll = locked 60fps on integrated GPU & mobile!
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let lenis: Lenis | null = null
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.35,
      })
      lenisRef.current = lenis
    }

    let rafId = 0
    const updateScrollEffects = () => {
      const vh = Math.max(1, window.innerHeight)
      const isDesktop = window.innerWidth >= 1024

      // 0. Deterministic active stage (works smoothly scrolling down AND up over stacked slides)
      let nextStage = 0
      for (let s = 5; s >= 0; s--) {
        const slot = stageRefs.current[s]
        if (slot && slot.getBoundingClientRect().top <= vh * 0.55) {
          nextStage = s
          break
        }
      }
      if (nextStage !== lastStageRef.current) {
        lastStageRef.current = nextStage
        setActiveStage(nextStage)
        if (nextStage >= 1) setStatementVisible(true)
      }

      // 1. True "Wave rolling over previous card" effect on desktop 4-slide sticky stack (stages 2..5)
      if (isDesktop && !prefersReduced) {
        for (let idx = 0; idx < 3; idx++) {
          const nextSlot = stageRefs.current[idx + 3] // slot of Slide idx+2
          const curInner = slideContentRefs.current[idx]
          const crestSvg = slideCrestRefs.current[idx]
          if (!nextSlot || !curInner) continue

          const nextTop = nextSlot.getBoundingClientRect().top
          // Overlap goes 0 -> 1 as incoming slide rolls from bottom of viewport up over pinned previous card
          const raw = Math.max(0, Math.min(1, 1 - nextTop / vh))
          const wave = raw * raw * (3 - 2 * raw)
          curInner.style.opacity = String((1 - wave * 0.86).toFixed(3))
          curInner.style.transform = `translate3d(0, ${(-wave * 42).toFixed(1)}px, 0) scale(${(
            1 -
            wave * 0.05
          ).toFixed(4)})`

          // Sweeping wave crest arcs gracefully along the top edge mid-roll and flattens cleanly to 0px at top
          if (crestSvg) {
            const crest = Math.sin(raw * Math.PI)
            crestSvg.style.transform = `scaleY(${crest.toFixed(4)})`
            crestSvg.style.opacity = crest > 0.01 ? "1" : "0"
          }
        }
      } else {
        for (let idx = 0; idx < 3; idx++) {
          const curInner = slideContentRefs.current[idx]
          const crestSvg = slideCrestRefs.current[idx]
          if (curInner) {
            curInner.style.opacity = "1"
            curInner.style.transform = "none"
          }
          if (crestSvg) {
            crestSvg.style.transform = "scaleY(0)"
            crestSvg.style.opacity = "0"
          }
        }
      }

      // 2. Smooth scroll parallax motion on full-bleed HD section backgrounds (Key Figures, Cases, Footer)
      if (!prefersReduced) {
        const range = isDesktop ? 96 : 42
        for (let i = 0; i < 3; i++) {
          const sec = parallaxSectionRefs.current[i]
          const img = parallaxImgRefs.current[i]
          if (!sec || !img) continue
          const rect = sec.getBoundingClientRect()
          if (rect.bottom < -120 || rect.top > vh + 120) continue
          // Progress -1 (entering bottom) -> +1 (leaving top)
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
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null
      if (!target) return
      const hash = target.getAttribute("href")
      if (!hash || hash === "#") return
      const dest = document.querySelector(hash)
      if (!dest) return
      e.preventDefault()
      if (lenis) {
        lenis.scrollTo(dest as HTMLElement, { offset: -16 })
      } else {
        dest.scrollIntoView({ behavior: "auto" })
      }
    }
    document.addEventListener("click", onAnchorClick)

    return () => {
      document.removeEventListener("click", onAnchorClick)
      window.cancelAnimationFrame(rafId)
      lenis?.destroy()
      lenisRef.current = null
    }
  }, [])

  // Header light/dark theme switching over pure white sections
  useEffect(() => {
    const lightSections = lightSectionRefs.current.filter((el): el is HTMLElement => el !== null)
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
  const activeChapterNum = activeStage >= 2 ? Math.min(4, activeStage - 1) : 1

  return (
    <div
      id="top"
      className="font-landing min-h-screen bg-[#060A3D] text-white antialiased selection:bg-[#FF5A36] selection:text-white overflow-x-clip"
    >
      {/* ================================================================= */}
      {/* 00 / MODULAR TOP-LEFT HEADER (SMOOTH OPEN + CLICK-OUTSIDE CLOSE)  */}
      {/* ================================================================= */}
      <MadarHeader isAuthed={isAuthed} isLightSurface={isLightHeader} />

      {/* ================================================================= */}
      {/* 01 / LONG CINEMATIC 3D WEBGL STAGE: BMW -> 3D CURVES -> 4 SLIDES  */}
      {/* ================================================================= */}
      <section ref={heroScrollRef} className="relative bg-[#060A3D] text-white">
        {/* Sticky 100vw × 100svh Three.js WebGL Viewport */}
        <div className="sticky top-0 z-0 h-[100svh] w-full overflow-hidden">
          <HeroCar3D scrollContainerRef={heroScrollRef} activeStage={activeStage} />
        </div>

        {/* Scrollable Content Layer floating cleanly over 100vh sticky WebGL */}
        <div className="relative z-10 -mt-[100svh] pointer-events-none">
          {/* 1A / HERO OPENING (100svh) + LONG BMW 3D ORBIT RUNWAY */}
          <div
            ref={(el) => {
              stageRefs.current[0] = el
            }}
            data-stage="0"
            className="min-h-[100svh] lg:h-[175svh] w-full"
          >
            <div className="flex h-[100svh] w-full flex-col justify-between px-5 pt-20 pb-6 sm:px-8 sm:pt-20 sm:pb-8 lg:px-10">
              {/* Top-Right Monumental Swiss Display H1 */}
              <div className="flex flex-col items-start lg:items-end lg:text-right pt-2 sm:pt-3">
                <h1 className="font-light tracking-[-0.04em] leading-[0.92] text-[46px] sm:text-[72px] md:text-[90px] lg:text-[108px] xl:text-[134px]">
                  <span className="block text-[#FF5A36]">Цифровой</span>
                  <span className="block text-white">Гараж</span>
                  <span className="block text-white">Автомобиля</span>
                </h1>
              </div>

              {/* Bottom-Left Sharp Frosted Glass Intro Card (zero radius, true blur) */}
              <div className="pointer-events-auto w-full max-w-[460px] xl:max-w-[520px] rounded-none border border-white/10 bg-[#10205A]/28 p-6 sm:p-8 backdrop-blur-2xl flex flex-col justify-between min-h-[210px] sm:min-h-[270px]">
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
          </div>

          {/* 1B / FLOATING EDITORIAL STATEMENT OVER 3D CURVES */}
          <div
            id="statement"
            ref={(el) => {
              stageRefs.current[1] = el
            }}
            data-stage="1"
            className="scroll-mt-8 flex min-h-[95svh] lg:min-h-[125svh] w-full items-center px-5 py-20 sm:px-8 lg:px-10"
          >
            <div
              className={`w-full lg:ml-auto lg:w-[50vw] lg:pr-10 transition-all duration-1000 ease-out motion-reduce:transition-none ${
                statementVisible ? "opacity-100 translate-y-0" : "opacity-25 translate-y-8"
              }`}
            >
              <div className="text-xs sm:text-sm font-normal tracking-wide text-white/80">
                Единая платформа владения автомобилем
              </div>
              <div className="mt-4 h-px w-full bg-white/20" />
              <p className="mt-8 text-2xl sm:text-4xl lg:text-[40px] xl:text-[48px] font-light leading-[1.2] tracking-[-0.025em] text-white">
                AutoNotes объединяет бортовой журнал, регламент ТО 100+ марок, оцифровку чеков в
                WebP, гаражный склад запчастей и AI-механика Иваныча. Переведите обслуживание авто в
                цифру за 30 секунд — без таблиц, блокнотов и переплат в сервисах.
              </p>
            </div>
          </div>

          {/* 1C / FULL-HEIGHT RIGHT-HALF WAVE ROLL-OVER CHAPTER STACK */}
          <div id="capabilities" className="relative w-full">
            {/* Desktop vertical 4-segment progress rail anchored beside the 50vw glass column */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute top-0 bottom-0 left-[calc(50vw-24px)] z-50"
            >
              <div className="sticky top-6 flex h-44 flex-col gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <div
                    key={num}
                    className={`w-[2px] flex-1 transition-colors duration-300 ${
                      activeChapterNum === num ? "bg-[#FF5A36]" : "bg-white/20"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* SLIDE 01: AI-МЕХАНИК ИВАНЫЧ (stays pinned while Slide 02 rolls over it) */}
            <div
              id="chapter-ivanych"
              ref={(el) => {
                stageRefs.current[2] = el
              }}
              data-stage="2"
              className="relative z-10 lg:h-[225svh] w-full"
            >
              <article className="pointer-events-auto lg:sticky lg:top-0 lg:ml-auto lg:w-[50vw] lg:h-[100svh] overflow-hidden rounded-none border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0E1E59]/50 backdrop-blur-2xl">
                <div
                  ref={(el) => {
                    slideContentRefs.current[0] = el
                  }}
                  className="h-full w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between will-change-transform"
                >
                  <div className="pt-2">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF5A36] mb-2 lg:hidden">
                      01 / 04 · AI-МЕХАНИК
                    </div>
                    <h2 className="text-3xl sm:text-4xl xl:text-[52px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      AI-механик Иваныч в реальном времени
                    </h2>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto">
                    <IvanychTerminal />
                  </div>

                  <div className="pt-4">
                    <div className="h-px w-full bg-white/18 mb-5" />
                    <p className="text-sm sm:text-base xl:text-[18px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Иваныч помнит одометр вашего автомобиля, следит за межсервисными интервалами и
                      подбирает точные OEM-артикулы со ссылками на Autodoc.ru. Запись расхода
                      занимает 2 секунды — достаточно написать одну фразу в чате.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                      >
                        <span>Попробовать</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* SLIDE 02: ЧЕКИ WEBP, СКЛАД И ШИНЫ (rolls like a wave right over pinned Slide 01) */}
            <div
              id="chapter-garage"
              ref={(el) => {
                stageRefs.current[3] = el
              }}
              data-stage="3"
              className="relative z-20 lg:-mt-[100svh] lg:h-[225svh] w-full"
            >
              <article className="pointer-events-auto relative lg:sticky lg:top-0 lg:ml-auto lg:w-[50vw] lg:h-[100svh] overflow-visible rounded-none border-t border-sky-300/35 lg:border-t-0 lg:border-l lg:border-l-white/14 bg-[#0B174D]/88 backdrop-blur-2xl shadow-[0_-36px_100px_rgba(3,6,34,0.82)]">
                {/* Scroll-driven curved rolling wave crest above top border (arcs mid-roll, flattens at top) */}
                <svg
                  ref={(el) => {
                    slideCrestRefs.current[0] = el
                  }}
                  aria-hidden="true"
                  viewBox="0 0 1000 72"
                  preserveAspectRatio="none"
                  className="hidden lg:block pointer-events-none absolute -top-[70px] inset-x-0 h-[72px] w-full origin-bottom will-change-transform"
                  style={{ transform: "scaleY(0)", opacity: 0 }}
                >
                  <path
                    d="M0,72 C190,6 420,62 660,18 C820,-6 930,26 1000,72 L1000,72 L0,72 Z"
                    fill="#0B174D"
                    fillOpacity="0.88"
                  />
                  <path
                    d="M0,72 C190,6 420,62 660,18 C820,-6 930,26 1000,72"
                    fill="none"
                    stroke="rgba(125,211,252,0.55)"
                    strokeWidth="2"
                  />
                </svg>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sky-400/14 via-white/[0.03] to-transparent"
                />
                <div
                  ref={(el) => {
                    slideContentRefs.current[1] = el
                  }}
                  className="relative h-full w-full overflow-hidden px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between will-change-transform"
                >
                  <div className="pt-2">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-sky-300 mb-2 lg:hidden">
                      02 / 04 · СКЛАД И ЧЕКИ
                    </div>
                    <h2 className="text-3xl sm:text-4xl xl:text-[52px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      Чеки с камеры, склад запчастей и шины
                    </h2>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto space-y-3.5">
                    <div className="border border-white/12 bg-[#070E3B]/72 backdrop-blur-md p-5 flex items-start gap-4">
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

                    <div className="border border-white/12 bg-[#070E3B]/72 backdrop-blur-md p-5 flex items-start gap-4">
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

                    <div className="border border-white/12 bg-[#070E3B]/72 backdrop-blur-md p-5 flex items-start gap-4">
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
                    <p className="text-sm sm:text-base xl:text-[18px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Больше никаких выцветших чеков и случайно купленных дублей: вся техническая
                      жизнь автомобиля синхронизирована в едином цифровом гараже.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                      >
                        <span>Открыть склад</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* SLIDE 03: ЗАКАЗ-НАРЯДЫ И PDF-ПАСПОРТ (rolls like a wave right over pinned Slide 02) */}
            <div
              id="chapter-pdf"
              ref={(el) => {
                stageRefs.current[4] = el
              }}
              data-stage="4"
              className="relative z-30 lg:-mt-[100svh] lg:h-[225svh] w-full"
            >
              <article className="pointer-events-auto relative lg:sticky lg:top-0 lg:ml-auto lg:w-[50vw] lg:h-[100svh] overflow-visible rounded-none border-t border-sky-300/35 lg:border-t-0 lg:border-l lg:border-l-white/14 bg-[#0D1B55]/88 backdrop-blur-2xl shadow-[0_-36px_100px_rgba(3,6,34,0.82)]">
                <svg
                  ref={(el) => {
                    slideCrestRefs.current[1] = el
                  }}
                  aria-hidden="true"
                  viewBox="0 0 1000 72"
                  preserveAspectRatio="none"
                  className="hidden lg:block pointer-events-none absolute -top-[70px] inset-x-0 h-[72px] w-full origin-bottom will-change-transform"
                  style={{ transform: "scaleY(0)", opacity: 0 }}
                >
                  <path
                    d="M0,72 C170,22 360,-4 580,34 C760,64 890,12 1000,72 L1000,72 L0,72 Z"
                    fill="#0D1B55"
                    fillOpacity="0.88"
                  />
                  <path
                    d="M0,72 C170,22 360,-4 580,34 C760,64 890,12 1000,72"
                    fill="none"
                    stroke="rgba(125,211,252,0.55)"
                    strokeWidth="2"
                  />
                </svg>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sky-400/14 via-white/[0.03] to-transparent"
                />
                <div
                  ref={(el) => {
                    slideContentRefs.current[2] = el
                  }}
                  className="relative h-full w-full overflow-hidden px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between will-change-transform"
                >
                  <div className="pt-2">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF5A36] mb-2 lg:hidden">
                      03 / 04 · ДОКУМЕНТЫ PDF
                    </div>
                    <h2 className="text-3xl sm:text-4xl xl:text-[52px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      Заказ-наряды PDF и сервисный паспорт
                    </h2>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto bg-white text-[#060A3D] p-6 sm:p-8 shadow-[0_28px_70px_rgba(2,5,24,0.55)]">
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
                        <QrCode className="h-6 w-6 text-[#060A3D]" />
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
                    <p className="text-sm sm:text-base xl:text-[18px] font-light leading-[1.48] text-white/85 max-w-2xl">
                      Генерируйте заказ-наряды по одному визиту или сводно по всему ТО, отправляйте
                      список запчастей без цен и повышайте ликвидность авто на 10–15% при продаже.
                    </p>
                    <div className="mt-6 flex justify-end">
                      <Link
                        to={ctaTarget}
                        className="inline-flex h-12 min-w-[200px] items-center justify-between gap-4 rounded-[3px] bg-white px-5 text-xs sm:text-sm font-medium text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                      >
                        <span>Создать PDF</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* SLIDE 04: PWA-ПРИЛОЖЕНИЕ (rolls like a wave right over pinned Slide 03) */}
            <div
              id="chapter-pwa"
              ref={(el) => {
                stageRefs.current[5] = el
              }}
              data-stage="5"
              className="relative z-40 lg:-mt-[100svh] lg:h-[125svh] w-full"
            >
              <article className="pointer-events-auto relative lg:sticky lg:top-0 lg:ml-auto lg:w-[50vw] lg:h-[100svh] overflow-visible rounded-none border-t border-sky-300/35 lg:border-t-0 lg:border-l lg:border-l-white/14 bg-[#0C1950]/90 backdrop-blur-2xl shadow-[0_-36px_100px_rgba(3,6,34,0.84)]">
                <svg
                  ref={(el) => {
                    slideCrestRefs.current[2] = el
                  }}
                  aria-hidden="true"
                  viewBox="0 0 1000 72"
                  preserveAspectRatio="none"
                  className="hidden lg:block pointer-events-none absolute -top-[70px] inset-x-0 h-[72px] w-full origin-bottom will-change-transform"
                  style={{ transform: "scaleY(0)", opacity: 0 }}
                >
                  <path
                    d="M0,72 C220,8 460,58 700,14 C850,-6 940,30 1000,72 L1000,72 L0,72 Z"
                    fill="#0C1950"
                    fillOpacity="0.9"
                  />
                  <path
                    d="M0,72 C220,8 460,58 700,14 C850,-6 940,30 1000,72"
                    fill="none"
                    stroke="rgba(125,211,252,0.55)"
                    strokeWidth="2"
                  />
                </svg>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sky-400/14 via-white/[0.03] to-transparent"
                />
                <div className="relative h-full w-full overflow-hidden px-5 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 lg:py-10 flex flex-col justify-between">
                  <div className="pt-2">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-emerald-300 mb-2 lg:hidden">
                      04 / 04 · МОБИЛЬНОЕ PWA
                    </div>
                    <h2 className="text-3xl sm:text-4xl xl:text-[52px] font-light tracking-[-0.03em] leading-[1.06] text-white">
                      PWA-приложение за один клик
                    </h2>
                  </div>

                  <div className="my-6 lg:my-auto w-full max-w-[660px] mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-white/12 bg-[#070E3B]/72 backdrop-blur-md p-6">
                      <Smartphone className="h-6 w-6 text-[#FF5A36]" />
                      <div className="mt-4 text-lg font-normal text-white">
                        Без App Store и Google Play
                      </div>
                      <p className="mt-2 text-xs sm:text-sm font-light leading-relaxed text-white/75">
                        Добавьте ярлык AutoNotes на экран iPhone или Android прямо из Safari или
                        Chrome за 3 секунды.
                      </p>
                    </div>
                    <div className="border border-white/12 bg-[#070E3B]/72 backdrop-blur-md p-6">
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
                    <p className="text-sm sm:text-base xl:text-[18px] font-light leading-[1.48] text-white/85 max-w-2xl">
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
      {/* 02 / EDGE-TO-EDGE INFINITE MARQUEE BRANDS WITH REAL SVG LOGOS     */}
      {/* ================================================================= */}
      <section
        id="brands"
        ref={(el) => {
          lightSectionRefs.current[0] = el
        }}
        className="scroll-mt-24 bg-white text-[#172E64] py-20 sm:py-28 xl:py-36 overflow-hidden"
      >
        <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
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
              <h2 className="font-light tracking-[-0.04em] leading-[0.95] text-[48px] sm:text-[72px] xl:text-[104px] text-[#172E64]">
                Регламенты 100+
                <br />
                мировых марок
              </h2>
            </div>
          </div>
        </div>

        {/* Full-bleed edge-to-edge infinite marquee (1 brand per card, real SVG logos, pauses on hover) */}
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
                    ? "bg-[#60A5FA]/28 backdrop-blur-2xl text-white"
                    : "bg-[#0A2558]/42 backdrop-blur-2xl text-white"

              return (
                <div
                  key={fig.value}
                  className={`${fig.spanClass} ${cardStyle} overflow-hidden rounded-[3px] p-7 sm:p-8 lg:p-9 xl:p-11 flex flex-col justify-between min-h-[260px] sm:min-h-[360px] xl:min-h-[430px]`}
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

                <div className="rounded-none bg-[#060A3D] text-white p-6 sm:p-8 flex flex-col justify-between shadow-[0_24px_56px_rgba(6,10,61,0.18)]">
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

          {/* Smooth Grid-Rows FAQ Accordion (no instant snap, upright square button!) */}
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
                        <span className="text-lg sm:text-2xl font-light tracking-tight text-[#172E64] group-hover:text-[#060A3D]">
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
              className="group relative flex min-h-[280px] sm:min-h-[420px] xl:min-h-[500px] flex-col justify-between rounded-[3px] bg-[#0B2854]/44 p-7 sm:p-10 xl:p-12 backdrop-blur-2xl transition-colors hover:bg-[#0D3066]/56"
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
              className="group relative flex min-h-[280px] sm:min-h-[420px] xl:min-h-[500px] flex-col justify-between rounded-[3px] bg-[#0B2854]/44 p-7 sm:p-10 xl:p-12 backdrop-blur-2xl transition-colors hover:bg-[#0D3066]/56"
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
