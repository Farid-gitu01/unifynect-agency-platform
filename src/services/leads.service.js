import { createEntityService, mockStore } from '../data/seed/mockStore.js';
import { clientsService } from './clients.service.js';

const baseService = createEntityService('leads', 'LD');

export const leadsService = {
  ...baseService,

  async convertToClient(leadId) {
    const lead = await baseService.getById(leadId);
    if (!lead) throw new Error('Lead not found.');
    if (lead.convertedClientId) {
      const existing = await clientsService.getById(lead.convertedClientId);
      if (existing) return { lead, client: existing };
    }

    const newClient = await clientsService.create({
      fullName: lead.fullName,
      companyName: lead.companyName,
      email: lead.email,
      phone: lead.phone,
      location: lead.location || 'India',
      businessCategory: 'SaaS & Tech',
      status: 'Onboarding',
      registrationDate: new Date().toISOString().slice(0, 10),
      notes: `Converted from lead ${lead.id} (${lead.source}). Service interest: ${lead.serviceInterest}.`,
    });

    const updatedLead = await baseService.update(leadId, {
      status: 'Converted',
      convertedClientId: newClient.id,
    });

    // Ensure the lead stays updated in store
    mockStore.getAll('leads');
    return { lead: updatedLead, client: newClient };
  },
};
