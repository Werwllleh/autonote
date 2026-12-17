import { useState, useRef, useEffect } from "react"
import { ExternalLink, Send } from "lucide-react"

interface DemoMessage {
  sender: "user" | "ivanych"
  text: string
  link?: string
  linkText?: string
}

const INITIAL_MESSAGES: DemoMessage[] = [
  {
    sender: "ivanych",
    text: "Здорово! Я Иваныч, твой персональный AI-механик. Слежу за регламентом, одометром и складом авто. Спроси про запчасти или напиши свежий расход!",
  },
  {
    sender: "user",
    text: "Иваныч, нужны передние тормозные колодки на KIA Rio 1.6. Что взять качественное?",
  },
  {
    sender: "ivanych",
    text: "Держи проверенный вариант: Sangsin Brake SP1399 — отличные корейские колодки, не скрипят и берегут диск. Либо оригинал Hyundai/Kia 58101-4LA00.",
    link: "https://www.autodoc.ru/man/5315/part/sp1399",
    linkText: "Sangsin SP1399 на Autodoc.ru",
  },
]

export function IvanychTerminal() {
  const [demoInput, setDemoInput] = useState("")
  const [messages, setMessages] = useState<DemoMessage[]>(INITIAL_MESSAGES)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      })
    }
  }, [messages])

  const appendDemo = (userText: string, reply: string, link?: string, linkText?: string) => {
    setMessages((prev) => [
      ...prev,
      { sender: "user", text: userText },
      { sender: "ivanych", text: reply, link, linkText },
    ])
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const query = demoInput.trim()
    if (!query) return
    setDemoInput("")

    const lower = query.toLowerCase()
    if (lower.includes("масло") || lower.includes("то")) {
      appendDemo(
        query,
        "По регламенту 1.6 Gamma рекомендую масло 5W-30 ACEA A5/B5 (3.3 л). До замены осталось 600 км. Масляный фильтр Mann W81180 уже есть на твоём складе в гараже!",
        "https://www.autodoc.ru/man/4/part/w81180",
        "Mann W81180 на Autodoc.ru"
      )
      return
    }
    if (lower.includes("свеч")) {
      appendDemo(
        query,
        "Свечи по регламенту меняются каждые 30 000 км. Проверенный комплект — иридиевые NGK LZKR6B-10E (арт. 1578).",
        "https://www.autodoc.ru/man/15/part/1578",
        "Свечи NGK 1578 на Autodoc.ru"
      )
      return
    }
    if (lower.includes("заправ") || lower.includes("руб") || lower.includes("бенз")) {
      appendDemo(
        query,
        "Расход зафиксирован: Топливо АИ-95, средний расход пересчитан (7.4 л / 100 км). Одометр обновлён в бортовом журнале!"
      )
      return
    }
    appendDemo(query, "Принял в работу! Зафиксировал в бортовом журнале и учёл в регламенте твоего авто.")
  }

  return (
    <div className="border border-white/12 bg-[#070E3B]/75 backdrop-blur-xl p-4 sm:p-5 shadow-[0_20px_50px_rgba(2,5,24,0.45)]">
      {/* Terminal header */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/avatars/ivanych.webp"
            alt="Иваныч"
            width={32}
            height={32}
            loading="lazy"
            className="h-8 w-8 rounded-full object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">AI-механик Иваныч</div>
            <div className="font-mono text-[10px] text-white/55 truncate">KIA Rio III 1.6 · 159 400 км</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          LIVE DEMO
        </span>
      </div>

      {/* Fixed-height scroll feed (zero layout shift) */}
      <div
        ref={scrollRef}
        className="h-[210px] sm:h-[245px] overflow-y-auto [scrollbar-gutter:stable] pr-1.5 space-y-2.5"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-[3px] px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                msg.sender === "user"
                  ? "bg-[#FF5A36] text-white font-medium"
                  : "bg-[#12225D]/90 text-white/90 border border-white/10 space-y-1.5"
              }`}
            >
              <p>{msg.text}</p>
              {msg.link && (
                <a
                  href={msg.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline decoration-sky-400/40"
                >
                  <span>{msg.linkText || "Открыть на Autodoc.ru"}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick preset pills */}
      <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() =>
            appendDemo(
              "Иваныч, какое масло залить в мотор?",
              "Для мотора 1.6 Gamma заливай 5W-30 ACEA A5/B5 (3.3 л). Отличный выбор — Лукойл Genesis Armortech HK или ZIC X9 FE.",
              "https://www.autodoc.ru",
              "Масла 5W-30 на Autodoc"
            )
          }
          className="rounded-md border border-white/12 bg-white/6 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/12 hover:text-white transition-colors"
        >
          Какое масло лить?
        </button>
        <button
          type="button"
          onClick={() =>
            appendDemo(
              "Заправил 42 л АИ-95 на 2400 ₽, пробег 159 400",
              "Зафиксировал: 42 л на 2 400 ₽ (57.14 ₽/л). Одометр обновлён: 159 400 км. Средний расход: 7.4 л / 100 км."
            )
          }
          className="rounded-md border border-white/12 bg-white/6 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/12 hover:text-white transition-colors"
        >
          Заправил 42 л АИ-95
        </button>
        <button
          type="button"
          onClick={() =>
            appendDemo(
              "Подскажи артикул свечей зажигания",
              "Оригинал Hyundai/Kia 18846-10060 либо иридиевые NGK 1578 (LZKR6B-10E). Ссылка на Автодок готова.",
              "https://www.autodoc.ru/man/15/part/1578",
              "NGK 1578 на Autodoc"
            )
          }
          className="rounded-md border border-white/12 bg-white/6 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/12 hover:text-white transition-colors"
        >
          Артикул свечей
        </button>
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={demoInput}
          onChange={(e) => setDemoInput(e.target.value)}
          placeholder="Напишите Иванычу: «Заправился на 2500р»..."
          className="flex-1 min-w-0 rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-sky-400/70"
        />
        <button
          type="submit"
          aria-label="Отправить сообщение Иванычу"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF5A36] text-white hover:bg-[#FB441A] transition-colors"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  )
}
