'use client'

import { useFormik, FieldArray, FormikProvider } from 'formik'
import type { FormikErrors, FormikTouched } from 'formik'
import * as yup from 'yup'
import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import { useCreateInvoice } from '@/app/hooks/use-create-invoice'
import { useLastInvoiceNo } from '@/app/hooks/use-last-invoice-no'
import type { CreateInvoiceInput, InvoiceLineItem } from '@ts-types/invoice'

const initialLineItem: InvoiceLineItem = {
  description: '',
  qty: 0,
  fobPrice: 0,
}

const validationSchema = yup.object({
  customerId: yup.string().required('Customer ID is required'),
  customerName: yup.string().required('Customer Name is required'),
  customerAddress: yup.string().required('Customer Address is required'),
  terms: yup.string().required('Terms is required'),
  shippingTerm: yup.string().oneOf(['FOB', 'CNF']).required(),
  currency: yup.string().oneOf(['Yen', 'Dollar', 'Euro']).required(),
  items: yup
    .array()
    .of(
      yup.object({
        description: yup.string().required('Description is required'),
        qty: yup
          .number()
          .typeError('Must be a number')
          .required('Qty is required')
          .min(1, 'Min 1'),
        fobPrice: yup
          .number()
          .typeError('Must be a number')
          .required('Price is required')
          .min(0, 'Min 0'),
      })
    )
    .min(1, 'At least one item is required'),
})

function itemError(
  errors: FormikErrors<CreateInvoiceInput>,
  index: number,
  field: keyof InvoiceLineItem
): string | undefined {
  const item = errors.items?.[index]
  if (typeof item === 'object' && item !== null) {
    const val = (item as Record<string, string>)[field]
    return typeof val === 'string' ? val : undefined
  }
  return undefined
}

function itemIsTouched(
  touched: FormikTouched<CreateInvoiceInput>,
  index: number,
  field: keyof InvoiceLineItem
): boolean | undefined {
  const item = touched.items?.[index]
  if (typeof item === 'object' && item !== null) {
    return (item as Record<string, boolean>)[field]
  }
  return undefined
}

function computeAmount(qty: number, fobPrice: number) {
  return qty * fobPrice
}

function computeItems(items: InvoiceLineItem[]) {
  return items.map((item) => ({
    ...item,
    amount: computeAmount(item.qty, item.fobPrice),
  }))
}

function computeSubtotal(items: InvoiceLineItem[]) {
  return items.reduce((sum, item) => sum + computeAmount(item.qty, item.fobPrice), 0)
}

function currencySymbol(currency: 'Yen' | 'Dollar' | 'Euro') {
  switch (currency) {
    case 'Yen': return '¥'
    case 'Dollar': return '$'
    case 'Euro': return '€'
  }
}

function inputClass(hasError: boolean | undefined) {
  return [
    'w-full border rounded-lg px-3 py-2.5 text-sm outline-none transition-all duration-150',
    'text-gray-800 font-medium',
    'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500',
    'placeholder:text-gray-400',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:select-none',
    hasError
      ? 'border-red-400 bg-red-50 focus:border-red-500 focus:ring-red-500/20'
      : 'border-gray-300 bg-white hover:border-gray-400',
  ].join(' ')
}

function labelClass() {
  return 'block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5'
}

function errorClass() {
  return 'text-red-500 text-xs mt-1 flex items-center gap-1'
}

export default function InvoiceForm() {
  const { mutate, isPending, data: mutationResult, isSuccess } = useCreateInvoice()
  const { data: lastInvoiceNo, isLoading: isInvoiceNoLoading, refetch: refetchInvoiceNo } = useLastInvoiceNo()

  const today = dayjs().format('DD/MM/YYYY')
  const nextInvoiceNo = (lastInvoiceNo ?? 0) + 1
  const [displayInvoiceNo, setDisplayInvoiceNo] = useState(0)
  const [documentUrl, setDocumentUrl] = useState<string | null>(null)

  const isSubmitted = documentUrl !== null

  useEffect(() => {
    if (lastInvoiceNo !== undefined) {
      setDisplayInvoiceNo(nextInvoiceNo)
    }
  }, [lastInvoiceNo, nextInvoiceNo])

  useEffect(() => {
    if (isSuccess && mutationResult) {
      const result = mutationResult as any
      const raw = result?.data ?? result
      const url = raw?.documentUrl ?? raw?.url ?? raw?.fileUrl ?? ''
      if (url) {
        setDocumentUrl(url)
      }
      toast.success('Invoice created successfully')
      refetchInvoiceNo()
    }
  }, [isSuccess, mutationResult, refetchInvoiceNo])

  const formik = useFormik<CreateInvoiceInput>({
    initialValues: {
      invoiceDate: today,
      customerId: '',
      customerName: '',
      customerAddress: '',
      terms: '',
      shippingTerm: 'FOB',
      currency: 'Dollar',
      items: [{ ...initialLineItem }],
    },
    validationSchema,
    onSubmit: (values) => {
      const items = computeItems(values.items)
      mutate({ ...values, items })
    },
  })

  const { values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting } =
    formik

  const subtotal = computeSubtotal(values.items)

  const fieldError = (name: string) =>
    touched[name as keyof typeof touched] && errors[name as keyof typeof errors]
      ? (errors[name as keyof typeof errors] as string)
      : undefined

  return (
    <FormikProvider value={formik}>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-10 px-4">
        <form
          onSubmit={handleSubmit}
          className="max-w-full mx-auto bg-white rounded-2xl shadow-lg shadow-gray-200/60 overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-gray-900 to-gray-800 px-8 py-6">
            <div className="w-full flex items-center gap-3 justify-between">
              <div className="flex items-center justify-center">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">JAZA TRADING COMPANY LTD.</h1>
                  <p className="text-sm text-gray-400">4-4-16 A, EDA MINAMI TSUZUKI KU KANAGAWA KEN, JAPAN 224-0007 Phone: 045-532-9670</p>
                </div>
              </div>
              <div className="">
                <h4 className="font-bold text-white tracking-tight"> PRO FORMA INVOICE</h4>
              </div>
            </div>
          </div>

          <fieldset className="p-8 space-y-8">
            {/* Invoice Meta */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-500">Invoice No:</span>
                {isInvoiceNoLoading ? (
                  <span className="w-16 h-5 bg-gray-200 animate-pulse rounded" />
                ) : (
                  <span className="font-mono font-bold text-gray-900">{displayInvoiceNo}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-500">Date:</span>
                <span className="font-mono font-bold text-gray-900">{values.invoiceDate}</span>
              </div>
            </div>

            {/* Customer Details Section */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-blue-600 rounded-full inline-block" />
                Customer Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="customerId" className={labelClass()}>
                    Customer ID
                  </label>
                  <input
                    id="customerId"
                    name="customerId"
                    type="text"
                    placeholder="Enter customer ID"
                    value={values.customerId}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass(!!fieldError('customerId'))}
                    disabled={isSubmitted}
                  />
                  {fieldError('customerId') && (
                    <p className={errorClass()}>
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldError('customerId')}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="customerName" className={labelClass()}>
                    Customer Name
                  </label>
                  <input
                    id="customerName"
                    name="customerName"
                    type="text"
                    placeholder="Enter customer name"
                    value={values.customerName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass(!!fieldError('customerName'))}
                    disabled={isSubmitted}
                  />
                  {fieldError('customerName') && (
                    <p className={errorClass()}>
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldError('customerName')}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="customerAddress" className={labelClass()}>
                    Customer Address
                  </label>
                  <textarea
                    id="customerAddress"
                    name="customerAddress"
                    rows={2}
                    placeholder="Enter customer address"
                    value={values.customerAddress}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass(!!fieldError('customerAddress'))}
                    disabled={isSubmitted}
                  />
                  {fieldError('customerAddress') && (
                    <p className={errorClass()}>
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldError('customerAddress')}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="terms" className={labelClass()}>
                      Terms
                    </label>
                    <input
                      id="terms"
                      name="terms"
                      type="text"
                      placeholder="e.g. Net 30, Due on Receipt"
                      value={values.terms}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputClass(!!fieldError('terms'))}
                      disabled={isSubmitted}
                    />
                    {fieldError('terms') && (
                      <p className={errorClass()}>
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {fieldError('terms')}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-5">
                    <div className="flex-1">
                      <label className={labelClass()}>Shipping Term</label>
                      <select
                        name="shippingTerm"
                        value={values.shippingTerm}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={isSubmitted}
                        className={inputClass(!!fieldError('shippingTerm'))}
                      >
                        <option value="FOB">FOB</option>
                        <option value="CNF">CNF</option>
                      </select>
                    </div>
                    <div className="flex-1">
                      <label className={labelClass()}>Currency</label>
                      <select
                        name="currency"
                        value={values.currency}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={isSubmitted}
                        className={inputClass(!!fieldError('currency'))}
                      >
                        <option value="Dollar">$ Dollar</option>
                        <option value="Yen">¥ Yen</option>
                        <option value="Euro">€ Euro</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Separator */}
            <div className="border-t border-gray-100" />

            {/* Line Items Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1 h-4 bg-blue-600 rounded-full inline-block" />
                  Line Items
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    formik.setFieldValue('items', [
                      ...values.items,
                      { ...initialLineItem },
                    ])
                  }
                  disabled={isSubmitted}
                  className="
    inline-flex items-center gap-1.5
    px-4 py-2
    text-sm font-medium
    text-white
    bg-blue-600
    rounded-lg
    shadow-sm shadow-blue-200
    transition-all duration-150

    hover:bg-blue-700
    active:bg-blue-800

    disabled:bg-gray-300
    disabled:text-gray-500
    disabled:shadow-none
    disabled:cursor-not-allowed
    disabled:hover:bg-gray-300
    disabled:active:bg-gray-300
  "
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Add Item
                </button>
              </div>

              {typeof errors.items === 'string' && (
                <p className={errorClass() + ' mb-3'}>
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.items}
                </p>
              )}

              <FieldArray name="items">
                {() => (
                  <div className="overflow-hidden rounded-xl border border-gray-200">
                    {/* Table Header */}
                    <div className="hidden md:grid grid-cols-[1fr_100px_120px_120px_48px] gap-3 bg-gray-50 px-5 py-3 border-b border-gray-200">
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Description</span>
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Qty</span>
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider text-right">{values.shippingTerm} Price</span>
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Amount</span>
                      <span />
                    </div>

                    {/* Table Rows */}
                    {values.items.map((item, index) => {
                      const prefix = `items.${index}`
                      return (
                        <div
                          key={index}
                          className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50 transition-colors"
                        >
                          {/* Mobile: stacked layout */}
                          <div className="md:hidden p-4 space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-semibold text-gray-400 uppercase">Item #{index + 1}</span>
                              {values.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    formik.setFieldValue(
                                      'items',
                                      values.items.filter((_, i) => i !== index)
                                    )
                                  }
                                  className="text-red-500 hover:text-red-700 transition-colors p-1"
                                  title="Remove item"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>

                            <div>
                              <label className="text-xs font-medium text-gray-500 mb-1 block">Description</label>
                              <input
                                name={`${prefix}.description`}
                                type="text"
                                placeholder="Item description"
                                value={item.description}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={inputClass(!!itemIsTouched(touched, index, 'description') && !!itemError(errors, index, 'description'))}
                                disabled={isSubmitted}
                              />
                              {itemIsTouched(touched, index, 'description') && itemError(errors, index, 'description') && (
                                <p className={errorClass()}>
                                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  {itemError(errors, index, 'description')}
                                </p>
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-xs font-medium text-gray-500 mb-1 block">Qty</label>
                                <input
                                  name={`${prefix}.qty`}
                                  type="number"
                                  placeholder="0"
                                  value={item.qty}
                                  onChange={handleChange}
                                  onBlur={handleBlur}
                                  className={inputClass(!!itemIsTouched(touched, index, 'qty') && !!itemError(errors, index, 'qty'))}
                                  disabled={isSubmitted}
                                />
                                {itemIsTouched(touched, index, 'qty') && itemError(errors, index, 'qty') && (
                                  <p className={errorClass()}>
                                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    {itemError(errors, index, 'qty')}
                                  </p>
                                )}
                              </div>
                              <div>
                                <label className="text-xs font-medium text-gray-500 mb-1 block">{values.shippingTerm} Price</label>
                                <input
                                  name={`${prefix}.fobPrice`}
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={item.fobPrice}
                                  onChange={handleChange}
                                  onBlur={handleBlur}
                                  className={inputClass(!!itemIsTouched(touched, index, 'fobPrice') && !!itemError(errors, index, 'fobPrice'))}
                                  disabled={isSubmitted}
                                />
                                {itemIsTouched(touched, index, 'fobPrice') && itemError(errors, index, 'fobPrice') && (
                                  <p className={errorClass()}>
                                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    {itemError(errors, index, 'fobPrice')}
                                  </p>
                                )}
                              </div>
                              <div>
                                <label className="text-xs font-medium text-gray-500 mb-1 block">Amount</label>
                                <div className="h-[38px] flex items-center border border-gray-200 bg-gray-50 rounded-lg px-3 text-sm font-semibold text-gray-800">
                                  {computeAmount(item.qty, item.fobPrice).toFixed(2)}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Desktop: table row layout */}
                          <div className="hidden md:grid grid-cols-[1fr_100px_120px_120px_48px] gap-3 items-start px-5 py-3.5">
                            <div>
                              <input
                                name={`${prefix}.description`}
                                type="text"
                                placeholder="Enter item description"
                                value={item.description}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={inputClass(!!itemIsTouched(touched, index, 'description') && !!itemError(errors, index, 'description'))}
                                disabled={isSubmitted}
                              />
                              {itemIsTouched(touched, index, 'description') && itemError(errors, index, 'description') && (
                                <p className={errorClass()}>
                                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  {itemError(errors, index, 'description')}
                                </p>
                              )}
                            </div>

                            <div>
                              <input
                                name={`${prefix}.qty`}
                                type="number"
                                placeholder="0"
                                value={item.qty}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={inputClass(!!itemIsTouched(touched, index, 'qty') && !!itemError(errors, index, 'qty')) + ' text-center'}
                                disabled={isSubmitted}
                              />
                              {itemIsTouched(touched, index, 'qty') && itemError(errors, index, 'qty') && (
                                <p className={errorClass()}>
                                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  {itemError(errors, index, 'qty')}
                                </p>
                              )}
                            </div>

                            <div>
                              <input
                                name={`${prefix}.fobPrice`}
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={item.fobPrice}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={inputClass(!!itemIsTouched(touched, index, 'fobPrice') && !!itemError(errors, index, 'fobPrice')) + ' text-right'}
                                disabled={isSubmitted}
                              />
                              {itemIsTouched(touched, index, 'fobPrice') && itemError(errors, index, 'fobPrice') && (
                                <p className={errorClass()}>
                                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  {itemError(errors, index, 'fobPrice')}
                                </p>
                              )}
                            </div>

                            <div>
                              <div className="h-[38px] flex items-center justify-end border border-gray-200 bg-gray-50 rounded-lg px-3 text-sm font-semibold text-gray-800">
                                {computeAmount(item.qty, item.fobPrice).toFixed(2)}
                              </div>
                            </div>

                            <div className="flex justify-center pt-1">
                              {values.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    formik.setFieldValue(
                                      'items',
                                      values.items.filter((_, i) => i !== index)
                                    )
                                  }
                                  className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-md hover:bg-red-50"
                                  title="Remove item"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </FieldArray>
            </div>

            {/* Summary */}
            <div className="flex justify-end">
              <div className="w-full max-w-xs bg-gray-50 rounded-xl border border-gray-200 p-5 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Subtotal</span>
                  <span className="text-lg font-bold text-gray-900">
                    {currencySymbol(values.currency)}{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-800">Total</span>
                  <span className="text-xl font-extrabold text-gray-900">
                    {currencySymbol(values.currency)}{subtotal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
              {isSubmitted ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!documentUrl) return;

                      const link = document.createElement('a');
                      link.href = documentUrl;
                      link.target = '_blank';
                      link.download = '';
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="inline-flex items-center gap-2 px-8 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700"
                  >
                    Download Invoice
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDocumentUrl(null);
                      formik.resetForm();
                    }}
                    className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Create Another
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => formik.resetForm()}
                    className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Reset
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || isPending}
                    className="inline-flex items-center gap-2 px-8 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isPending ? 'Submitting...' : 'Create Invoice'}
                  </button>
                </>
              )}
            </div>
          </fieldset>
        </form>
      </div>
    </FormikProvider>
  )
}
