import { api } from "./client"
import { downloadBlob, extractFilenameFromHeader } from "@/lib/utils"

export interface Part {
  article?: string
  name: string
  quantity: number
  price: number
}

export interface Expense {
  id: string
  amount: number
  date: string
  description: string | null
  mileage: number | null
  liters: number | null
  pricePerLiter: number | null
  bonuses: number | null
  parts: Part[] | null
  laborCost: number | null
  serviceName: string | null
  receiptPhoto: string | null
  serviceIntervalId: string | null
  serviceInterval?: { id: string; name: string } | null
  dateFrom: string | null
  dateTo: string | null
  vehicleId: string
  categoryId: string
  createdAt: string
  updatedAt: string
  category: { id: string; name: string; slug: string }
  vehicle: { id: string; brand: string; model: string; year: number }
}

interface CreateExpensePayload {
  amount: number
  date: string
  description?: string
  mileage?: number
  vehicleId: string
  categoryId: string
  liters?: number
  pricePerLiter?: number
  bonuses?: number
  parts?: Part[]
  laborCost?: number
  serviceName?: string
  stockParts?: { partId: string; quantity: number }[]
  dateFrom?: string
  dateTo?: string
  receiptPhoto?: string | null
  serviceIntervalId?: string | null
}

export interface ExportWorkOrderSummaryPayload {
  vehicleId: string
  expenseIds?: string[]
  categorySlug?: string
  hidePrices?: boolean
  title?: string
}

export interface ImportResult {
  imported: number
  total: number
  errors: string[]
}

export const expensesApi = {
  getAll: (vehicleId?: string) =>
    api
      .get<Expense[]>("/expenses", { params: vehicleId ? { vehicleId } : {} })
      .then((r) => r.data),
  getOne: (id: string) => api.get<Expense>(`/expenses/${id}`).then((r) => r.data),
  create: (data: CreateExpensePayload) =>
    api.post<Expense>("/expenses", data).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put<Expense>(`/expenses/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
  uploadReceipt: (file: File) => {
    const form = new FormData()
    form.append("file", file)
    return api
      .post<{ url: string }>("/expenses/upload-receipt", form)
      .then((r) => r.data)
  },
  importFile: (file: File, vehicleId: string) => {
    const form = new FormData()
    form.append("file", file)
    return api
      .post<ImportResult>(`/expenses/import?vehicleId=${vehicleId}`, form)
      .then((r) => r.data)
  },
  downloadWorkOrderPdf: async (expenseId: string, hidePrices = false) => {
    const res = await api.get<Blob>(`/expenses/${expenseId}/work-order/pdf`, {
      params: hidePrices ? { hidePrices: "true" } : {},
      responseType: "blob",
    })
    const filename = extractFilenameFromHeader(
      res.headers["content-disposition"],
      `work-order-${expenseId.slice(0, 8)}.pdf`,
    )
    downloadBlob(res.data, filename)
  },
  downloadSummaryWorkOrderPdf: async (payload: ExportWorkOrderSummaryPayload) => {
    const res = await api.post<Blob>("/expenses/work-order/pdf", payload, {
      responseType: "blob",
    })
    const filename = extractFilenameFromHeader(
      res.headers["content-disposition"],
      "maintenance-work-orders.pdf",
    )
    downloadBlob(res.data, filename)
  },
}
