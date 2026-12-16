import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, step, inputMode, ...props }, ref) => {
    const resolvedInputMode =
      inputMode ??
      (type === "number"
        ? step && String(step) !== "1"
          ? "decimal"
          : "numeric"
        : undefined)

    return (
      <input
        type={type}
        step={step}
        inputMode={resolvedInputMode}
        className={cn(
          "flex h-10 w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2 text-sm text-slate-950 dark:text-slate-100 ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:focus-visible:ring-white/20 focus-visible:border-slate-400 dark:focus-visible:border-slate-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = "Input"

export { Input }
