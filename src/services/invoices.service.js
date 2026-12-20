import { createEntityService, mockStore } from '../data/seed/mockStore.js';

const baseService = createEntityService('invoices', 'INV-2026');

export const invoicesService = {
  ...baseService,

  async create(payload) {
    const items = mockStore.getAll('invoices');
    const nextNum = items.length + 1;
    const padded = String(nextNum).padStart(3, '0');
    return baseService.create({
      ...payload,
      id: payload.id || `INV-2026-${padded}`,
      invoiceNumber: payload.invoiceNumber || `UNF-2026-${padded}`,
    });
  },
};
