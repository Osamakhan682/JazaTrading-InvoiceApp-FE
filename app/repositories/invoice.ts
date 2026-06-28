import Base from "./base";

import { INVOICE_ENDPOINTS } from "@endpoints/invoice-endpoints";
import type { CreateInvoiceInput } from '@ts-types/invoice';

export default class InvoiceRepository extends Base<CreateInvoiceInput, any> {
    createInvoice = async (variables: CreateInvoiceInput) => {
        return this.create(INVOICE_ENDPOINTS.CREATE, variables);
    }

    getLastInvoiceNo = async (): Promise<number> => {
        const lastInv = await this.all(INVOICE_ENDPOINTS.LAST)
        return lastInv?.data?.id ?? 0
    }
}

export const invoiceRepo = new InvoiceRepository()