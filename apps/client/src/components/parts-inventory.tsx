import { useState, useMemo, type FormEvent } from "react"
import { useParts, useCreatePart, useUpdatePart, useDeletePart } from "@/hooks/use-parts"
import { PartDetailDialog } from "@/components/part-detail-dialog"
import { InstallPartDialog } from "@/components/install-part-dialog"
import { ExportPartsDialog } from "@/components/export-parts-dialog"
import type { Part } from "@/api/parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  ChevronDown,
  ChevronRight,
  Search,
  MapPin,
  FileDown,
} from "lucide-react"

interface PartsInventoryProps {
  vehicleId: string
  vehicleTitle?: string
  currentMileage?: number
  defaultOpen?: boolean
}

function PartFormDialog({
  vehicleId,
  part,
  allParts,
  trigger,
}: {
  vehicleId: string
  part?: Part
  allParts: Part[]
  trigger: React.ReactNode
}) {
  const isEdit = !!part
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [article, setArticle] = useState("")
  const [location, setLocation] = useState("")
  const [quantity, setQuantity] = useState("")
  const [price, setPrice] = useState("")

  const create = useCreatePart()
  const update = useUpdatePart()

  const existingMatch = useMemo(() => {
    if (isEdit || !article.trim()) return null
    const upper = article.trim()
    return allParts.find((p) => p.article && p.article === upper) || null
  }, [article, allParts, isEdit])

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen && part) {
      setName(part.name)
      setArticle(part.article || "")
      setLocation(part.location || "")
      setQuantity(String(part.quantity))
      setPrice(String(part.price))
    }
    if (isOpen && !part) {
      setName("")
      setArticle("")
      setLocation("")
      setQuantity("")
      setPrice("")
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const onSuccess = () => setOpen(false)
    const finalName = name.trim() || (existingMatch ? existingMatch.name : "")

    if (isEdit) {
      update.mutate(
        {
          id: part.id,
          vehicleId,
          name,
          article: article || undefined,
          location: location || undefined,
          quantity: Number(quantity),
          price: Number(price),
        },
        { onSuccess },
      )
    } else {
      create.mutate(
        {
          name: finalName,
          article: article || undefined,
          location: location || undefined,
          quantity: Number(quantity),
          price: Number(price),
          vehicleId,
        },
        { onSuccess },
      )
    }
  }

  const isPending = create.isPending || update.isPending
  const canSubmit = isEdit
    ? !!(name && quantity)
    : existingMatch
      ? !!(quantity && price)
      : !!(name && quantity && price)

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Редактировать запчасть" : "Добавить запчасть"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset disabled={isPending} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Артикул</Label>
              <Input
                value={article}
                onChange={(e) => setArticle(e.target.value.toUpperCase())}
                placeholder="OC 384"
                className="uppercase font-mono"
              />
              {!isEdit && existingMatch && (
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs">
                  <span className="text-slate-500">Есть на складе: </span>
                  <span className="font-semibold">{existingMatch.name}</span>
                  <span className="text-slate-500"> ({existingMatch.quantity} шт.)</span>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Название</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={existingMatch ? existingMatch.name : "Масляный фильтр"}
              />
              {existingMatch && !name && (
                <p className="text-[11px] text-slate-500">
                  Совпадение по артикулу: {existingMatch.name}.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Где лежит</Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Гараж, полка 2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Количество</Label>
                <Input
                  required
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="1"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Цена за шт. (₽)</Label>
                <Input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450"
                />
              </div>
            </div>
          </fieldset>
          <Button type="submit" className="w-full" disabled={isPending || !canSubmit}>
            {isPending ? "Сохранение..." : isEdit ? "Сохранить" : "Добавить"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function formatAmount(amount: number) {
  return amount.toLocaleString("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  })
}

interface PartGroup {
  article: string
  name: string
  items: Part[]
  totalQty: number
  totalValue: number
}

function PartGroupRow({
  group,
  vehicleId,
  currentMileage,
  allParts,
}: {
  group: PartGroup
  vehicleId: string
  currentMileage?: number
  allParts: Part[]
}) {
  const [expanded, setExpanded] = useState(false)
  const deletePart = useDeletePart()

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <button
        type="button"
        className="flex w-full items-start sm:items-center justify-between gap-2.5 px-3.5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span className="mt-0.5 text-slate-400 shrink-0">
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                {group.name}
              </span>
              {group.article && (
                <span className="font-mono text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  {group.article}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
              <span>{group.items.length} партии</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {formatAmount(group.totalValue)}
              </span>
            </div>
          </div>
        </div>
        <Badge
          variant={group.totalQty > 0 ? "secondary" : "destructive"}
          className="text-xs font-mono shrink-0"
        >
          {group.totalQty} шт.
        </Badge>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50/60 dark:bg-slate-950/30">
          {group.items.map((part) => (
            <PartDetailDialog key={part.id} part={part}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 sm:pl-10 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
                    <span>
                      {part.quantity} шт. × {formatAmount(part.price)}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      = {formatAmount(part.quantity * part.price)}
                    </span>
                  </div>
                  {part.location && (
                    <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{part.location}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  {part.quantity > 0 && (
                    <InstallPartDialog
                      part={part}
                      vehicleId={vehicleId}
                      currentMileage={currentMileage}
                    />
                  )}
                  <PartFormDialog
                    vehicleId={vehicleId}
                    part={part}
                    allParts={allParts}
                    trigger={
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Редактировать">
                        <Pencil className="h-3.5 w-3.5 text-slate-500" />
                      </Button>
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 hover:text-rose-600"
                    title="Удалить"
                    onClick={() => {
                      if (confirm(`Удалить "${part.name}" (${formatAmount(part.price)}) со склада?`)) {
                        deletePart.mutate({ id: part.id, vehicleId })
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-slate-400" />
                  </Button>
                </div>
              </div>
            </PartDetailDialog>
          ))}
        </div>
      )}
    </div>
  )
}

function SinglePartRow({
  part,
  vehicleId,
  currentMileage,
  allParts,
}: {
  part: Part
  vehicleId: string
  currentMileage?: number
  allParts: Part[]
}) {
  const deletePart = useDeletePart()

  return (
    <PartDetailDialog part={part}>
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-2.5">
        {/* Top Row: Name + Article + Quantity Badge */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold text-sm text-slate-950 dark:text-white leading-snug break-words">
              {part.name}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {part.article && (
                <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  {part.article}
                </span>
              )}
              {part.location && (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[180px]">{part.location}</span>
                </span>
              )}
            </div>
          </div>
          <Badge
            variant={part.quantity > 0 ? "secondary" : "destructive"}
            className="text-xs font-mono shrink-0"
          >
            {part.quantity} шт.
          </Badge>
        </div>

        {/* Bottom Row: Price & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
            <span>
              {part.quantity} × {formatAmount(part.price)}
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              = {formatAmount(part.quantity * part.price)}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {part.quantity > 0 && (
              <InstallPartDialog
                part={part}
                vehicleId={vehicleId}
                currentMileage={currentMileage}
              />
            )}
            <PartFormDialog
              vehicleId={vehicleId}
              part={part}
              allParts={allParts}
              trigger={
                <Button variant="ghost" size="icon" className="h-8 w-8" title="Редактировать">
                  <Pencil className="h-3.5 w-3.5 text-slate-500" />
                </Button>
              }
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:text-rose-600"
              title="Удалить"
              onClick={() => {
                if (confirm(`Удалить "${part.name}" со склада?`)) {
                  deletePart.mutate({ id: part.id, vehicleId })
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5 text-slate-400" />
            </Button>
          </div>
        </div>
      </div>
    </PartDetailDialog>
  )
}

export function PartsInventory({
  vehicleId,
  vehicleTitle,
  currentMileage,
  defaultOpen = true,
}: PartsInventoryProps) {
  const { data: parts = [], isLoading } = useParts(vehicleId)
  const [inventoryOpen, setInventoryOpen] = useState(defaultOpen)
  const [search, setSearch] = useState("")

  const totalValue = parts.reduce((sum, p) => sum + p.quantity * p.price, 0)
  const totalQty = parts.reduce((sum, p) => sum + p.quantity, 0)

  const q = search.trim().toLowerCase()
  const filteredParts = q
    ? parts.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.article && p.article.toLowerCase().includes(q)) ||
          (p.location && p.location.toLowerCase().includes(q)),
      )
    : parts

  const articleMap = new Map<string, Part[]>()
  const standaloneList: Part[] = []

  for (const part of filteredParts) {
    if (part.article) {
      const key = `${part.article.trim().toUpperCase()}:::${part.name.trim().toLowerCase()}`
      const arr = articleMap.get(key) || []
      arr.push(part)
      articleMap.set(key, arr)
    } else {
      standaloneList.push(part)
    }
  }

  const groups: PartGroup[] = []
  const soloFromArticle: Part[] = []

  for (const [, items] of articleMap) {
    if (items.length === 1) {
      soloFromArticle.push(items[0])
    } else {
      groups.push({
        article: items[0].article || "",
        name: items[0].name,
        items,
        totalQty: items.reduce((s, p) => s + p.quantity, 0),
        totalValue: items.reduce((s, p) => s + p.quantity * p.price, 0),
      })
    }
  }

  const standalone = [...soloFromArticle, ...standaloneList]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          className="flex items-center gap-2.5 text-left hover:opacity-85 transition-opacity min-w-0"
          onClick={() => setInventoryOpen(!inventoryOpen)}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
            <Package className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                Склад запчастей
              </h2>
              {parts.length > 0 && (
                <Badge variant="secondary" className="font-mono text-xs">
                  {totalQty} шт.
                </Badge>
              )}
            </div>
            {parts.length > 0 && (
              <p className="text-xs text-slate-500 font-mono">
                На сумму {formatAmount(totalValue)}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {parts.length > 0 && (
            <ExportPartsDialog
              vehicleId={vehicleId}
              vehicleTitle={vehicleTitle}
              parts={parts}
              trigger={
                <Button variant="outline" size="sm" className="flex-1 sm:flex-initial">
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Выгрузить</span>
                </Button>
              }
            />
          )}
          <PartFormDialog
            vehicleId={vehicleId}
            allParts={parts}
            trigger={
              <Button size="sm" className="flex-1 sm:flex-initial">
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить</span>
              </Button>
            }
          />
        </div>
      </div>

      {inventoryOpen && (
        <>
          {isLoading ? (
            <div className="py-8 text-center text-sm text-slate-400">Загрузка склада...</div>
          ) : parts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-8 px-4 text-center text-sm text-slate-500">
              Склад пуст. Добавьте купленные запчасти, чтобы списывать их на ТО или выгружать список без цен.
            </div>
          ) : (
            <div className="space-y-3">
              {parts.length > 3 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Поиск по названию, артикулу или полке..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
              )}

              {filteredParts.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-400">
                  Ничего не найдено
                </div>
              ) : (
                <div className="space-y-2.5">
                  {groups.map((group) => (
                    <PartGroupRow
                      key={`${group.article}:::${group.name}`}
                      group={group}
                      vehicleId={vehicleId}
                      currentMileage={currentMileage}
                      allParts={parts}
                    />
                  ))}
                  {standalone.map((part) => (
                    <SinglePartRow
                      key={part.id}
                      part={part}
                      vehicleId={vehicleId}
                      currentMileage={currentMileage}
                      allParts={parts}
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <span>Позиций на складе: {parts.length}</span>
                <span>
                  Итого:{" "}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {formatAmount(totalValue)}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
