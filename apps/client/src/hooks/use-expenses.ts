import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { expensesApi } from "@/api/expenses"

export function useExpenses(vehicleId?: string) {
  return useQuery({
    queryKey: ["expenses", vehicleId],
    queryFn: () => expensesApi.getAll(vehicleId),
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: expensesApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      qc.invalidateQueries({ queryKey: ["vehicles"] })
      qc.invalidateQueries({ queryKey: ["service-intervals"] })
      qc.invalidateQueries({ queryKey: ["parts"] })
    },
  })
}

interface UpdateExpensePayload {
  id: string
  amount: number
  date: string
  description?: string
  mileage?: number
  vehicleId: string
  categoryId: string
  liters?: number | null
  pricePerLiter?: number | null
  bonuses?: number | null
  parts?: { article?: string; name: string; quantity: number; price: number }[] | null
  laborCost?: number | null
  serviceName?: string | null
  stockParts?: { partId: string; quantity: number }[]
  dateFrom?: string | null
  dateTo?: string | null
  receiptPhoto?: string | null
  serviceIntervalId?: string | null
}

export function useUpdateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: UpdateExpensePayload) =>
      expensesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      qc.invalidateQueries({ queryKey: ["vehicles"] })
      qc.invalidateQueries({ queryKey: ["service-intervals"] })
      qc.invalidateQueries({ queryKey: ["parts"] })
    },
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: expensesApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      qc.invalidateQueries({ queryKey: ["vehicles"] })
      qc.invalidateQueries({ queryKey: ["service-intervals"] })
      qc.invalidateQueries({ queryKey: ["parts"] })
    },
  })
}

export function useImportExpenses() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, vehicleId }: { file: File; vehicleId: string }) =>
      expensesApi.importFile(file, vehicleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
    },
  })
}
