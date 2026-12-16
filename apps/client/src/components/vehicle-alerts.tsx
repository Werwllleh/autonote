import { useMemo, useState } from "react"
import { AlertTriangle, ShieldAlert, Wrench, Shield, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExpenseDialog } from "@/components/expense-dialog"
import type { Expense } from "@/api/expenses"
import type { ServiceInterval } from "@/api/service-intervals"

interface VehicleAlertsProps {
  vehicleId: string
  currentMileage: number
  expenses: Expense[]
  serviceIntervals: ServiceInterval[]
}

interface AlertItem {
  id: string
  type: "service" | "insurance"
  title: string
  detail: string
  urgency: "critical" | "warning"
  serviceIntervalId?: string
  actionLabel: string
  categorySlug: "maintenance" | "insurance"
}

export function VehicleAlerts({
  vehicleId,
  currentMileage,
  expenses,
  serviceIntervals,
}: VehicleAlertsProps) {
  const [now] = useState(() => Date.now())
  const alerts = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = []

    for (const si of serviceIntervals) {
      const kmRemaining =
        si.intervalKm && si.lastServiceMileage !== null
          ? si.lastServiceMileage + si.intervalKm - currentMileage
          : null

      let daysRemaining: number | null = null
      let dueDateStr: string | null = null
      if (si.intervalMonths && si.lastServiceDate) {
        const next = new Date(si.lastServiceDate)
        next.setMonth(next.getMonth() + si.intervalMonths)
        daysRemaining = Math.ceil((next.getTime() - now) / (1000 * 60 * 60 * 24))
        dueDateStr = next.toLocaleDateString("ru-RU", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      }

      const isOverdueKm = kmRemaining !== null && kmRemaining <= 0
      const isOverdueDays = daysRemaining !== null && daysRemaining <= 0
      const isOverdue = isOverdueKm || isOverdueDays

      const warningKmThreshold = si.intervalKm
        ? Math.max(1000, Math.round(si.intervalKm * 0.1))
        : 1000
      const isWarningKm =
        !isOverdue && kmRemaining !== null && kmRemaining <= warningKmThreshold
      const isWarningDays =
        !isOverdue && daysRemaining !== null && daysRemaining <= 30

      if (isOverdue) {
        const reasons: string[] = []
        if (isOverdueKm && kmRemaining !== null) {
          reasons.push(`на ${Math.abs(kmRemaining).toLocaleString("ru-RU")} км`)
        }
        if (isOverdueDays && daysRemaining !== null) {
          reasons.push(`на ${Math.abs(daysRemaining)} дн.`)
        }
        list.push({
          id: `service-overdue-${si.id}`,
          type: "service",
          title: `ТО: ${si.name}`,
          detail: `Просрочено ${reasons.join(" и ")}`,
          urgency: "critical",
          serviceIntervalId: si.id,
          actionLabel: "Записать ТО",
          categorySlug: "maintenance",
        })
      } else if (isWarningKm || isWarningDays) {
        const remainingParts: string[] = []
        if (kmRemaining !== null && isWarningKm) {
          remainingParts.push(`${kmRemaining.toLocaleString("ru-RU")} км`)
        }
        if (daysRemaining !== null && isWarningDays) {
          remainingParts.push(
            `${daysRemaining} дн.${dueDateStr ? ` (до ${dueDateStr})` : ""}`,
          )
        }
        list.push({
          id: `service-warn-${si.id}`,
          type: "service",
          title: `ТО: ${si.name}`,
          detail: `Осталось ${remainingParts.join(" или ")}`,
          urgency: "warning",
          serviceIntervalId: si.id,
          actionLabel: "Записать ТО",
          categorySlug: "maintenance",
        })
      }
    }

    const insuranceExpenses = expenses
      .filter((e) => e.category.slug === "insurance" && e.dateTo)
      .sort((a, b) => new Date(b.dateTo!).getTime() - new Date(a.dateTo!).getTime())

    if (insuranceExpenses.length > 0) {
      const latest = insuranceExpenses[0]
      const expDate = new Date(latest.dateTo!)
      const daysRemaining = Math.ceil((expDate.getTime() - now) / (1000 * 60 * 60 * 24))
      const expDateStr = expDate.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })

      if (daysRemaining < 0) {
        list.push({
          id: `insurance-expired-${latest.id}`,
          type: "insurance",
          title: "Страховка истекла",
          detail: `Истекла ${Math.abs(daysRemaining)} дн. назад (${expDateStr})`,
          urgency: "critical",
          actionLabel: "Продлить",
          categorySlug: "insurance",
        })
      } else if (daysRemaining <= 30) {
        list.push({
          id: `insurance-expiring-${latest.id}`,
          type: "insurance",
          title: "Заканчивается страховка",
          detail: `Осталось ${daysRemaining} дн. (до ${expDateStr})`,
          urgency: daysRemaining <= 7 ? "critical" : "warning",
          actionLabel: "Продлить",
          categorySlug: "insurance",
        })
      }
    }

    return list.sort((a, b) =>
      a.urgency === b.urgency ? 0 : a.urgency === "critical" ? -1 : 1,
    )
  }, [currentMileage, expenses, serviceIntervals, now])

  if (alerts.length === 0) return null

  const hasCritical = alerts.some((a) => a.urgency === "critical")

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 shadow-2xs ${
        hasCritical
          ? "border-rose-300/80 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/20"
          : "border-amber-300/80 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/20"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              hasCritical
                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
            }`}
          >
            {hasCritical ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {hasCritical ? "Требуется внимание" : "Напоминания"}
          </span>
        </div>
        <Badge
          variant={hasCritical ? "destructive" : "secondary"}
          className={
            !hasCritical
              ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30 shrink-0"
              : "shrink-0"
          }
        >
          {alerts.length}
        </Badge>
      </div>

      <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5 first:pt-1 last:pb-0"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="mt-0.5 shrink-0">
                {alert.type === "service" ? (
                  <Wrench className="h-4 w-4 text-slate-500" />
                ) : (
                  <Shield className="h-4 w-4 text-blue-500" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {alert.title}
                  </p>
                  <span
                    className={`inline-flex items-center text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                      alert.urgency === "critical"
                        ? "text-rose-700 dark:text-rose-300 bg-rose-500/15"
                        : "text-amber-700 dark:text-amber-300 bg-amber-500/15"
                    }`}
                  >
                    {alert.urgency === "critical" ? "Просрочено" : "Скоро"}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {alert.detail}
                </p>
              </div>
            </div>

            <div className="flex justify-end shrink-0">
              <ExpenseDialog
                vehicleId={vehicleId}
                defaultCategorySlug={alert.categorySlug}
                defaultServiceIntervalId={alert.serviceIntervalId}
                trigger={
                  <Button
                    size="sm"
                    variant={alert.urgency === "critical" ? "destructive" : "outline"}
                    className="h-8 text-xs px-3 w-full sm:w-auto"
                  >
                    <span>{alert.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
