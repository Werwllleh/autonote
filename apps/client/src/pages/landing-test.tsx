import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import {
  ArrowDown,
  ArrowRight,
  Boxes,
  Camera,
  Check,
  ChevronLeft,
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
  const [activeChapter, setActiveChapter] = useState<number>(0)
  const [isLightHeader, setIsLightHeader] = useState<boolean>(false)
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  const heroScrollRef = useRef<HTMLElement>(null)
  const brandsStripRef = useRef<HTMLDivElement>(null)
  const heroTriggerRef = useRef<HTMLDivElement>(null)
  const chapterRefs = useRef<Array<HTMLElement | null>>([])
  const lightSectionRefs = useRef<Array<HTMLElement | null>>([])

  useEffect(() => {
    document.documentElement.classList.remove("dark")
  }, [])

  // Active chapter observer (drives 3D pin highlights & progress bar with zero scroll-event React churn)
  useEffect(() => {
    const heroEl = heroTriggerRef.current
    const els = chapterRefs.current.filter((el): el is HTMLElement => el !== null)
    if (!heroEl && els.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const attr = entry.target.getAttribute("data-chapter")
          if (attr !== null) {
            setActiveChapter(Number(attr))
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    )

    if (heroEl) observer.observe(heroEl)
    els.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [])

  // Header light/dark adaptation over white sections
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

  const scrollBrands = (direction: -1 | 1) => {
    brandsStripRef.current?.scrollBy({ left: direction * 340, behavior: "smooth" })
  }

  const activeCase = CASE_PROJECTS[activeCaseIdx] || CASE_PROJECTS[0]
  const ctaTarget = isAuthed ? "/dashboard" : "/register"

  return (
    <div
      id="top"
      className="font-landing min-h-screen bg-[#060A3D] text-white antialiased selection:bg-[#FF5A36] selection:text-white overflow-x-clip"
    >
      {/* ================================================================= */}
      {/* 00 / MODULAR TOP-LEFT HEADER (MADAR SIGNATURE DOCK)               */}
      {/* ================================================================= */}
      <MadarHeader isAuthed={isAuthed} isLightSurface={isLightHeader} />

      {/* ================================================================= */}
      {/* 01 / FULL-SCREEN 100vw×100svh STICKY 3D WEBGL STAGE + CHAPTERS    */}
      {/* ================================================================= */}
      <section ref={heroScrollRef} className="relative bg-[#060A3D] text-white">
        {/* Sticky 100vw × 100svh Three.js WebGL Viewport (pinned across Hero + all 4 Chapters) */}
        <div className="sticky top-0 z-0 h-[100svh] w-full overflow-hidden">
          <HeroCar3D scrollContainerRef={heroScrollRef} activeChapter={activeChapter} />
        </div>

        {/* Scrollable Content Layer floating cleanly over the sticky 3D stage */}
        <div className="relative z-10 -mt-[100svh] pointer-events-none">
          {/* 1A / FULL-VIEWPORT HERO OPENING (exact 100svh — zero Chapter 01 peeking on any monitor!) */}
          <div
            ref={heroTriggerRef}
            data-chapter="0"
            className="flex h-[100svh] w-full flex-col justify-between px-4 pt-20 pb-6 sm:px-8 sm:pt-20 sm:pb-8 lg:px-10"
          >
            {/* Top-Right Monumental Swiss Display H1 */}
            <div className="flex flex-col items-start lg:items-end lg:text-right pt-2 sm:pt-4">
              <h1 className="font-light tracking-[-0.04em] leading-[0.94] text-[44px] sm:text-[68px] md:text-[84px] lg:text-[96px] xl:text-[118px]">
                <span className="block text-[#FF5A36]">Цифровой</span>
                <span className="block text-white">Гараж</span>
                <span className="block text-white">Автомобиля</span>
              </h1>
            </div>

            {/* Bottom-Left Madar Frosted Intro Card */}
            <div className="pointer-events-auto w-full max-w-[400px] rounded-md border border-white/10 bg-[#101B50]/68 p-5 sm:p-7 backdrop-blur-md flex flex-col justify-between min-h-[190px] sm:min-h-[230px]">
              <p className="text-[14px] sm:text-[16px] font-light leading-[1.48] text-white/90">
                Умный онлайн-учёт расходов, электронная сервисная книжка и контроль ТО с личным
                AI-механиком Иванычем. Фиксируйте заправки за 2 секунды, находите OEM-запчасти и
                сохраняйте чеки навсегда.
              </p>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-white/65">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Иваныч онлайн · 100+ марок</span>
                </div>
                <a
                  href="#capabilities"
                  aria-label="Перейти к возможностям"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/8 text-white/90 hover:bg-white/16 transition-colors"
                >
                  <ArrowDown className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* 1B / FLOATING RIGHT-SIDE CHAPTER CARDS (Madar scroll-driven 3D story!) */}
          <div
            id="capabilities"
            className="scroll-mt-20 mx-auto max-w-[1480px] px-4 pt-16 pb-28 sm:px-8 lg:px-10 lg:pt-[18vh] lg:pb-[24vh]"
          >
            <div className="relative lg:ml-auto lg:w-[48%] xl:w-[45%] max-w-[640px] space-y-12 lg:space-y-[34vh]">
              {/* Vertical segmented progress hairline on left edge of floating chapters (Desktop) */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-0 bottom-0 -left-6"
              >
                <div className="sticky top-28 flex h-36 flex-col gap-2">
                  {[1, 2, 3, 4].map((num) => (
                    <div
                      key={num}
                      className={`w-[2px] flex-1 rounded-full transition-colors duration-300 ${
                        Math.max(1, activeChapter) === num ? "bg-[#FF5A36]" : "bg-white/18"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* CHAPTER 01: AI-МЕХАНИК ИВАНЫЧ + LIVE DEMO */}
              <article
                id="chapter-ivanych"
                ref={(el) => {
                  chapterRefs.current[0] = el
                }}
                data-chapter="1"
                className="pointer-events-auto rounded-md border border-white/12 bg-[#0E194D]/80 backdrop-blur-md p-5 sm:p-8 flex flex-col justify-between shadow-[0_24px_64px_rgba(2,5,24,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-[#FF5A36]">
                    <span>01 · AI-механик в реальном времени</span>
                    <span className="text-white/50">2 сек на запись</span>
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-4xl font-light tracking-[-0.03em] leading-[1.08] text-white">
                    AI-механик Иваныч в кармане
                  </h2>

                  <div className="mt-5">
                    <IvanychTerminal />
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <p className="text-sm font-light leading-relaxed text-white/80">
                    Иваныч помнит одометр, следит за регламентом ТО и находит точные OEM-артикулы
                    со ссылками на Autodoc.ru.
                  </p>
                  <Link
                    to={ctaTarget}
                    className="inline-flex h-11 shrink-0 items-center justify-between gap-4 rounded-md bg-white px-4 text-xs font-semibold text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                  >
                    <span>Попробовать</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>

              {/* CHAPTER 02: ЧЕКИ WEBP, ГАРАЖНЫЙ СКЛАД И ШИНЫ */}
              <article
                id="chapter-garage"
                ref={(el) => {
                  chapterRefs.current[1] = el
                }}
                data-chapter="2"
                className="pointer-events-auto rounded-md border border-white/12 bg-[#0E194D]/80 backdrop-blur-md p-5 sm:p-8 flex flex-col justify-between shadow-[0_24px_64px_rgba(2,5,24,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-sky-300">
                    <span>02 · Контроль владения</span>
                    <span className="text-white/50">WebP · Склад · Шины</span>
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-4xl font-light tracking-[-0.03em] leading-[1.08] text-white">
                    Чеки с камеры, склад запчастей и сезонные шины
                  </h2>

                  <div className="mt-6 space-y-3">
                    <div className="rounded-lg border border-white/10 bg-[#070E3B]/75 p-4 flex items-start gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#FF5A36]/15 text-[#FF5A36]">
                        <Camera className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white">
                          Оцифровка чеков в WebP 1600px
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-white/70">
                          Фото сжимается на лету без потери чёткости печатей и привязывается к
                          истории автомобиля навсегда.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#070E3B]/75 p-4 flex items-start gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sky-400/15 text-sky-300">
                        <Boxes className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white">
                          Гаражный склад без повторных покупок
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-white/70">
                          Иваныч знает остатки фильтров и масел на полке и выгрузит выборочный
                          список запчастей без цен.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#070E3B]/75 p-4 flex items-start gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-400/15 text-emerald-300">
                        <Disc className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white">
                          Сезонный учёт шин и протектора в мм
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-white/70">
                          Пробег летнего и зимнего комплектов, глубина протектора и место хранения
                          колёс под контролем.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <p className="text-sm font-light leading-relaxed text-white/80">
                    Вся техническая жизнь автомобиля — от одометра до полки в гараже — в одной
                    системе.
                  </p>
                  <Link
                    to={ctaTarget}
                    className="inline-flex h-11 shrink-0 items-center justify-between gap-4 rounded-md bg-white px-4 text-xs font-semibold text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                  >
                    <span>Открыть склад</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>

              {/* CHAPTER 03: ЗАКАЗ-НАРЯДЫ И PDF-ПАСПОРТ */}
              <article
                id="chapter-pdf"
                ref={(el) => {
                  chapterRefs.current[2] = el
                }}
                data-chapter="3"
                className="pointer-events-auto rounded-md border border-white/12 bg-[#0E194D]/80 backdrop-blur-md p-5 sm:p-8 flex flex-col justify-between shadow-[0_24px_64px_rgba(2,5,24,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-[#FF5A36]">
                    <span>03 · Документы и ликвидность</span>
                    <span className="text-emerald-300">+15% к цене авто</span>
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-4xl font-light tracking-[-0.03em] leading-[1.08] text-white">
                    Заказ-наряды PDF, список запчастей и паспорт авто
                  </h2>

                  <div className="mt-6 rounded-lg border border-white/15 bg-white text-[#060A3D] p-4 sm:p-5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <BrandLogo className="h-6 w-6" />
                        <span className="text-xs font-extrabold tracking-wider uppercase truncate">
                          AutoNotes
                        </span>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 whitespace-nowrap">
                        Заказ-наряд · PDF
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-slate-50 p-2.5 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Автомобиль</span>
                        <span className="font-semibold">BMW 320d G20 (2020)</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Пробег / VIN</span>
                        <span className="font-mono font-semibold">112 450 км</span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="truncate pr-2">Фильтр масляный MAHLE</span>
                        <span className="font-mono text-slate-500 shrink-0">OX 813/1D · 1 шт.</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="truncate pr-2">Колодки передние Brembo</span>
                        <span className="font-mono text-slate-500 shrink-0">P 06 106 · 1 шт.</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <QrCode className="h-5 w-5 text-[#060A3D]" />
                        <span>Фирменный QR-код · Excel / CSV / Текст</span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                        <FileText className="h-3 w-3" />
                        Без цен
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <p className="text-sm font-light leading-relaxed text-white/80">
                    Заказ-наряды по одному визиту или сводно по ТО, список запчастей без цен и
                    публичная страница для продажи авто.
                  </p>
                  <Link
                    to={ctaTarget}
                    className="inline-flex h-11 shrink-0 items-center justify-between gap-4 rounded-md bg-white px-4 text-xs font-semibold text-[#060A3D] hover:bg-[#E1E1ED] transition-colors"
                  >
                    <span>Создать PDF</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>

              {/* CHAPTER 04: PWA-ПРИЛОЖЕНИЕ */}
              <article
                id="chapter-pwa"
                ref={(el) => {
                  chapterRefs.current[3] = el
                }}
                data-chapter="4"
                className="pointer-events-auto rounded-md border border-white/12 bg-[#0E194D]/80 backdrop-blur-md p-5 sm:p-8 flex flex-col justify-between shadow-[0_24px_64px_rgba(2,5,24,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-emerald-300">
                    <span>04 · Мобильный доступ</span>
                    <span className="text-white/50">iOS & Android</span>
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-4xl font-light tracking-[-0.03em] leading-[1.08] text-white">
                    PWA-приложение на экран смартфона в один клик
                  </h2>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-white/10 bg-[#070E3B]/75 p-4">
                      <Smartphone className="h-5 w-5 text-[#FF5A36]" />
                      <div className="mt-3 text-sm font-medium text-white">
                        Без App Store и Google Play
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/70">
                        Устанавливается из Safari или Chrome за 3 секунды и открывается как нативное
                        приложение.
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#070E3B]/75 p-4">
                      <WifiOff className="h-5 w-5 text-sky-300" />
                      <div className="mt-3 text-sm font-medium text-white">
                        Работает даже на трассе
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/70">
                        Мгновенный запуск и доступ к журналу расходов, одометру и складу запчастей
                        в офлайн-режиме.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <p className="text-sm font-light leading-relaxed text-white/80">
                    Базовый функционал — учёт расходов, одометр, Иваныч, склад и заказ-наряды PDF —
                    доступен бесплатно.
                  </p>
                  <Link
                    to={ctaTarget}
                    className="inline-flex h-11 shrink-0 items-center justify-between gap-4 rounded-md bg-[#FF5A36] px-4 text-xs font-semibold text-white hover:bg-[#FB441A] transition-colors"
                  >
                    <span>Открыть гараж</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 02 / LIGHT SWISS SECTION: 100+ МАРОК (MADAR: DRIVING LEADERS)     */}
      {/* ================================================================= */}
      <section
        id="brands"
        ref={(el) => {
          lightSectionRefs.current[0] = el
        }}
        className="scroll-mt-16 bg-white text-[#060A3D] py-20 sm:py-28 lg:py-32"
      >
        <div className="mx-auto max-w-[1480px] px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-6">
            <div className="lg:col-span-5">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF5A36]">
                База регламентов и допусков
              </div>
              <p className="mt-3 text-sm sm:text-base font-light text-[#172E64]/75 max-w-md leading-relaxed">
                Иваныч знает заводские карты ТО, объёмы жидкостей, OEM-артикулы и проверенные
                аналоги для более чем 100 мировых марок.
              </p>
            </div>
            <div className="lg:col-span-7">
              <h2 className="font-light tracking-[-0.04em] leading-[0.98] text-[40px] sm:text-[62px] lg:text-[78px] text-[#172E64]">
                Регламенты <span className="text-[#172E64]/45">100+</span>
                <br />
                <span className="text-[#172E64]/50">мировых</span> марок
              </h2>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#172E64]/50">
              Европа · Корея · Япония · Китай
            </span>
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollBrands(-1)}
                aria-label="Прокрутить марки влево"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-[#172E64]/15 bg-[#F2F3F8] text-[#172E64] hover:bg-[#E1E1ED] transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBrands(1)}
                aria-label="Прокрутить марки вправо"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-[#172E64]/15 bg-[#F2F3F8] text-[#172E64] hover:bg-[#E1E1ED] transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={brandsStripRef}
            className="mt-5 flex gap-4 overflow-x-auto pb-4 no-scrollbar snap-x snap-mandatory"
          >
            {BRAND_CARDS.map((item) => (
              <div
                key={item.brand}
                className="snap-start shrink-0 w-[264px] sm:w-[296px] rounded-md bg-[#F2F3F8] p-5 sm:p-6 flex flex-col justify-between min-h-[248px] sm:min-h-[272px] border border-[#172E64]/6 transition-colors hover:bg-[#EAEBF3]"
              >
                <div>
                  <div className="text-sm font-semibold text-[#172E64]">{item.brand}</div>
                  <div className="mt-0.5 text-xs text-[#172E64]/55">{item.segment}</div>
                  <div className="mt-4 h-px w-full bg-[#172E64]/12" />
                </div>

                <div className="my-6 flex items-center justify-center">
                  <span className="font-mono text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-[#172E64]">
                    {item.monogram}
                  </span>
                </div>

                <div className="text-xs font-mono text-[#172E64]/65 leading-snug">{item.spec}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 03 / FULL-BLEED COBALT SECTION: КЛЮЧЕВЫЕ ЦИФРЫ (MADAR KEY FIGURES)*/}
      {/* ================================================================= */}
      <section
        id="figures"
        className="scroll-mt-16 relative overflow-hidden bg-[#0E3A7A] text-white py-20 sm:py-28 lg:py-32"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/key-figures-bg-sm.webp" />
          <img
            src="/landing/key-figures-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        </picture>

        <div className="relative z-10 mx-auto max-w-[1480px] px-4 sm:px-8 lg:px-10 flex flex-col justify-between min-h-[600px] sm:min-h-[680px]">
          <div className="flex justify-start md:justify-end">
            <h2 className="font-light tracking-[-0.04em] leading-[0.95] text-[48px] sm:text-[76px] lg:text-[104px] text-white md:text-right">
              Ключевые
              <br />
              цифры
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-12 gap-4">
            {KEY_FIGURES.map((fig) => {
              const cardStyle =
                fig.variant === "accent"
                  ? "bg-[#FF5A36] text-white"
                  : fig.variant === "glass"
                    ? "bg-[#5AA8EC]/35 border border-white/25 backdrop-blur-md text-white"
                    : "bg-[#0B2A5E]/62 border border-white/20 backdrop-blur-md text-white"

              return (
                <div
                  key={fig.value}
                  className={`${fig.spanClass} ${cardStyle} rounded-md p-6 sm:p-8 flex flex-col justify-between min-h-[210px] sm:min-h-[280px]`}
                >
                  <div className="font-light tracking-[-0.04em] leading-none text-5xl sm:text-6xl lg:text-7xl">
                    {fig.value}
                  </div>
                  <div className="mt-8 pt-4 border-t border-white/25 text-xs sm:text-sm font-normal text-white/90 text-right">
                    {fig.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 04 / FULL-BLEED CASE STUDIES (MADAR EDITORIAL OVERLAY CARD)       */}
      {/* ================================================================= */}
      <section
        id="cases"
        className="scroll-mt-16 relative overflow-hidden bg-[#9DA8B8] text-white py-20 sm:py-28 lg:py-32"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/case-study-bg-sm.webp" />
          <img
            src="/landing/case-study-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        </picture>

        <div className="relative z-10 mx-auto max-w-[1480px] px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-5 flex flex-col justify-end">
              <div className="inline-flex w-fit items-center gap-2 rounded-md border border-white/15 bg-[#060A3D]/88 px-3.5 py-2 font-mono text-[11px] uppercase tracking-widest text-white backdrop-blur-sm">
                <span>Реальные кейсы</span>
                <span className="text-[#FF5A36]">· Экономия на ТО</span>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-md border border-white/15 bg-[#1B2133]/92 backdrop-blur-md p-6 sm:p-9 lg:p-10 shadow-[0_24px_64px_rgba(6,10,61,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {CASE_PROJECTS.map((proj, idx) => (
                    <button
                      key={proj.num}
                      type="button"
                      onClick={() => setActiveCaseIdx(idx)}
                      className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors ${
                        activeCaseIdx === idx
                          ? "bg-[#FF5A36] text-white font-semibold"
                          : "bg-white/10 text-white/75 hover:bg-white/18 hover:text-white"
                      }`}
                    >
                      {proj.num} · {proj.car.split(" ")[0]} {proj.car.split(" ")[1]}
                    </button>
                  ))}
                </div>
                <span className="rounded-md bg-emerald-500/20 border border-emerald-400/35 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                  Экономия {activeCase.savings}
                </span>
              </div>

              <div className="mt-6">
                <div className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                  {activeCase.car} · {activeCase.tag}
                </div>
                <h2 className="mt-2 text-2xl sm:text-4xl font-light tracking-[-0.03em] leading-[1.12] text-white">
                  {activeCase.headline}
                </h2>
              </div>

              <div className="my-6 h-px w-full bg-white/20" />

              <div className="space-y-3 text-sm sm:text-[15px] font-light leading-relaxed">
                <p className="text-white/70">
                  <span className="font-medium text-white">Владелец:</span> «{activeCase.dialog.user}»
                </p>
                <p className="text-white/95">
                  <span className="font-medium text-[#FF5A36]">Иваныч:</span>{" "}
                  {activeCase.dialog.assistant}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeCase.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-md border border-white/12 bg-white/6 px-3.5 py-2.5 flex sm:block items-center justify-between gap-2"
                  >
                    <div className="font-mono text-[10px] uppercase text-white/60">{m.label}</div>
                    <div className="sm:mt-1 font-mono text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href={activeCase.partLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-3 rounded-md bg-white/14 border border-white/20 px-4 text-xs font-medium text-white hover:bg-white/22 transition-colors"
                >
                  <span>{activeCase.partLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Link
                  to={ctaTarget}
                  className="inline-flex h-11 items-center gap-3 rounded-md bg-[#FF5A36] px-4 text-xs font-medium text-white hover:bg-[#FB441A] transition-colors"
                >
                  <span>Запустить свой гараж</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 05 / LIGHT SWISS EDITORIAL: БАТТЛ + FAQ                           */}
      {/* ================================================================= */}
      <section
        id="battle"
        ref={(el) => {
          lightSectionRefs.current[1] = el
        }}
        className="scroll-mt-16 bg-white text-[#172E64] py-20 sm:py-28 lg:py-32"
      >
        <div className="mx-auto max-w-[1480px] px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-4">
              <h2 className="font-light tracking-[-0.04em] leading-[0.95] text-[46px] sm:text-[64px] lg:text-[74px] text-[#172E64]">
                Почему
                <br />
                AutoNotes
              </h2>
              <p className="mt-5 text-sm sm:text-base font-light text-[#172E64]/75 leading-relaxed max-w-sm">
                Честное сравнение с бумажным блокнотом в бардачке и таблицами Excel на смартфоне.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-md border border-[#172E64]/12 bg-[#F6F7FB] p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#172E64]/50 pb-4 border-b border-[#172E64]/10">
                      <span>01 / Блокнот</span>
                      <span>Старый метод</span>
                    </div>
                    <h3 className="mt-4 text-lg font-medium text-[#172E64]">Тетрадь в бардачке</h3>
                    <div className="mt-5 space-y-4">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs space-y-1">
                          <div className="font-mono text-[10px] uppercase text-[#172E64]/50">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-[#172E64]/75 leading-snug">
                            <X className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                            <span>{row.notebook}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#172E64]/10 font-mono text-[11px] text-[#172E64]/55">
                    Чеки выцветают, пробег забывается
                  </div>
                </div>

                <div className="rounded-md border border-[#172E64]/12 bg-[#F6F7FB] p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#172E64]/50 pb-4 border-b border-[#172E64]/10">
                      <span>02 / Excel</span>
                      <span>Ручной труд</span>
                    </div>
                    <h3 className="mt-4 text-lg font-medium text-[#172E64]">Таблицы со смартфона</h3>
                    <div className="mt-5 space-y-4">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs space-y-1">
                          <div className="font-mono text-[10px] uppercase text-[#172E64]/50">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-[#172E64]/75 leading-snug">
                            <X className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <span>{row.excel}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#172E64]/10 font-mono text-[11px] text-[#172E64]/55">
                    80% водителей бросают через 2 месяца
                  </div>
                </div>

                <div className="rounded-md bg-[#060A3D] text-white p-5 sm:p-6 flex flex-col justify-between shadow-[0_18px_40px_rgba(6,10,61,0.18)]">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#FF5A36] pb-4 border-b border-white/14">
                      <span>03 / AutoNotes</span>
                      <span className="text-emerald-300">Стандарт</span>
                    </div>
                    <h3 className="mt-4 text-lg font-medium text-white">AutoNotes & Иваныч</h3>
                    <div className="mt-5 space-y-4">
                      {BATTLE_COMPARISON.map((row) => (
                        <div key={row.metric} className="text-xs space-y-1">
                          <div className="font-mono text-[10px] uppercase text-white/45">
                            {row.metric}
                          </div>
                          <div className="flex items-start gap-2 text-white/95 leading-snug">
                            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{row.autonote}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/14">
                    <Link
                      to={ctaTarget}
                      className="flex h-11 w-full items-center justify-between rounded-md bg-[#FF5A36] px-4 text-xs font-semibold text-white hover:bg-[#FB441A] transition-colors"
                    >
                      <span>Выбрать AutoNotes</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            id="faq"
            className="scroll-mt-24 mt-24 sm:mt-32 pt-16 border-t border-[#172E64]/12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12"
          >
            <div className="lg:col-span-4">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF5A36]">
                Частые вопросы
              </div>
              <h2 className="mt-3 font-light tracking-[-0.04em] leading-[1.0] text-[38px] sm:text-[52px] text-[#172E64]">
                Ответы об AutoNotes и Иваныче
              </h2>
              <p className="mt-4 text-sm font-light text-[#172E64]/70">
                Остались вопросы? Напишите нам на{" "}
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
                      className="w-full py-5 sm:py-6 flex items-center justify-between gap-4 text-left group"
                    >
                      <span className="flex items-baseline gap-4 min-w-0">
                        <span className="font-mono text-xs text-[#FF5A36] shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-base sm:text-xl font-normal tracking-tight text-[#172E64] group-hover:text-[#060A3D]">
                          {item.q}
                        </span>
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#172E64]/20 text-[#172E64] transition-transform duration-200 ${
                          isOpen ? "rotate-45 bg-[#172E64] text-white" : "bg-transparent"
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="pb-6 pl-8 sm:pl-10 pr-4 text-sm sm:text-base font-light leading-relaxed text-[#172E64]/80">
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 06 / FULL-BLEED TWILIGHT HIGHWAY FOOTER (MADAR 2-CARD PORTAL)     */}
      {/* ================================================================= */}
      <footer id="contacts" className="relative overflow-hidden bg-[#04112E] text-white">
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/footer-bg-sm.webp" />
          <img
            src="/landing/footer-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        </picture>

        <div className="relative z-10 mx-auto max-w-[1480px] px-4 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <Link
              to={ctaTarget}
              className="group relative flex min-h-[240px] sm:min-h-[340px] flex-col justify-between rounded-md border border-white/15 bg-[#092149]/58 p-6 sm:p-9 backdrop-blur-md transition-colors hover:bg-[#0B2A5C]/72"
            >
              <div>
                <h2 className="font-light tracking-[-0.04em] leading-none text-4xl sm:text-6xl text-white">
                  {isAuthed ? "Мой гараж" : "Открыть гараж"}
                </h2>
                <p className="mt-4 text-sm font-light text-white/75 max-w-sm">
                  Запуск за 30 секунд. Иваныч сразу рассчитает регламент ТО по марке и пробегу,
                  подберёт OEM-запчасти и сохранит историю навсегда.
                </p>
              </div>
              <div className="flex items-center justify-between pt-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                  Бесплатный старт · PWA
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white transition-transform duration-200 group-hover:translate-x-1">
                  <ChevronRight className="h-5 w-5" />
                </span>
              </div>
            </Link>

            <Link
              to={isAuthed ? "/dashboard" : "/login"}
              className="group relative flex min-h-[240px] sm:min-h-[340px] flex-col justify-between rounded-md border border-white/15 bg-[#092149]/58 p-6 sm:p-9 backdrop-blur-md transition-colors hover:bg-[#0B2A5C]/72"
            >
              <div>
                <h2 className="font-light tracking-[-0.04em] leading-none text-4xl sm:text-6xl text-white">
                  {isAuthed ? "Личный кабинет" : "Войти в кабинет"}
                </h2>
                <p className="mt-4 text-sm font-light text-white/75 max-w-sm">
                  Бортовой журнал расходов, заказ-наряды PDF, выборочный экспорт запчастей без цен,
                  склад и сезонный контроль шин.
                </p>
              </div>
              <div className="flex items-center justify-between pt-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-white/65">
                  my.auto-notes.ru
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white transition-transform duration-200 group-hover:translate-x-1">
                  <ChevronRight className="h-5 w-5" />
                </span>
              </div>
            </Link>
          </div>

          <div className="my-10 sm:my-12 h-px w-full bg-white/18" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 flex flex-wrap items-center gap-3">
              <Link
                to={ctaTarget}
                className="inline-flex h-12 min-w-[168px] items-center justify-between gap-4 rounded-md bg-[#FF5A36] px-4 text-xs font-medium text-white hover:bg-[#FB441A] transition-colors"
              >
                <span>{isAuthed ? "Перейти в гараж" : "Начать бесплатно"}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthed ? "/dashboard" : "/login"}
                className="inline-flex h-12 min-w-[152px] items-center justify-between gap-4 rounded-md border border-white/20 bg-[#0A234E]/75 px-4 text-xs font-medium text-white hover:bg-[#0D2E66] transition-colors"
              >
                <span>{isAuthed ? "Кабинет" : "Вход в кабинет"}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm font-light text-white/80">
              <div>
                <a href="#capabilities" className="hover:text-white transition-colors">
                  Возможности и Иваныч
                </a>
              </div>
              <div>
                <a href="#brands" className="hover:text-white transition-colors">
                  Марки и регламенты ТО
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
                  Блокнот vs Excel
                </a>
              </div>
              <div>
                <a href="#faq" className="hover:text-white transition-colors">
                  Частые вопросы
                </a>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col md:items-end justify-between gap-4 text-xs text-white/65">
              <div className="flex items-center gap-2.5 text-white">
                <BrandLogo className="h-7 w-7" />
                <span className="font-bold tracking-wider uppercase text-sm">AutoNotes</span>
              </div>
              <div className="md:text-right leading-relaxed">
                Поддержка:{" "}
                <a
                  href="mailto:support@auto-notes.ru"
                  className="text-white underline decoration-white/35 underline-offset-4 hover:text-[#FF5A36] transition-colors"
                >
                  support@auto-notes.ru
                </a>
              </div>
              <div className="font-mono text-[11px] text-white/45">
                &copy; {new Date().getFullYear()} AutoNotes · Цифровой гараж
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
