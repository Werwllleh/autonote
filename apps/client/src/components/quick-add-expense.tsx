import { useState } from "react"
import type { Vehicle } from "@/api/vehicles"
import { ExpenseDialog } from "@/components/expense-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Car, ChevronDown } from "lucide-react"

interface Props {
  vehicles: Vehicle[]
}

export function QuickAddExpense({ vehicles }: Props) {
  const [selectedId, setSelectedId] = useState<string>(vehicles[0]?.id ?? "")
  const [pickerOpen, setPickerOpen] = useState(false)

  // Single vehicle — just render ExpenseDialog
  if (vehicles.length === 1) {
    return (
      <ExpenseDialog
        vehicleId={vehicles[0].id}
        trigger={
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4" />
            <span>Расход</span>
          </Button>
        }
      />
    )
  }

  const selected = vehicles.find((v) => v.id === selectedId) ?? vehicles[0]

  return (
    <div className="flex items-center gap-1.5">
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="max-w-[155px] px-2.5">
            <Car className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate text-xs">
              {selected ? `${selected.brand} ${selected.model}` : "Авто"}
            </span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Выберите автомобиль</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {vehicles.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  v.id === selected?.id
                    ? "border-slate-950 dark:border-white bg-slate-50 dark:bg-slate-800 font-semibold"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
                onClick={() => {
                  setSelectedId(v.id)
                  setPickerOpen(false)
                }}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {v.photo ? (
                    <img src={`/api${v.photo}`} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Car className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">
                    {v.brand} {v.model}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">{v.year}</p>
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <ExpenseDialog
        vehicleId={selected?.id ?? ""}
        trigger={
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4" />
            <span>Расход</span>
          </Button>
        }
      />
    </div>
  )
}
