import { Lead } from '../models/Lead.model.js';
import { Client } from '../models/Client.model.js';
import { generateNextCode } from '../models/helpers.js';
import { withOptionalTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createCrudController } from './crudFactory.js';

const baseLeadCrud = createCrudController({
  Model: Lead,
  codePrefix: 'LD',
  codeStart: 201,
  entityName: 'Lead',
  searchFields: ['code', 'fullName', 'companyName', 'email', 'source'],
  filterFields: ['status', 'priority', 'source'],
  allowedSortFields: ['createdAt', 'code', 'estimatedBudget', 'followUpDate', 'status'],
  beforeSave(payload, req, existing) {
    if (!existing && req.user) {
      return { ...payload, createdBy: req.user._id };
    }
    return payload;
  },
});

export const leadsController = {
  ...baseLeadCrud,

  convertToClient: asyncHandler(async (req, res) => {
    const result = await withOptionalTransaction(async (session) => {
      const lead = await Lead.findById(req.params.id).session(session);
      if (!lead) {
        throw new AppError('Lead not found.', 404, 'NOT_FOUND');
      }

      if (lead.convertedClientId) {
        const existingClient = await Client.findById(lead.convertedClientId).session(session);
        if (existingClient) {
          return { lead: lead.toJSON(), client: existingClient.toJSON() };
        }
      }

      const clientCode = await generateNextCode(Client, 'CL', 101);
      const [createdClient] = await Client.create(
        [
          {
            code: clientCode,
            fullName: lead.fullName,
            companyName: lead.companyName,
            email: lead.email,
            phone: lead.phone || '+91 98000 00000',
            location: lead.location || 'India',
            businessCategory: 'SaaS & Tech',
            status: 'Onboarding',
            registrationDate: new Date().toISOString().slice(0, 10),
            notes: `Converted from lead ${lead.code} (${lead.source}). Service interest: ${lead.serviceInterest}.`,
            createdBy: req.user._id,
          },
        ],
        session ? { session } : {}
      );

      lead.status = 'Converted';
      lead.convertedClientId = createdClient._id;
      await lead.save(session ? { session } : {});

      return { lead: lead.toJSON(), client: createdClient.toJSON() };
    });

    res.status(200).json({ success: true, data: result });
  }),
};
