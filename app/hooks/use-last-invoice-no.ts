'use client'

import { useQuery } from '@tanstack/react-query'
import { invoiceRepo } from '@/app/repositories/invoice'

export function useLastInvoiceNo() {
  return useQuery({
    queryKey: ['last-invoice-no'],
    queryFn: () => invoiceRepo.getLastInvoiceNo(),
  })
}
