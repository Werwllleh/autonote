import { cn } from "@/lib/utils"

interface BrandLogoProps {
  className?: string
  alt?: string
}

export function BrandLogo({ className, alt = "AutoNotes" }: BrandLogoProps) {
  return (
    <img
      src="/logo.svg?v=3"
      alt={alt}
      className={cn("h-8 w-8 shrink-0 rounded-[22%] overflow-hidden object-cover shadow-2xs", className)}
    />
  )
}
