import { useMemo } from "react"
import { Link } from "react-router-dom"
import { useVehicles } from "@/hooks/use-vehicles"
import { useExpenses } from "@/hooks/use-expenses"
import { useOverallStats } from "@/hooks/use-stats"
import { useReminders, useRecentExpenses } from "@/hooks/use-reminders"
import { useMe } from "@/hooks/use-auth"
import { VehicleCard } from "@/components/vehicle-card"
import { AddVehicleDialog } from "@/components/add-vehicle-dialog"
import { QuickAddExpense } from "@/components/quick-add-expense"
import {
  Car,
  Receipt,
  AlertTriangle,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Fuel,
  Wrench,
  Wallet,
  TrendingUp,
  Package,
  Sparkles,
  ChevronRight,
} from "lucide-react"

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
  })
}

function formatAmount(amount: number) {
  return amount.toLocaleString("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  })
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 6) return "Доброй ночи"
  if (h < 12) return "Доброе утро"
  if (h < 18) return "Добрый день"
  return "Добрый вечер"
}

export function DashboardPage() {
  const { data: vehicles = [], isLoading: vehiclesLoading } = useVehicles()
  const { data: expenses = [], isLoading: expensesLoading } = useExpenses()
  const { data: stats } = useOverallStats()
  const { data: reminders = [] } = useReminders()
  const { data: recentExpenses = [] } = useRecentExpenses(5)
  const { data: user } = useMe()

  const isLoading = vehiclesLoading || expensesLoading

  const vehicleStats = useMemo(() => {
    const map = new Map<string, { total: number; maxMileage: number; byCat: Map<string, number> }>()
    for (const exp of expenses) {
      let entry = map.get(exp.vehicleId)
      if (!entry) {
        entry = { total: 0, maxMileage: 0, byCat: new Map() }
        map.set(exp.vehicleId, entry)
      }
      entry.total += exp.amount
      if (exp.mileage && exp.mileage > entry.maxMileage) {
        entry.maxMileage = exp.mileage
      }
      entry.byCat.set(
        exp.category.name,
        (entry.byCat.get(exp.category.name) || 0) + exp.amount,
      )
    }
    return map
  }, [expenses])

  const sorted = useMemo(() => {
    return [...vehicles].sort((a, b) => {
      const totalA = vehicleStats.get(a.id)?.total || 0
      const totalB = vehicleStats.get(b.id)?.total || 0
      return totalB - totalA
    })
  }, [vehicles, vehicleStats])

  const getCostPerKm = (vehicleId: string, initialMileage: number) => {
    const s = vehicleStats.get(vehicleId)
    if (!s || !s.maxMileage) return null
    const driven = s.maxMileage - initialMileage
    return driven > 0 ? Math.round((s.total / driven) * 100) / 100 : null
  }

  const monthChange =
    stats && stats.prevMonthTotal > 0
      ? Math.round(((stats.currentMonthTotal - stats.prevMonthTotal) / stats.prevMonthTotal) * 100)
      : null

  // Empty state
  if (!isLoading && vehicles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 sm:py-20 text-center space-y-6 max-w-xl mx-auto px-2">
        <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <Car className="h-8 w-8 sm:h-10 sm:w-10 text-slate-700 dark:text-slate-300" />
        </div>

        <div className="space-y-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            {getGreeting()}
            {user?.name ? `, ${user.name}` : ""}!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            В вашем гараже пока нет автомобилей. Добавьте первый, чтобы вести бортовой журнал,
            регламент ТО, склад запчастей и заказ-наряды.
          </p>
        </div>

        <div className="flex flex-col items-center gap-5 pt-1 w-full">
          <AddVehicleDialog />

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 pt-1">
            <div className="flex items-center gap-1.5">
              <Fuel className="h-3.5 w-3.5 text-amber-500" />
              <span>Топливо и расход</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              <span>ТО и запчасти</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-emerald-600" />
              <span>Заказ-наряды PDF</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const firstVehicle = sorted[0]

  return (
    <div className="space-y-5 sm:space-y-7 pb-10">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {getGreeting()}
            {user?.name ? `, ${user.name}` : ""}
          </p>
          <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              Мой гараж
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              {vehicles.length}{" "}
              {vehicles.length === 1 ? "авто" : vehicles.length < 5 ? "автомобиля" : "автомобилей"}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {vehicles.length > 0 && <QuickAddExpense vehicles={vehicles} />}
          <AddVehicleDialog />
        </div>
      </div>

      {/* Critical Reminders Banner */}
      {reminders.length > 0 && (
        <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/25 p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
                Требует внимания по регламенту
              </div>
              <div className="divide-y divide-amber-200/70 dark:divide-amber-900/60">
                {reminders.map((r, i) => (
                  <Link
                    key={i}
                    to={`/vehicles/${r.vehicleId}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-3 py-1.5 first:pt-0 last:pb-0 text-xs sm:text-sm hover:opacity-80 transition-opacity"
                  >
                    <span
                      className={
                        r.urgency === "critical"
                          ? "text-rose-600 dark:text-rose-400 font-semibold"
                          : "text-slate-800 dark:text-slate-200 font-medium"
                      }
                    >
                      {r.title}
                    </span>
                    <span className="text-[11px] font-medium text-amber-800 dark:text-amber-400 shrink-0">
                      {r.vehicleName} →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vehicles Grid — Always First for Fast Access */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Автомобили
          </h2>
          <span className="text-xs text-slate-400 font-mono">{sorted.length} шт.</span>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 py-12 text-center text-sm text-slate-400">
            Загрузка гаража...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                costPerKm={getCostPerKm(v.id, v.initialMileage)}
                view="grid"
              />
            ))}
          </div>
        )}
      </section>

      {/* Compact Telemetry Stats Grid */}
      {stats && stats.count > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Сводка расходов
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {/* Total Spent */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-medium">
                <span className="truncate">Всего потрачено</span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Wallet className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-950 dark:text-white mt-2 truncate">
                {formatAmount(stats.total)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span>{stats.count} зап.</span>
                {stats.stockValue > 0 && (
                  <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium">
                    <Package className="h-3 w-3" />
                    {formatAmount(stats.stockValue)}
                  </span>
                )}
              </div>
            </div>

            {/* Current Month */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-medium">
                <span className="truncate">В этом месяце</span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                  <Calendar className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-950 dark:text-white mt-2 truncate">
                {formatAmount(stats.currentMonthTotal)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1.5 truncate">
                {monthChange !== null ? (
                  <span
                    className={`inline-flex items-center gap-0.5 font-semibold ${
                      monthChange > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {monthChange > 0 ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {Math.abs(monthChange)}% к прошл. мес.
                  </span>
                ) : (
                  "Первый месяц учёта"
                )}
              </div>
            </div>

            {/* Average Monthly */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-medium">
                <span className="truncate">Среднее / мес.</span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-950 dark:text-white mt-2 truncate">
                {formatAmount(
                  Object.keys(stats.byMonth).length > 0
                    ? stats.total / Object.keys(stats.byMonth).length
                    : 0,
                )}
              </div>
              <div className="text-[11px] text-slate-500 mt-1.5 truncate">
                За {Object.keys(stats.byMonth).length || 1} мес.
              </div>
            </div>

            {/* Vehicles count */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-medium">
                <span className="truncate">В гараже</span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                  <Car className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-950 dark:text-white mt-2">
                {vehicles.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1.5 truncate">
                {reminders.length > 0
                  ? `${reminders.length} напоминаний`
                  : "Регламент в норме"}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recent Expenses List */}
      {recentExpenses.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Последние расходы
          </h2>

          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-2xs overflow-hidden">
            {recentExpenses.map((e) => (
              <Link
                key={e.id}
                to={`/vehicles/${e.vehicleId}`}
                className="group flex items-center justify-between gap-3 px-3.5 py-3 sm:px-5 sm:py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex shrink-0 items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {e.category.name}
                    </span>
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {e.description || `${e.vehicle.brand} ${e.vehicle.model}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{formatDate(e.date)}</span>
                    <span>•</span>
                    <span className="truncate">
                      {e.vehicle.brand} {e.vehicle.model}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold font-mono text-slate-950 dark:text-white">
                    {formatAmount(e.amount)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Compact Ivanych Helper Banner */}
      {firstVehicle && (
        <Link
          to={`/vehicles/${firstVehicle.id}`}
          className="group block rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
        >
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <img
                src="/avatars/ivanych.webp"
                alt="Иваныч"
                className="h-12 w-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                onError={(e) => {
                  ;(e.currentTarget as HTMLElement).style.display = "none"
                }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-механик Иваныч</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                Откройте карточку автомобиля, чтобы задать вопрос по регламенту ТО, подобрать OEM-артикулы или внести расход голосом/текстом.
              </p>
            </div>

            <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white shrink-0 transition-colors" />
          </div>
        </Link>
      )}
    </div>
  )
}
