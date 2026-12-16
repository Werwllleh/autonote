import { useMemo, useState, useRef } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { vehiclesApi } from "@/api/vehicles"
import { expensesApi } from "@/api/expenses"
import { useExpenses, useDeleteExpense } from "@/hooks/use-expenses"
import { useDeleteVehicle } from "@/hooks/use-vehicles"
import { useVehicleStats } from "@/hooks/use-stats"
import { useServiceIntervals } from "@/hooks/use-service-intervals"
import { useParts } from "@/hooks/use-parts"
import { useTires } from "@/hooks/use-tires"
import { useAuthStore } from "@/lib/auth-store"
import { isServiceCategoryLike } from "@/lib/utils"
import { ExpenseDialog } from "@/components/expense-dialog"
import { ExpenseDetailDialog } from "@/components/expense-detail-dialog"
import { ImportDialog } from "@/components/import-dialog"
import { EditVehicleDialog } from "@/components/edit-vehicle-dialog"
import { ShareReportDialog } from "@/components/share-report-dialog"
import { PartsInventory } from "@/components/parts-inventory"
import { ServiceIntervals } from "@/components/service-intervals"
import { TiresManager } from "@/components/tires-manager"
import { VehicleAlerts } from "@/components/vehicle-alerts"
import { IvanychWidget } from "@/components/ivanych-widget"
import { PdfReportDialog } from "@/components/pdf-report-dialog"
import { WorkOrderSummaryDialog } from "@/components/work-order-summary-dialog"
import { CategoryPieChart } from "@/components/charts/category-pie-chart"
import { MonthlyLineChart } from "@/components/charts/monthly-line-chart"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import {
  ArrowLeft,
  Gauge,
  Trash2,
  Calendar,
  Car,
  ChevronDown,
  ChevronRight,
  Download,
  Upload,
  Fuel,
  Pencil,
  Receipt,
  Search,
  ArrowUpDown,
  BarChart3,
  Wrench,
  Camera,
  Paperclip,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Droplets,
  Info,
  Package,
  Plus,
  Printer,
  Share2,
  FileText,
  Building2,
  Loader2,
  X,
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
    month: "short",
    year: "numeric",
  })
}

function formatMonthHeader(key: string) {
  const [y, m] = key.split("-")
  const d = new Date(Number(y), Number(m) - 1)
  return d.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
}

type SortField = "date" | "amount"
type SortDir = "asc" | "desc"
type VehicleTab = "expenses" | "maintenance" | "parts" | "analytics"

export function VehiclePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<VehicleTab>("expenses")
  const [catFilter, setCatFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [sortField, setSortField] = useState<SortField>("date")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(new Set())
  const [metaOpen, setMetaOpen] = useState(false)
  const [ivanychOpen, setIvanychOpen] = useState(false)
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null)
  const token = useAuthStore((s) => s.accessToken)

  const { data: vehicle, isLoading: vehicleLoading } = useQuery({
    queryKey: ["vehicles", id],
    queryFn: () => vehiclesApi.getOne(id!),
    enabled: !!id,
  })

  const { data: expenses = [], isLoading: expensesLoading } = useExpenses(id)
  const { data: serviceIntervals = [] } = useServiceIntervals(id)
  const { data: parts = [] } = useParts(id!)
  const { data: tireSets = [] } = useTires(id!)
  const { data: stats } = useVehicleStats(id!)
  const deleteVehicle = useDeleteVehicle()
  const deleteExpense = useDeleteExpense()
  const qc = useQueryClient()
  const photoRef = useRef<HTMLInputElement>(null)

  const isLoading = vehicleLoading || expensesLoading

  const categories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string }>()
    expenses.forEach((e) => map.set(e.category.slug, e.category))
    return Array.from(map.values())
  }, [expenses])

  const filtered = useMemo(() => {
    let list = expenses

    if (catFilter !== "all") {
      list = list.filter((e) => e.category.slug === catFilter)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (e) =>
          e.description?.toLowerCase().includes(q) ||
          e.category.name.toLowerCase().includes(q) ||
          e.serviceName?.toLowerCase().includes(q) ||
          e.serviceInterval?.name.toLowerCase().includes(q),
      )
    }

    list = [...list].sort((a, b) => {
      if (sortField === "amount") {
        return sortDir === "desc" ? b.amount - a.amount : a.amount - b.amount
      }
      const da = new Date(a.date).getTime()
      const db = new Date(b.date).getTime()
      return sortDir === "desc" ? db - da : da - db
    })

    return list
  }, [expenses, catFilter, search, sortField, sortDir])

  const groupedByMonth = useMemo(() => {
    const groups: { key: string; expenses: typeof filtered; total: number }[] = []
    const map = new Map<string, typeof filtered>()
    for (const e of filtered) {
      const key = e.date.slice(0, 7)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    }
    for (const [key, exps] of map) {
      groups.push({ key, expenses: exps, total: exps.reduce((s, e) => s + e.amount, 0) })
    }
    return groups
  }, [filtered])

  const totalFiltered = filtered.reduce((sum, e) => sum + e.amount, 0)

  const toggleMonth = (key: string) => {
    setCollapsedMonths((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleDeleteVehicle = () => {
    if (!confirm("Удалить автомобиль и все его расходы?")) return
    deleteVehicle.mutate(id!, { onSuccess: () => navigate("/dashboard") })
  }

  const handleExportCsv = () => {
    const url = `/api/expenses/export/csv?vehicleId=${id}`
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob())
      .then((blob) => {
        const u = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = u
        a.download = "expenses.csv"
        a.click()
        URL.revokeObjectURL(u)
      })
  }

  const handleQuickWorkOrder = async (expenseId: string) => {
    setDownloadingOrderId(expenseId)
    try {
      await expensesApi.downloadWorkOrderPdf(expenseId, false)
    } finally {
      setDownloadingOrderId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-400">
        Загрузка автомобиля...
      </div>
    )
  }

  if (!vehicle) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Автомобиль не найден
      </div>
    )
  }

  const hasMeta =
    vehicle.vin ||
    vehicle.licensePlate ||
    vehicle.registrationNumber ||
    vehicle.purchaseDate ||
    vehicle.purchasePrice ||
    vehicle.notes

  const monthChange =
    stats && stats.prevMonthTotal > 0
      ? Math.round(((stats.currentMonthTotal - stats.prevMonthTotal) / stats.prevMonthTotal) * 100)
      : null

  const vehicleTitle = `${vehicle.brand} ${vehicle.model} (${vehicle.year})`
  const hasFilters = catFilter !== "all" || search.trim().length > 0

  // Build dynamic KPI cards so grid stays visually balanced
  const kpiCards: {
    key: string
    label: string
    value: string
    sub?: React.ReactNode
    icon: React.ReactNode
    iconBg: string
  }[] = [
    {
      key: "total",
      label: "Всего потрачено",
      value: formatAmount(stats?.total ?? 0),
      icon: <Receipt className="h-3.5 w-3.5 sm:h-4 sm:w-4" />,
      iconBg: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400",
      sub:
        stats && stats.stockValue > 0 ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 font-mono">
            <span>Журнал: {formatAmount(stats.expensesTotal)}</span>
            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
              <Package className="h-3 w-3" />
              {formatAmount(stats.stockValue)}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">{expenses.length} записей</span>
        ),
    },
    {
      key: "month",
      label: "В этом месяце",
      value: formatAmount(stats?.currentMonthTotal ?? 0),
      icon: <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400",
      sub:
        monthChange !== null ? (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-semibold font-mono ${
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
          <span className="text-[11px] text-slate-400">Текущий месяц</span>
        ),
    },
  ]

  if (stats?.avgFuelCostPer100km != null) {
    kpiCards.push({
      key: "fuel",
      label: "Топливо / 100 км",
      value: formatAmount(stats.avgFuelCostPer100km),
      icon: <Fuel className="h-3.5 w-3.5 sm:h-4 sm:w-4" />,
      iconBg: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400",
      sub:
        stats.avgLitersPer100km != null ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
            <Droplets className="h-3 w-3 text-amber-500" />
            {stats.avgLitersPer100km} л / 100 км
          </span>
        ) : undefined,
    })
  }

  if (stats?.costPerKm != null) {
    kpiCards.push({
      key: "costPerKm",
      label: "Стоимость 1 км",
      value: `${stats.costPerKm.toFixed(1)} ₽`,
      icon: <Gauge className="h-3.5 w-3.5 sm:h-4 sm:w-4" />,
      iconBg: "bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400",
      sub: <span className="text-[11px] text-slate-400">С учётом всех затрат</span>,
    })
  }

  if (stats?.yearlyForecast != null && stats.yearlyForecast > 0) {
    kpiCards.push({
      key: "forecast",
      label: "Прогноз на год",
      value: formatAmount(stats.yearlyForecast),
      icon: <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />,
      iconBg: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400",
      sub: (
        <span className="text-[11px] text-slate-500 font-mono">
          ~{formatAmount(stats.monthlyAvg)} / мес.
        </span>
      ),
    })
  }

  const isOddKpi = kpiCards.length % 2 === 1

  const tabs: { id: VehicleTab; label: string; count?: number; icon: React.ReactNode }[] = [
    {
      id: "expenses",
      label: "Журнал",
      count: expenses.length,
      icon: <Receipt className="h-3.5 w-3.5" />,
    },
    {
      id: "maintenance",
      label: "ТО и шины",
      count: serviceIntervals.length + tireSets.length || undefined,
      icon: <Wrench className="h-3.5 w-3.5" />,
    },
    {
      id: "parts",
      label: "Склад",
      count: parts.length || undefined,
      icon: <Package className="h-3.5 w-3.5" />,
    },
    {
      id: "analytics",
      label: "Аналитика",
      icon: <BarChart3 className="h-3.5 w-3.5" />,
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 sm:pb-12">
      {/* Top Navigation & Actions */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>В гараж</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <ShareReportDialog
            vehicleId={vehicle.id}
            trigger={
              <Button variant="outline" size="sm" className="h-8.5 px-2.5 sm:px-3">
                <Share2 className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Поделиться</span>
              </Button>
            }
          />
          <EditVehicleDialog
            vehicle={vehicle}
            trigger={
              <Button
                variant="outline"
                size="icon"
                className="h-8.5 w-8.5"
                title="Редактировать автомобиль"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-500" />
              </Button>
            }
          />
          <Button
            variant="outline"
            size="icon"
            onClick={handleDeleteVehicle}
            className="h-8.5 w-8.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 hover:border-rose-200 text-slate-400"
            title="Удалить автомобиль"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Vehicle Hero Card */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-5">
          {/* Vehicle photo */}
          <div
            className="relative group h-20 w-20 sm:h-28 sm:w-36 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer"
            onClick={() => photoRef.current?.click()}
            title="Нажмите, чтобы изменить фото автомобиля"
          >
            {vehicle.photo ? (
              <img
                src={`/api${vehicle.photo}`}
                alt={`${vehicle.brand} ${vehicle.model}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <Car className="h-8 w-8 sm:h-11 sm:w-11 text-slate-300 dark:text-slate-600" />
            )}
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity text-white text-[11px] font-medium gap-1">
              <Camera className="h-4 w-4" />
              <span className="hidden sm:inline">Фото</span>
            </div>
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file && id) {
                  vehiclesApi.uploadPhoto(id, file).then(() => {
                    qc.invalidateQueries({ queryKey: ["vehicles", id] })
                  })
                }
                e.target.value = ""
              }}
            />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-2">
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight break-words">
              {vehicle.brand} {vehicle.model}
            </h1>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-300">
                <Calendar className="h-3 w-3 text-slate-400" />
                {vehicle.year} г.
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-300">
                <Gauge className="h-3 w-3 text-slate-400" />
                {vehicle.mileage.toLocaleString("ru-RU")} км
              </span>
              {vehicle.licensePlate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-950 border border-slate-800 dark:border-slate-400 font-mono text-xs font-bold tracking-wider text-slate-950 dark:text-white">
                  <span>{vehicle.licensePlate.toUpperCase()}</span>
                  <span className="text-[9px] font-normal border-l border-slate-400 pl-1 text-slate-500">
                    RUS
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Desktop CTA */}
          <div className="hidden sm:block shrink-0">
            <ExpenseDialog
              vehicleId={vehicle.id}
              trigger={
                <Button className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  <span>Добавить расход</span>
                </Button>
              }
            />
          </div>
        </div>

        {/* Collapsible Technical Passport */}
        {hasMeta && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
              onClick={() => setMetaOpen(!metaOpen)}
            >
              <Info className="h-3.5 w-3.5" />
              <span>Данные авто и документы</span>
              {metaOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            {metaOpen && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {vehicle.vin && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <span className="text-[11px] text-slate-400 block">VIN</span>
                    <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 select-all break-all">
                      {vehicle.vin}
                    </p>
                  </div>
                )}
                {vehicle.registrationNumber && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <span className="text-[11px] text-slate-400 block">СТС / ПТС</span>
                    <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 select-all break-all">
                      {vehicle.registrationNumber}
                    </p>
                  </div>
                )}
                {vehicle.purchaseDate && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <span className="text-[11px] text-slate-400 block">Дата покупки</span>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatDate(vehicle.purchaseDate)}
                    </p>
                  </div>
                )}
                {vehicle.purchasePrice && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <span className="text-[11px] text-slate-400 block">Цена покупки</span>
                    <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatAmount(vehicle.purchasePrice)}
                    </p>
                  </div>
                )}
                {vehicle.notes && (
                  <div className="sm:col-span-2 lg:col-span-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <span className="text-[11px] text-slate-400 block">Заметки</span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-line leading-relaxed">
                      {vehicle.notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Maintenance & Insurance Alerts */}
      <VehicleAlerts
        vehicleId={vehicle.id}
        currentMileage={vehicle.mileage}
        expenses={expenses}
        serviceIntervals={serviceIntervals}
      />

      {/* Balanced KPI Cards */}
      <div
        className={`grid grid-cols-2 gap-2.5 sm:gap-4 ${
          kpiCards.length >= 5
            ? "lg:grid-cols-5"
            : kpiCards.length === 4
              ? "lg:grid-cols-4"
              : kpiCards.length === 3
                ? "lg:grid-cols-3"
                : "lg:grid-cols-2"
        }`}
      >
        {kpiCards.map((card, idx) => {
          const isLastOrphanOnMobile = isOddKpi && idx === kpiCards.length - 1
          return (
            <div
              key={card.key}
              className={`rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-2xs ${
                isLastOrphanOnMobile ? "col-span-2 lg:col-span-1" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 truncate">{card.label}</span>
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  {card.icon}
                </div>
              </div>
              <div className="mt-2 text-lg sm:text-xl font-extrabold font-mono tracking-tight text-slate-950 dark:text-white truncate">
                {card.value}
              </div>
              {card.sub && <div className="mt-1 truncate">{card.sub}</div>}
            </div>
          )
        })}
      </div>

      {/* Segmented Section Tabs */}
      <div className="sticky top-[57px] z-30 -mx-3 px-3 sm:mx-0 sm:px-0 py-1.5 bg-[#F6F7F9]/95 dark:bg-slate-950/95 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Разделы автомобиля"
          className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-2xs"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold transition-all min-w-0 ${
                  active
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                <span className="shrink-0">{tab.icon}</span>
                <span className="truncate max-w-full">{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`hidden sm:inline-flex items-center justify-center rounded-full px-1.5 py-0 text-[10px] font-mono ${
                      active
                        ? "bg-white/20 text-white dark:bg-slate-950/15 dark:text-slate-950"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB 1: EXPENSES JOURNAL */}
      {activeTab === "expenses" && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-4">
          {/* Header & Tools */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <Receipt className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                  Бортовой журнал
                </h2>
                <p className="text-xs text-slate-500 font-mono">
                  {expenses.length} зап. • {formatAmount(stats?.expensesTotal ?? 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {expenses.length > 0 && (
                <WorkOrderSummaryDialog
                  vehicleId={vehicle.id}
                  expenses={expenses}
                  trigger={
                    <Button variant="outline" size="sm" className="h-8.5 px-2.5 text-xs">
                      <FileText className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                      <span>Заказ-наряд</span>
                    </Button>
                  }
                />
              )}
              <PdfReportDialog
                vehicle={vehicle}
                expenses={expenses}
                stats={stats}
                serviceIntervals={serviceIntervals}
                trigger={
                  <Button variant="outline" size="sm" className="h-8.5 px-2.5 text-xs">
                    <Printer className="h-3.5 w-3.5 text-slate-500" />
                    <span>Отчёт</span>
                  </Button>
                }
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                className="h-8.5 px-2.5 text-xs"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>CSV</span>
              </Button>
              <ImportDialog
                vehicleId={vehicle.id}
                trigger={
                  <Button variant="outline" size="sm" className="h-8.5 px-2.5 text-xs">
                    <Upload className="h-3.5 w-3.5 text-slate-500" />
                    <span>Импорт</span>
                  </Button>
                }
              />
            </div>
          </div>

          {/* Search & Filters */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Поиск по описанию, СТО, категории..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <Select value={catFilter} onValueChange={setCatFilter}>
                  <SelectTrigger className="h-9 sm:w-[170px] text-xs">
                    <SelectValue placeholder="Категория" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все категории</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={`${sortField}-${sortDir}`}
                  onValueChange={(v) => {
                    const [f, d] = v.split("-") as [SortField, SortDir]
                    setSortField(f)
                    setSortDir(d)
                  }}
                >
                  <SelectTrigger className="h-9 sm:w-[165px] text-xs">
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date-desc">Сначала новые</SelectItem>
                    <SelectItem value="date-asc">Сначала старые</SelectItem>
                    <SelectItem value="amount-desc">Дороже сверху</SelectItem>
                    <SelectItem value="amount-asc">Дешевле сверху</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {hasFilters && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  Найдено: <strong className="font-mono">{filtered.length}</strong> • Итого:{" "}
                  <strong className="font-mono text-slate-950 dark:text-white">
                    {formatAmount(totalFiltered)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter("all")
                    setSearch("")
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-950 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Сбросить
                </button>
              </div>
            )}
          </div>

          {/* Expenses Grouped by Month */}
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 px-4 text-center text-sm text-slate-500">
              {hasFilters
                ? "По выбранному фильтру записей не найдено."
                : "Расходов пока нет. Добавьте первую запись в бортовой журнал."}
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByMonth.map((group) => {
                const isCollapsed = collapsedMonths.has(group.key)
                return (
                  <div key={group.key} className="space-y-2">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors"
                      onClick={() => toggleMonth(group.key)}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isCollapsed ? (
                          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                        <span className="font-bold capitalize text-slate-900 dark:text-white text-sm truncate">
                          {formatMonthHeader(group.key)}
                        </span>
                        <span className="rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-mono text-slate-500 shrink-0">
                          {group.expenses.length}
                        </span>
                      </div>
                      <span className="font-bold font-mono text-sm text-slate-950 dark:text-white shrink-0">
                        {formatAmount(group.total)}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-2">
                        {group.expenses.map((expense) => {
                          const canWorkOrder =
                            isServiceCategoryLike(expense.category) ||
                            (expense.parts?.length ?? 0) > 0 ||
                            (expense.laborCost != null && expense.laborCost > 0)
                          const partsSum = expense.parts?.reduce(
                            (s, p) => s + p.quantity * p.price,
                            0,
                          )

                          return (
                            <div
                              key={expense.id}
                              className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-2"
                            >
                              <ExpenseDetailDialog expense={expense}>
                                <div className="cursor-pointer space-y-1.5">
                                  {/* Row 1: Category + Badges | Amount */}
                                  <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                      <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                                        {expense.category.name}
                                      </span>
                                      {expense.serviceInterval && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                                          <Wrench className="h-2.5 w-2.5" />
                                          <span className="truncate max-w-[140px]">
                                            {expense.serviceInterval.name}
                                          </span>
                                        </span>
                                      )}
                                      {expense.receiptPhoto && (
                                        <span
                                          title="Чек прикреплён"
                                          className="inline-flex items-center text-emerald-600"
                                        >
                                          <Paperclip className="h-3.5 w-3.5" />
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-extrabold font-mono text-sm sm:text-base text-slate-950 dark:text-white shrink-0">
                                      {formatAmount(expense.amount)}
                                    </span>
                                  </div>

                                  {/* Row 2: Description & Service Name */}
                                  {(expense.description || expense.serviceName) && (
                                    <div className="space-y-0.5">
                                      {expense.description && (
                                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-snug line-clamp-2">
                                          {expense.description}
                                        </p>
                                      )}
                                      {expense.serviceName && (
                                        <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                                          <Building2 className="h-3 w-3 shrink-0" />
                                          <span className="truncate">{expense.serviceName}</span>
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </ExpenseDetailDialog>

                              {/* Row 3: Metadata | Actions */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-500">
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-3 w-3 text-slate-400" />
                                    {formatDate(expense.date)}
                                  </span>
                                  {expense.mileage && (
                                    <span className="inline-flex items-center gap-1">
                                      <Gauge className="h-3 w-3 text-slate-400" />
                                      {expense.mileage.toLocaleString("ru-RU")} км
                                    </span>
                                  )}
                                  {expense.liters && expense.pricePerLiter && (
                                    <span className="inline-flex items-center gap-1">
                                      <Fuel className="h-3 w-3 text-amber-500" />
                                      {expense.liters} л × {expense.pricePerLiter} ₽
                                    </span>
                                  )}
                                  {partsSum != null && partsSum > 0 && (
                                    <span className="inline-flex items-center gap-1">
                                      <Wrench className="h-3 w-3 text-slate-400" />
                                      запч. {formatAmount(partsSum)}
                                      {expense.laborCost
                                        ? ` · раб. ${formatAmount(expense.laborCost)}`
                                        : ""}
                                    </span>
                                  )}
                                  {!expense.parts?.length && expense.laborCost && (
                                    <span className="inline-flex items-center gap-1">
                                      <Wrench className="h-3 w-3 text-slate-400" />
                                      работа {formatAmount(expense.laborCost)}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0 ml-auto">
                                  {canWorkOrder && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7.5 px-2 text-xs text-slate-600 dark:text-slate-300"
                                      title="Скачать заказ-наряд PDF"
                                      disabled={downloadingOrderId === expense.id}
                                      onClick={() => handleQuickWorkOrder(expense.id)}
                                    >
                                      {downloadingOrderId === expense.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <FileText className="h-3.5 w-3.5" />
                                      )}
                                      <span className="hidden sm:inline">ЗН PDF</span>
                                    </Button>
                                  )}
                                  <ExpenseDialog
                                    vehicleId={vehicle.id}
                                    expense={expense}
                                    trigger={
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7.5 w-7.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                        title="Редактировать"
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                    }
                                  />
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7.5 w-7.5 text-slate-400 hover:text-rose-600"
                                    title="Удалить"
                                    onClick={() => {
                                      if (confirm("Удалить расход?")) {
                                        deleteExpense.mutate(expense.id)
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MAINTENANCE & TIRES */}
      {activeTab === "maintenance" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs">
            <ServiceIntervals vehicleId={vehicle.id} currentMileage={vehicle.mileage} />
          </div>
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs">
            <TiresManager vehicleId={vehicle.id} currentMileage={vehicle.mileage} defaultOpen />
          </div>
        </div>
      )}

      {/* TAB 3: PARTS INVENTORY */}
      {activeTab === "parts" && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs">
          <PartsInventory
            vehicleId={vehicle.id}
            vehicleTitle={vehicleTitle}
            currentMileage={vehicle.mileage}
            defaultOpen
          />
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {activeTab === "analytics" && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400">
              <BarChart3 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                Аналитика расходов
              </h2>
              <p className="text-xs text-slate-500">Структура по категориям и динамика по месяцам</p>
            </div>
          </div>

          {stats && Object.keys(stats.byCategory).length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  По категориям
                </h3>
                <CategoryPieChart data={stats.byCategory} />
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Динамика по месяцам
                </h3>
                <MonthlyLineChart data={stats.byMonth} />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center text-sm text-slate-500">
              Недостаточно данных для графиков. Добавьте несколько расходов.
            </div>
          )}
        </div>
      )}

      {/* Unified Mobile Bottom Action Bar (zero overlap between Add Expense & Ivanych!) */}
      <div className="fixed bottom-3 inset-x-3 z-40 flex items-center gap-2 sm:hidden">
        <ExpenseDialog
          vehicleId={vehicle.id}
          trigger={
            <Button className="flex-1 h-12 rounded-2xl shadow-lg text-sm font-bold">
              <Plus className="h-4.5 w-4.5" />
              <span>Добавить расход</span>
            </Button>
          }
        />
        <button
          type="button"
          onClick={() => setIvanychOpen(true)}
          aria-label="Открыть чат с Иванычем"
          className="relative flex h-12 shrink-0 items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-1.5 pr-3 shadow-lg active:scale-95 transition-transform"
        >
          <div className="relative h-9 w-9 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100">
            <img
              src="/avatars/ivanych.webp"
              alt="Иваныч"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="text-xs font-bold text-slate-900 dark:text-white">Иваныч</span>
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
        </button>
      </div>

      {/* Ivanych AI Assistant (desktop floating button + mobile controlled via bottom bar) */}
      <IvanychWidget
        vehicle={vehicle}
        open={ivanychOpen}
        onOpenChange={setIvanychOpen}
        hideMobileFab
      />
    </div>
  )
}
