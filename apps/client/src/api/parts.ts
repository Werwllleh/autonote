import { api } from "./client"
import { downloadBlob, extractFilenameFromHeader } from "@/lib/utils"

export interface Part {
  id: string
  name: string
  article: string | null
  location: string | null
  quantity: number
  price: number
  vehicleId: string
  createdAt: string
  updatedAt: string
}

interface CreatePartPayload {
  name: string
  article?: string
  location?: string
  quantity: number
  price: number
  vehicleId: string
}

interface UpdatePartPayload {
  name?: string
  article?: string
  location?: string
  quantity?: number
  price?: number
}

export interface ExportPartItem {
  name: string
  article?: string
  quantity: number
  location?: string
}

export interface ExportPartsPayload {
  vehicleId: string
  items: ExportPartItem[]
  includeLocation?: boolean
}

export const partsApi = {
  getAll: (vehicleId: string) =>
    api.get<Part[]>("/parts", { params: { vehicleId } }).then((r) => r.data),
  create: (data: CreatePartPayload) =>
    api.post<Part>("/parts", data).then((r) => r.data),
  update: (id: string, data: UpdatePartPayload) =>
    api.put<Part>(`/parts/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/parts/${id}`),
  exportPdf: async (payload: ExportPartsPayload) => {
    const res = await api.post<Blob>("/parts/export/pdf", payload, {
      responseType: "blob",
    })
    const filename = extractFilenameFromHeader(
      res.headers["content-disposition"],
      "parts-list.pdf",
    )
    downloadBlob(res.data, filename)
  },
  exportXlsx: async (payload: ExportPartsPayload) => {
    const res = await api.post<Blob>("/parts/export/xlsx", payload, {
      responseType: "blob",
    })
    const filename = extractFilenameFromHeader(
      res.headers["content-disposition"],
      "parts-list.xlsx",
    )
    downloadBlob(res.data, filename)
  },
}
