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
  shippingTerm: 'FOB' | 'CNF'
  currency: 'Yen' | 'Dollar' | 'Euro'
  items: InvoiceLineItem[]
}