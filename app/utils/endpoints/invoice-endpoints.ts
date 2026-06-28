const BASE = '/invoices';

export const INVOICE_ENDPOINTS = {
  BASE,
  GET_ALL: `${BASE}/get-all`,
  GET_BY_ID: (id: string) => `${BASE}/get/${id}`,
  CREATE: `${BASE}/create`,
  UPDATE: (id: string) => `${BASE}/update/${id}`,
  LAST: `${BASE}/last`
}
