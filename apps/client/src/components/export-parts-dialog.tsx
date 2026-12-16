import { useState, useMemo } from "react"
import type { Part } from "@/api/parts"
import { partsApi } from "@/api/parts"
import { downloadBlob } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  FileDown,
  Copy,
  Check,
  Share2,
  FileText,
  FileSpreadsheet,
  Search,
  Minus,
  Plus,
  Loader2,
  CheckSquare,
  Square,
} from "lucide-react"

interface ExportPartsDialogProps {
  vehicleId: string
  vehicleTitle?: string
  parts: Part[]
  trigger?: React.ReactNode
}

interface GroupedExportPart {
  key: string
  name: string
  article: string | null
  maxQty: number
  location: string | null
}

export function ExportPartsDialog({
  vehicleId,
  vehicleTitle,
  parts,
  trigger,
}: ExportPartsDialogProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [includeLocation, setIncludeLocation] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [copied, setCopied] = useState(false)
  const [busyFormat, setBusyFormat] = useState<"pdf" | "xlsx" | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Group identical name + article batches (prices are intentionally excluded)
  const grouped = useMemo<GroupedExportPart[]>(() => {
    const map = new Map<string, GroupedExportPart>()
    for (const p of parts) {
      if (p.quantity <= 0) continue
      const normArticle = p.article?.trim().toUpperCase() || ""
      const key = `${normArticle}:::${p.name.trim().toLowerCase()}`
      const existing = map.get(key)
      if (existing) {
        existing.maxQty += p.quantity
        if (!existing.location && p.location) existing.location = p.location
      } else {
        map.set(key, {
          key,
          name: p.name.trim(),
          article: normArticle || null,
          maxQty: p.quantity,
          location: p.location?.trim() || null,
        })
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "ru"))
  }, [parts])

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen) {
      setSearch("")
      setError(null)
      setCopied(false)
      setSelectedKeys(new Set(grouped.map((g) => g.key)))
      const initialQty: Record<string, number> = {}
      for (const g of grouped) initialQty[g.key] = g.maxQty
      setQuantities(initialQty)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return grouped
    return grouped.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.article && item.article.toLowerCase().includes(q)),
    )
  }, [grouped, search])

  const selectedItems = useMemo(() => {
    return grouped
      .filter((g) => selectedKeys.has(g.key))
      .map((g) => ({
        name: g.name,
        article: g.article || undefined,
        quantity: Math.max(1, quantities[g.key] ?? g.maxQty),
        location: g.location || undefined,
      }))
  }, [grouped, selectedKeys, quantities])

  const toggleItem = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const selectAllVisible = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      for (const item of filtered) next.add(item.key)
      return next
    })
  }

  const clearSelection = () => {
    setSelectedKeys(new Set())
  }

  const adjustQty = (key: string, delta: number, maxQty: number) => {
    setQuantities((prev) => {
      const current = prev[key] ?? maxQty
      const next = Math.max(1, current + delta)
      return { ...prev, [key]: next }
    })
  }

  const buildPlainText = () => {
    const header = vehicleTitle
      ? `Список запчастей — ${vehicleTitle}`
      : "Список запчастей"
    const lines = selectedItems.map((item, idx) => {
      const articlePart = item.article ? ` — ${item.article}` : ""
      const locPart = includeLocation && item.location ? ` (${item.location})` : ""
      return `${idx + 1}. ${item.name}${articlePart} — ${item.quantity} шт.${locPart}`
    })
    return `${header}\n${lines.join("\n")}`
  }

  const handleCopyText = async () => {
    if (selectedItems.length === 0) return
    setError(null)
    try {
      await navigator.clipboard.writeText(buildPlainText())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError("Не удалось скопировать в буфер обмена")
    }
  }

  const handleShareText = async () => {
    if (selectedItems.length === 0 || !navigator.share) return
    setError(null)
    try {
      await navigator.share({
        title: vehicleTitle ? `Запчасти — ${vehicleTitle}` : "Список запчастей",
        text: buildPlainText(),
      })
    } catch {
      // User cancelled share sheet
    }
  }

  const handleExportCsv = () => {
    if (selectedItems.length === 0) return
    setError(null)
    const BOM = "\uFEFF"
    const header = includeLocation
      ? "Название;Артикул;Количество;Место хранения\n"
      : "Название;Артикул;Количество\n"
    const escape = (v: string) => v.replace(/;/g, ",").replace(/\r?\n/g, " ")
    const rows = selectedItems.map((item) => {
      const cols = [escape(item.name), escape(item.article || ""), String(item.quantity)]
      if (includeLocation) cols.push(escape(item.location || ""))
      return cols.join(";")
    })
    const blob = new Blob([BOM + header + rows.join("\n")], {
      type: "text/csv;charset=utf-8",
    })
    const date = new Date().toISOString().slice(0, 10)
    downloadBlob(blob, `parts_${date}.csv`)
  }

  const handleExportPdf = async () => {
    if (selectedItems.length === 0) return
    setError(null)
    setBusyFormat("pdf")
    try {
      await partsApi.exportPdf({
        vehicleId,
        items: selectedItems,
        includeLocation,
      })
    } catch {
      setError("Не удалось сформировать PDF")
    } finally {
      setBusyFormat(null)
    }
  }

  const handleExportXlsx = async () => {
    if (selectedItems.length === 0) return
    setError(null)
    setBusyFormat("xlsx")
    try {
      await partsApi.exportXlsx({
        vehicleId,
        items: selectedItems,
        includeLocation,
      })
    } catch {
      setError("Не удалось сформировать Excel-файл")
    } finally {
      setBusyFormat(null)
    }
  }

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function"

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" disabled={grouped.length === 0}>
            <FileDown className="h-3.5 w-3.5" />
            <span>Выгрузить</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Выгрузка списка запчастей</DialogTitle>
          <DialogDescription>
            Выберите нужные позиции — формат: Название, Артикул, Количество (строго без цены)
          </DialogDescription>
        </DialogHeader>

        {grouped.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            На складе нет запчастей в наличии для выгрузки.
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Search & quick select bar */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Поиск по названию или артикулу..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1 sm:flex-initial text-xs"
                  onClick={selectAllVisible}
                >
                  Выбрать все
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 flex-1 sm:flex-initial text-xs"
                  onClick={clearSelection}
                >
                  Снять
                </Button>
              </div>
            </div>

            {/* Selectable items list */}
            <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  По запросу ничего не найдено
                </div>
              ) : (
                filtered.map((item) => {
                  const checked = selectedKeys.has(item.key)
                  const qty = quantities[item.key] ?? item.maxQty

                  return (
                    <div
                      key={item.key}
                      className={`flex items-center gap-2.5 px-3 py-2.5 transition-colors ${
                        checked
                          ? "bg-slate-50/90 dark:bg-slate-800/40"
                          : "bg-white dark:bg-slate-900 opacity-70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item.key)}
                        className="shrink-0 text-slate-700 dark:text-slate-200 hover:text-slate-950"
                        aria-label={checked ? "Снять выбор" : "Выбрать позицию"}
                      >
                        {checked ? (
                          <CheckSquare className="h-5 w-5 text-slate-950 dark:text-white" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-400" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleItem(item.key)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-mono">{item.article || "Без артикула"}</span>
                          {item.location && (
                            <span className="truncate">• {item.location}</span>
                          )}
                        </div>
                      </button>

                      {/* Quantity stepper */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!checked || qty <= 1}
                          onClick={() => adjustQty(item.key, -1, item.maxQty)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                          aria-label="Уменьшить количество"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={!checked}
                          onClick={() => adjustQty(item.key, 1, item.maxQty)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                          aria-label="Увеличить количество"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer options */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={includeLocation}
                  onChange={(e) => setIncludeLocation(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Указать место хранения</span>
              </label>

              <span className="font-mono text-slate-500">
                Выбрано: <strong className="text-slate-900 dark:text-white">{selectedItems.length}</strong> из {grouped.length}
              </span>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            {/* Format action buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={selectedItems.length === 0}
                onClick={handleCopyText}
                className="w-full"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Копировать текст</span>
                  </>
                )}
              </Button>

              {canShare ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={selectedItems.length === 0}
                  onClick={handleShareText}
                  className="w-full"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Поделиться</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={selectedItems.length === 0}
                  onClick={handleExportCsv}
                  className="w-full"
                >
                  <FileDown className="h-4 w-4" />
                  <span>Скачать CSV</span>
                </Button>
              )}

              <Button
                type="button"
                variant="default"
                disabled={selectedItems.length === 0 || busyFormat !== null}
                onClick={handleExportPdf}
                className="w-full"
              >
                {busyFormat === "pdf" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                <span>Скачать PDF</span>
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={selectedItems.length === 0 || busyFormat !== null}
                onClick={handleExportXlsx}
                className="w-full"
              >
                {busyFormat === "xlsx" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4" />
                )}
                <span>Excel (.xlsx)</span>
              </Button>

              {canShare && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={selectedItems.length === 0}
                  onClick={handleExportCsv}
                  className="col-span-2 text-xs text-slate-500"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Также скачать CSV</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
