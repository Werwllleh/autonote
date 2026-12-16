import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function extractFilenameFromHeader(
  headerValue: string | undefined,
  fallback: string,
): string {
  if (!headerValue) return fallback
  const match = headerValue.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i)
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1].replace(/"/g, "").trim())
    } catch {
      return match[1].replace(/"/g, "").trim()
    }
  }
  return fallback
}

export function isServiceCategoryLike(category?: { slug: string; name: string } | null): boolean {
  if (!category) return false
  const slug = category.slug.toLowerCase()
  if (slug === "fuel" || slug === "insurance" || slug === "fines" || slug === "parking" || slug === "wash") {
    return false
  }
  return (
    ["maintenance", "repair", "service", "шиномонтаж"].includes(slug) ||
    /(^|[\s(/.,-])то($|[\s)/.,-])|сервис|ремонт|шин|масл|тюнинг|установк/i.test(category.name)
  )
}
