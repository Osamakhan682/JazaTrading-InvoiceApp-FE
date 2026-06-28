'use client'

import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import InvoiceRepository from '@/app/repositories/invoice'
import type { CreateInvoiceInput } from '@ts-types/invoice'

const invoiceRepo = new InvoiceRepository()

export function useCreateInvoice() {
  return useMutation({
    mutationFn: (data: CreateInvoiceInput) => invoiceRepo.createInvoice(data),
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        (error as Error)?.message ??
        'Failed to create invoice'
      toast.error(message)
    },
  })
}
