interface FlickerTextProps {
  text: string
  active: boolean
  mode?: "chars" | "words"
  className?: string
}

/**
 * Deterministic staggered kinetic reveal inspired by Madar's title & editorial reveals
 * (chars mode wraps each word in whitespace-nowrap so individual letters NEVER break mid-word!).
 */
export function FlickerText({
  text,
  active,
  mode = "chars",
  className = "",
}: FlickerTextProps) {
  if (mode === "words") {
    const words = text.split(" ")
    return (
      <span className={className}>
        {words.map((word, idx) => {
          const delayMs = Math.min(950, idx * 28 + ((idx * 19) % 45))
          return (
            <span
              key={`${idx}-${word}`}
              className="inline-block transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none"
              style={{
                transitionDelay: active ? `${delayMs}ms` : "0ms",
                opacity: active ? 1 : 0.16,
                transform: active ? "translate3d(0,0,0)" : "translate3d(0,8px,0)",
              }}
            >
              {word}
              {idx < words.length - 1 ? "\u00A0" : ""}
            </span>
          )
        })}
      </span>
    )
  }

  const lines = text.split("\n")
  let charCounter = 0

  return (
    <span className={className}>
      {lines.map((line, lineIdx) => {
        const words = line.split(" ")
        return (
          <span key={lineIdx} className="block">
            {words.map((word, wIdx) => (
              <span key={`${lineIdx}-${wIdx}`} className="inline-block whitespace-nowrap">
                {Array.from(word).map((ch, idx) => {
                  const cIndex = charCounter++
                  const hash = ((cIndex * 37 + 13) % 11) * 42 + Math.min(340, cIndex * 18)
                  return (
                    <span
                      key={`${lineIdx}-${wIdx}-${idx}`}
                      className="inline-block transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none"
                      style={{
                        transitionDelay: active ? `${hash}ms` : "0ms",
                        opacity: active ? 1 : 0.12,
                        transform: active ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                      }}
                    >
                      {ch}
                    </span>
                  )
                })}
                {wIdx < words.length - 1 ? "\u00A0" : ""}
              </span>
            ))}
          </span>
        )
      })}
    </span>
  )
}
