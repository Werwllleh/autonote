import { useState, useMemo } from "react"
import type { Expense } from "@/api/expenses"
import { expensesApi } from "@/api/expenses"
import { isServiceCategoryLike } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FileText,
  Loader2,
  CheckSquare,
  Square,
  Calendar,
  Gauge,
  Wrench,
} from "lucide-react"

interface WorkOrderSummaryDialogProps {
  vehicleId: string
  expenses: Expense[]
  trigger?: React.ReactNode
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatAmount(amount: number) {
  return amount.toLocaleString("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  })
}

export function WorkOrderSummaryDialog({
  vehicleId,
  expenses,
  trigger,
}: WorkOrderSummaryDialogProps) {
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<string>("maintenance")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [hidePrices, setHidePrices] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const categories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string }>()
    for (const e of expenses) {
      map.set(e.category.slug, e.category)
    }
    return Array.from(map.values())
  }, [expenses])

  const filteredExpenses = useMemo(() => {
    if (scope === "all_service") {
      return expenses.filter((e) => isServiceCategoryLike(e.category))
    }
    if (scope === "all") {
      return expenses
    }
    return expenses.filter((e) => e.category.slug === scope)
  }, [expenses, scope])

  const syncSelectionForScope = (nextScope: string) => {
    const list =
      nextScope === "all_service"
        ? expenses.filter((e) => isServiceCategoryLike(e.category))
        : nextScope === "all"
          ? expenses
          : expenses.filter((e) => e.category.slug === nextScope)
    setSelectedIds(new Set(list.map((e) => e.id)))
  }

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen) {
      setError(null)
      const hasMaint = expenses.some((e) => e.category.slug === "maintenance")
      const hasService = expenses.some((e) => isServiceCategoryLike(e.category))
      const initialScope = hasMaint ? "maintenance" : hasService ? "all_service" : "all"
      setScope(initialScope)
      syncSelectionForScope(initialScope)
    }
  }

  const handleScopeChange = (nextScope: string) => {
    setScope(nextScope)
    syncSelectionForScope(nextScope)
  }

  const toggleExpense = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => {
    setSelectedIds(new Set(filteredExpenses.map((e) => e.id)))
  }

  const clearAll = () => {
    setSelectedIds(new Set())
  }

  const activeIds = useMemo(
    () => filteredExpenses.filter((e) => selectedIds.has(e.id)).map((e) => e.id),
    [filteredExpenses, selectedIds],
  )

  const handleDownload = async () => {
    if (activeIds.length === 0) return
    setLoading(true)
    setError(null)
    try {
      if (activeIds.length === 1) {
        await expensesApi.downloadWorkOrderPdf(activeIds[0], hidePrices)
      } else {
        const catObj = categories.find((c) => c.slug === scope)
        const title =
          scope === "maintenance"
            ? "СВОДНЫЙ ЗАКАЗ-НАРЯД ПО КАТЕГОРИИ «ТО»"
            : scope === "all_service"
              ? "СВОДНЫЙ ЗАКАЗ-НАРЯД ПО ОБСЛУЖИВАНИЮ"
              : catObj
                ? `СВОДНЫЙ ЗАКАЗ-НАРЯД: ${catObj.name.toUpperCase()}`
                : "СВОДНЫЙ ЗАКАЗ-НАРЯД"
        await expensesApi.downloadSummaryWorkOrderPdf({
          vehicleId,
          expenseIds: activeIds,
          hidePrices,
          title,
        })
      }
      setOpen(false)
    } catch {
      setError("Не удалось сформировать PDF заказ-наряда")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <FileText className="h-3.5 w-3.5" />
            <span>Заказ-наряд PDF</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Заказ-наряд по ТО в PDF</DialogTitle>
          <DialogDescription>
            Сформируйте заказ-наряд на один визит или сводный документ по категории ТО с детализацией работ и запчастей
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5">
          {/* Category Scope & Quick Select */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Select value={scope} onValueChange={handleScopeChange}>
              <SelectTrigger className="flex-1 h-9">
                <SelectValue placeholder="Выберите категорию" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="maintenance">Только категория «ТО»</SelectItem>
                <SelectItem value="all_service">Все сервисные (ТО, Ремонт, Сервис)</SelectItem>
                <SelectItem value="all">Все категории</SelectItem>
                {categories
                  .filter((c) => c.slug !== "maintenance")
                  .map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>
                      Категория «{c.name}»
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 flex-1 sm:flex-initial text-xs"
                onClick={selectAll}
                disabled={filteredExpenses.length === 0}
              >
                Все
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 flex-1 sm:flex-initial text-xs"
                onClick={clearAll}
                disabled={activeIds.length === 0}
              >
                Снять
              </Button>
            </div>
          </div>

          {/* Visits list */}
          <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredExpenses.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs sm:text-sm text-slate-400">
                В выбранной категории нет записей. Попробуйте переключить фильтр выше.
              </div>
            ) : (
              filteredExpenses.map((exp) => {
                const checked = selectedIds.has(exp.id)
                const partsCount = exp.parts?.length ?? 0
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => toggleExpense(exp.id)}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors ${
                      checked
                        ? "bg-slate-50/90 dark:bg-slate-800/40"
                        : "bg-white dark:bg-slate-900 opacity-70"
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      {checked ? (
                        <CheckSquare className="h-5 w-5 text-slate-950 dark:text-white" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-400" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {exp.description || exp.serviceInterval?.name || exp.category.name}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white shrink-0">
                          {formatAmount(exp.amount)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3" />
                          {formatDate(exp.date)}
                        </span>
                        {exp.mileage && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Gauge className="h-3 w-3" />
                            {exp.mileage.toLocaleString("ru-RU")} км
                          </span>
                        )}
                        {exp.serviceName && (
                          <span className="truncate">{exp.serviceName}</span>
                        )}
                        {partsCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="h-3 w-3" />
                            {partsCount} запч.
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {/* Options */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 select-none">
              <input
                type="checkbox"
                checked={hidePrices}
                onChange={(e) => setHidePrices(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Скрыть цены в документе</span>
            </label>
            <span className="font-mono text-slate-500">
              Выбрано записей: <strong className="text-slate-900 dark:text-white">{activeIds.length}</strong>
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <Button
            type="button"
            className="w-full"
            disabled={activeIds.length === 0 || loading}
            onClick={handleDownload}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Формирование PDF...</span>
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                <span>
                  {activeIds.length === 1
                    ? "Скачать заказ-наряд PDF"
                    : `Скачать сводный заказ-наряд (${activeIds.length})`}
                </span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
