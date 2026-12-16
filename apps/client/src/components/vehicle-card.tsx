import { Link } from "react-router-dom"
import type { Vehicle } from "@/api/vehicles"
import { Car, ArrowUpRight, Gauge } from "lucide-react"

interface Props {
  vehicle: Vehicle
  costPerKm?: number | null
  view: "grid" | "list"
}

export function VehicleCard({ vehicle, costPerKm, view }: Props) {
  const photo = vehicle.photo ? `/api${vehicle.photo}` : null

  if (view === "list") {
    return (
      <Link to={`/vehicles/${vehicle.id}`} className="group block">
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200/80 dark:border-slate-700">
            {photo ? (
              <img src={photo} alt="" className="h-full w-full object-cover" />
            ) : (
              <Car className="h-5 w-5 text-slate-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-slate-950 dark:text-white truncate text-sm sm:text-base">
              {vehicle.brand} {vehicle.model}
            </p>
            <p className="text-xs font-mono text-slate-500 mt-0.5">{vehicle.year} г.в.</p>
          </div>
          {costPerKm != null && costPerKm > 0 && (
            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-400 shrink-0">
              {costPerKm.toFixed(1)} ₽/км
            </span>
          )}
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-slate-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-950 transition-colors shrink-0">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link to={`/vehicles/${vehicle.id}`} className="group block h-full">
      <div className="h-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md flex flex-col justify-between">
        <div>
          {photo ? (
            <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden mb-3.5 relative bg-slate-100 dark:bg-slate-800">
              <img
                src={photo}
                alt={`${vehicle.brand} ${vehicle.model}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute top-2.5 right-2.5 rounded-full bg-slate-950/75 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-mono text-white font-semibold">
                {vehicle.year}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Car className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                {vehicle.year}
              </span>
            </div>
          )}

          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {vehicle.brand}
          </div>
          <h3 className="text-lg font-extrabold text-slate-950 dark:text-white tracking-tight mt-0.5 line-clamp-1">
            {vehicle.model}
          </h3>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-mono">
              <Gauge className="h-3.5 w-3.5 text-slate-400" />
              {vehicle.mileage > 0
                ? `${vehicle.mileage.toLocaleString("ru-RU")} км`
                : "Пробег не указан"}
            </span>
            {vehicle.licensePlate && (
              <span className="inline-flex items-center rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                {vehicle.licensePlate.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-400">Стоимость 1 км</div>
            <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
              {costPerKm != null && costPerKm > 0 ? `~${costPerKm.toFixed(1)} ₽` : "—"}
            </div>
          </div>

          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors group-hover:bg-slate-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-950 shrink-0">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
      </div>
    </Link>
  )
}
