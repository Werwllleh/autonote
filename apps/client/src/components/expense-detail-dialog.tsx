import { useState } from "react"
import type { Expense } from "@/api/expenses"
import { expensesApi } from "@/api/expenses"
import { isServiceCategoryLike } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Calendar,
  Gauge,
  Fuel,
  Wrench,
  Shield,
  Droplets,
  Paperclip,
  Building2,
  FileText,
  Loader2,
} from "lucide-react"

function formatAmount(amount: number) {
  return amount.toLocaleString("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  })
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

interface ExpenseDetailDialogProps {
  expense: Expense
  children: React.ReactNode
}

export function ExpenseDetailDialog({ expense, children }: ExpenseDetailDialogProps) {
  const [open, setOpen] = useState(false)
  const [pdfLoading, setPdfLoading] = useState<"full" | "noprice" | null>(null)

  const isFuel = expense.category.slug === "fuel"
  const isInsurance = expense.category.slug === "insurance"
  const canGenerateWorkOrder =
    isServiceCategoryLike(expense.category) ||
    (expense.parts?.length ?? 0) > 0 ||
    (expense.laborCost != null && expense.laborCost > 0)

  const partsSum = expense.parts?.reduce((s, p) => s + p.quantity * p.price, 0) ?? 0

  const handleDownloadWorkOrder = async (hidePrices: boolean) => {
    setPdfLoading(hidePrices ? "noprice" : "full")
    try {
      await expensesApi.downloadWorkOrderPdf(expense.id, hidePrices)
    } finally {
      setPdfLoading(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{expense.category.name}</Badge>
            <span className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-slate-950 dark:text-white">
              {formatAmount(expense.amount)}
            </span>
          </div>
          <DialogTitle className="sr-only">Детали расхода</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Basic info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
              <span>{formatDate(expense.date)}</span>
            </div>
            {expense.mileage && (
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Gauge className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{expense.mileage.toLocaleString("ru-RU")} км</span>
              </div>
            )}
            {expense.serviceName && (
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-sans font-medium sm:col-span-2 bg-slate-100/80 dark:bg-slate-800/70 rounded-xl px-3 py-2">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span className="truncate">СТО / Исполнитель: {expense.serviceName}</span>
              </div>
            )}
            {expense.serviceInterval && (
              <div className="flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300 font-sans font-medium sm:col-span-2 bg-blue-50 dark:bg-blue-950/40 rounded-xl px-3 py-2 border border-blue-200/80 dark:border-blue-800">
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span>Регламент ТО: {expense.serviceInterval.name}</span>
              </div>
            )}
          </div>

          {expense.description && (
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
              {expense.description}
            </p>
          )}

          {/* Fuel details */}
          {isFuel && expense.liters && expense.pricePerLiter && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Fuel className="h-3.5 w-3.5 text-amber-500" />
                  Топливо
                </h4>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 p-3.5 space-y-2 text-xs font-mono">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1 font-sans">
                      <Droplets className="h-3.5 w-3.5" />
                      Объём
                    </span>
                    <span>{expense.liters} л</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 font-sans">Цена за литр</span>
                    <span>{expense.pricePerLiter.toFixed(2)} ₽</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 font-sans">Полная стоимость</span>
                    <span>{formatAmount(expense.liters * expense.pricePerLiter)}</span>
                  </div>
                  {expense.bonuses != null && expense.bonuses > 0 && (
                    <>
                      <div className="flex justify-between gap-2 text-emerald-600">
                        <span className="font-sans">Бонусы</span>
                        <span>−{formatAmount(expense.bonuses)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between gap-2 font-bold">
                        <span className="font-sans">Итого</span>
                        <span>{formatAmount(expense.amount)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Parts & Labor details */}
          {((expense.parts?.length ?? 0) > 0 ||
            (expense.laborCost != null && expense.laborCost > 0)) && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-slate-400" />
                  Состав работ и запчастей
                </h4>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 p-3.5 space-y-2.5 text-xs">
                  {expense.parts && expense.parts.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Запчасти
                      </span>
                      {expense.parts.map((part, i) => (
                        <div key={i} className="flex items-start justify-between gap-2">
                          <span className="text-slate-700 dark:text-slate-300 min-w-0">
                            {part.name}
                            {part.article && (
                              <span className="font-mono text-[11px] ml-1.5 text-slate-400">
                                ({part.article})
                              </span>
                            )}
                            {part.quantity > 1 && (
                              <span className="font-mono ml-1 text-slate-500">
                                × {part.quantity}
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-mono font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(part.quantity * part.price)}
                          </span>
                        </div>
                      ))}
                      {expense.parts.length > 1 && (
                        <div className="flex justify-between font-bold pt-1.5 border-t border-slate-200 dark:border-slate-700">
                          <span className="text-slate-500">Запчасти итого</span>
                          <span className="font-mono">{formatAmount(partsSum)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {expense.laborCost != null && expense.laborCost > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Работа</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {formatAmount(expense.laborCost)}
                      </span>
                    </div>
                  )}
                  {expense.parts &&
                    expense.parts.length > 0 &&
                    expense.laborCost != null &&
                    expense.laborCost > 0 && (
                      <>
                        <Separator />
                        <div className="flex justify-between font-extrabold text-sm">
                          <span>Итого</span>
                          <span className="font-mono">{formatAmount(expense.amount)}</span>
                        </div>
                      </>
                    )}
                </div>
              </div>
            </>
          )}

          {/* Work Order PDF Export */}
          {canGenerateWorkOrder && (
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button
                type="button"
                variant="default"
                size="sm"
                className="flex-1"
                disabled={pdfLoading !== null}
                onClick={() => handleDownloadWorkOrder(false)}
              >
                {pdfLoading === "full" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                <span>Заказ-наряд PDF</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pdfLoading !== null}
                onClick={() => handleDownloadWorkOrder(true)}
              >
                {pdfLoading === "noprice" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                <span>PDF без цен</span>
              </Button>
            </div>
          )}

          {/* Insurance details */}
          {isInsurance && (expense.dateFrom || expense.dateTo) && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-blue-500" />
                  Полис
                </h4>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 p-3.5 space-y-2 text-xs font-mono">
                  {expense.dateFrom && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-sans">Начало</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {formatDate(expense.dateFrom)}
                      </span>
                    </div>
                  )}
                  {expense.dateTo && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-sans">Окончание</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {formatDate(expense.dateTo)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Receipt photo */}
          {expense.receiptPhoto && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-emerald-500" />
                  Прикреплённый чек / заказ-наряд
                </h4>
                <a
                  href={expense.receiptPhoto}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="p-2 flex items-center justify-center bg-black/5 dark:bg-white/5">
                    <img
                      src={expense.receiptPhoto}
                      alt="Чек"
                      className="max-h-64 rounded-lg object-contain"
                    />
                  </div>
                  <div className="p-2 text-center text-xs text-slate-600 dark:text-slate-300 font-medium border-t border-slate-200 dark:border-slate-800">
                    Открыть фото в полном размере ↗
                  </div>
                </a>
              </div>
            </>
          )}

          {/* Meta */}
          <div className="text-[11px] text-slate-400 pt-1">
            Создано: {formatDate(expense.createdAt)}
            {expense.updatedAt !== expense.createdAt && (
              <> · Обновлено: {formatDate(expense.updatedAt)}</>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
