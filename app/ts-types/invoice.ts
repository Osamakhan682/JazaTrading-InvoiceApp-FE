export interface InvoiceLineItem {
  description: string
  qty: number
  fobPrice: number
  amount?: number
  subtotal?: number
}

export interface CreateInvoiceInput {
  invoiceDate: string
  customerId: string
  customerName: string
  customerAddress: string
  terms: string
  items: InvoiceLineItem[]
}