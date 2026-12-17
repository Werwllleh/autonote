import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"

interface MadarHeaderProps {
  isAuthed: boolean
  isLightSurface: boolean
}

const NAV_LINKS = [
  { href: "#capabilities", num: "01", label: "Возможности и Иваныч" },
  { href: "#brands", num: "02", label: "100+ марок и регламенты" },
  { href: "#figures", num: "03", label: "Ключевые цифры" },
  { href: "#cases", num: "04", label: "Реальные кейсы экономии" },
  { href: "#battle", num: "05", label: "Сравнение: Блокнот vs Excel" },
  { href: "#faq", num: "06", label: "Частые вопросы (FAQ)" },
]

export function MadarHeader({ isAuthed, isLightSurface }: MadarHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const progressBarRef = useRef<HTMLDivElement>(null)

  // Ultra-lightweight scroll progress hairline (DOM ref transform only — zero React re-renders)
  useEffect(() => {
    let rafId = 0
    const updateProgress = () => {
      rafId = 0
      const el = progressBarRef.current
      if (!el) return
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
      el.style.transform = `scaleX(${ratio})`
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress)
      }
    }

    updateProgress()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const dockSurface = isLightSurface
    ? "bg-[#E2E6F0]/78 border-[#172E64]/12 text-[#060A3D] shadow-[0_8px_24px_rgba(6,10,61,0.08)]"
    : "bg-[#172458]/62 border-white/10 text-white shadow-[0_8px_28px_rgba(2,5,24,0.35)]"

  const dividerColor = isLightSurface ? "border-[#172E64]/15" : "border-white/14"

  return (
    <header className="fixed top-4 left-4 right-4 sm:top-5 sm:left-6 sm:right-auto z-50 pointer-events-none">
      <div className="pointer-events-auto flex items-stretch gap-2 max-w-full">
        {/* Madar signature left modular dock: [ Logo + Brand | Menu ] with hairline scroll progress */}
        <div
          className={`relative flex items-center overflow-hidden rounded-[3px] border backdrop-blur-xl transition-colors duration-300 ${dockSurface}`}
        >
          <a
            href="#top"
            className="flex items-center gap-2.5 px-3 sm:px-4 h-11 sm:h-12 shrink-0"
          >
            <BrandLogo className="h-7 w-7" />
            <span className="text-xs sm:text-sm font-bold tracking-[0.06em] uppercase whitespace-nowrap">
              AutoNotes
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            className={`flex h-11 sm:h-12 w-11 sm:w-12 items-center justify-center border-l transition-colors ${dividerColor} ${
              isLightSurface ? "hover:bg-[#172E64]/8" : "hover:bg-white/10"
            }`}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {/* GPU-composited scroll progress hairline */}
          <div
            ref={progressBarRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-[#FF5A36]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        {/* Madar signature coral-orange primary CTA block */}
        <Link
          to={isAuthed ? "/dashboard" : "/register"}
          className="group relative flex h-11 sm:h-12 min-w-[126px] sm:min-w-[196px] flex-1 sm:flex-none items-center justify-between gap-2 rounded-[3px] bg-[#FF5A36] px-3.5 sm:px-4 text-xs sm:text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(255,90,54,0.28)] transition-colors hover:bg-[#FB441A] active:scale-[0.98]"
        >
          <span className="whitespace-nowrap">
            {isAuthed ? "В гараж" : "Открыть гараж"}
          </span>
          <ChevronDown className="h-3.5 w-3.5 -rotate-90 transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
        </Link>
      </div>

      {/* Dropdown Navigation Panel */}
      {menuOpen && (
        <nav
          aria-label="Навигация по разделам"
          className="pointer-events-auto mt-2.5 w-full sm:w-[360px] rounded-[3px] border border-white/12 bg-[#0A1444]/92 p-5 text-white shadow-[0_24px_60px_rgba(2,5,24,0.65)] backdrop-blur-2xl"
        >
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5 font-mono text-[10px] uppercase tracking-widest text-white/50">
            <span>Навигация AutoNotes</span>
            <span className="text-emerald-400">AI LIVE</span>
          </div>
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-white/85 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[#FF5A36]">{item.num}</span>
                    <span>{item.label}</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-white/40" />
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
            <Link
              to={isAuthed ? "/dashboard" : "/login"}
              onClick={() => setMenuOpen(false)}
              className="flex h-10 items-center justify-center rounded-md border border-white/20 bg-white/5 text-xs font-medium text-white hover:bg-white/12 transition-colors"
            >
              {isAuthed ? "Кабинет" : "Войти"}
            </Link>
            <Link
              to={isAuthed ? "/dashboard" : "/register"}
              onClick={() => setMenuOpen(false)}
              className="flex h-10 items-center justify-center rounded-md bg-[#FF5A36] text-xs font-medium text-white hover:bg-[#FB441A] transition-colors"
            >
              {isAuthed ? "Мой гараж" : "Регистрация"}
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
