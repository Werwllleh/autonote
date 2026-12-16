import { useState, type FormEvent } from "react"
import {
  useServiceIntervals,
  useCreateServiceInterval,
  useUpdateServiceInterval,
  useDeleteServiceInterval,
} from "@/hooks/use-service-intervals"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Trash2, Timer, Receipt, Check } from "lucide-react"
import { ExpenseDialog } from "@/components/expense-dialog"

interface Props {
  vehicleId: string
  currentMileage: number
}

export function ServiceIntervals({ vehicleId, currentMileage }: Props) {
  const { data: intervals = [] } = useServiceIntervals(vehicleId)
  const [now] = useState(() => Date.now())

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
            <Timer className="h-4.5 w-4.5" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white truncate">
              Регламент ТО
            </h2>
            {intervals.length > 0 && (
              <Badge variant="secondary" className="font-mono text-xs shrink-0">
                {intervals.length}
              </Badge>
            )}
          </div>
        </div>
        <AddIntervalDialog vehicleId={vehicleId} currentMileage={currentMileage} />
      </div>

      {intervals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-8 px-4 text-center text-sm text-slate-500">
          Нет запланированных ТО. Добавьте интервалы замены масла, фильтров и расходников.
        </div>
      ) : (
        <div className="space-y-2.5">
          {intervals.map((si) => {
            const remaining =
              si.intervalKm && si.lastServiceMileage !== null
                ? si.lastServiceMileage + si.intervalKm - currentMileage
                : null

            const nextDate =
              si.intervalMonths && si.lastServiceDate
                ? (() => {
                    const d = new Date(si.lastServiceDate)
                    d.setMonth(d.getMonth() + si.intervalMonths)
                    return d
                  })()
                : null

            const isOverdueKm = remaining !== null && remaining <= 0
            const isOverdueDate = nextDate !== null && nextDate.getTime() < now
            const isWarningKm =
              remaining !== null &&
              !isOverdueKm &&
              si.intervalKm &&
              remaining <= si.intervalKm * 0.1
            const isWarningDate =
              nextDate !== null &&
              !isOverdueDate &&
              nextDate.getTime() - now < 30 * 24 * 60 * 60 * 1000

            const isOverdue = isOverdueKm || isOverdueDate
            const isWarning = !isOverdue && (isWarningKm || isWarningDate)

            return (
              <div
                key={si.id}
                className={`rounded-xl border p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOverdue
                    ? "border-rose-200 dark:border-rose-900/80 bg-rose-50/40 dark:bg-rose-950/15"
                    : isWarning
                      ? "border-amber-200 dark:border-amber-900/80 bg-amber-50/40 dark:bg-amber-950/15"
                      : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold text-sm text-slate-950 dark:text-white leading-snug">
                    {si.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono">
                    {si.intervalKm && (
                      <span
                        className={
                          isOverdueKm
                            ? "text-rose-600 dark:text-rose-400 font-semibold"
                            : isWarningKm
                              ? "text-amber-600 dark:text-amber-400 font-semibold"
                              : ""
                        }
                      >
                        {remaining !== null
                          ? remaining > 0
                            ? `через ${remaining.toLocaleString("ru-RU")} км`
                            : `просрочено на ${Math.abs(remaining).toLocaleString("ru-RU")} км`
                          : `каждые ${si.intervalKm.toLocaleString("ru-RU")} км`}
                      </span>
                    )}
                    {nextDate && (
                      <span
                        className={
                          isOverdueDate
                            ? "text-rose-600 dark:text-rose-400 font-semibold"
                            : isWarningDate
                              ? "text-amber-600 dark:text-amber-400 font-semibold"
                              : ""
                        }
                      >
                        {isOverdueDate
                          ? `просрочено с ${nextDate.toLocaleDateString("ru-RU")}`
                          : `до ${nextDate.toLocaleDateString("ru-RU")}`}
                      </span>
                    )}
                    {si.lastServiceMileage !== null && (
                      <span>посл.: {si.lastServiceMileage.toLocaleString("ru-RU")} км</span>
                    )}
                  </div>
                </div>

                <IntervalActions
                  vehicleId={vehicleId}
                  interval={si}
                  currentMileage={currentMileage}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function IntervalActions({
  vehicleId,
  interval,
  currentMileage,
}: {
  vehicleId: string
  interval: {
    id: string
    name: string
    intervalKm: number | null
    intervalMonths: number | null
    lastServiceDate: string | null
    lastServiceMileage: number | null
  }
  currentMileage: number
}) {
  const del = useDeleteServiceInterval()
  const update = useUpdateServiceInterval()

  return (
    <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800/80">
      <ExpenseDialog
        vehicleId={vehicleId}
        defaultCategorySlug="maintenance"
        defaultServiceIntervalId={interval.id}
        trigger={
          <Button variant="outline" size="sm" className="h-8 text-xs px-2.5">
            <Receipt className="h-3.5 w-3.5" />
            <span>Записать ТО</span>
          </Button>
        }
      />
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
        title="Отметить выполненным без расхода"
        onClick={() => {
          if (
            confirm(
              `Отметить «${interval.name}» выполненным на текущем пробеге (${currentMileage.toLocaleString("ru-RU")} км)?`,
            )
          ) {
            update.mutate({
              id: interval.id,
              lastServiceDate: new Date().toISOString(),
              lastServiceMileage: currentMileage,
            })
          }
        }}
      >
        <Check className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-slate-400 hover:text-rose-600"
        title="Удалить интервал"
        onClick={() => {
          if (confirm(`Удалить регламент «${interval.name}»?`)) del.mutate(interval.id)
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

function AddIntervalDialog({
  vehicleId,
  currentMileage,
}: {
  vehicleId: string
  currentMileage: number
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [intervalKm, setIntervalKm] = useState("")
  const [intervalMonths, setIntervalMonths] = useState("")
  const [lastMileage, setLastMileage] = useState("")
  const [lastDate, setLastDate] = useState("")
  const create = useCreateServiceInterval()

  const reset = () => {
    setName("")
    setIntervalKm("")
    setIntervalMonths("")
    setLastMileage("")
    setLastDate("")
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(
      {
        name,
        vehicleId,
        intervalKm: intervalKm ? Number(intervalKm) : undefined,
        intervalMonths: intervalMonths ? Number(intervalMonths) : undefined,
        lastServiceMileage: lastMileage ? Number(lastMileage) : currentMileage,
        lastServiceDate: lastDate || new Date().toISOString().slice(0, 10),
      },
      {
        onSuccess: () => {
          setOpen(false)
          reset()
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" />
          <span>Добавить</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новый интервал ТО</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Название</Label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Замена масла ДВС"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Интервал (км)</Label>
              <Input
                type="number"
                min={1}
                value={intervalKm}
                onChange={(e) => setIntervalKm(e.target.value)}
                placeholder="10000"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Интервал (мес.)</Label>
              <Input
                type="number"
                min={1}
                value={intervalMonths}
                onChange={(e) => setIntervalMonths(e.target.value)}
                placeholder="12"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Посл. пробег</Label>
              <Input
                type="number"
                min={0}
                value={lastMileage}
                onChange={(e) => setLastMileage(e.target.value)}
                placeholder={String(currentMileage)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Посл. дата</Label>
              <Input
                type="date"
                value={lastDate}
                onChange={(e) => setLastDate(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending ? "Создание..." : "Создать"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
