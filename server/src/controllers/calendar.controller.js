import { CalendarEvent } from '../models/CalendarEvent.model.js';
import { createCrudController } from './crudFactory.js';

export const calendarController = createCrudController({
  Model: CalendarEvent,
  codePrefix: 'EVT',
  codeStart: 1101,
  entityName: 'Calendar Event',
  searchFields: ['code', 'title', 'description'],
  filterFields: ['type', 'date', 'clientId', 'projectId'],
  allowedSortFields: ['date', 'time', 'createdAt', 'code'],
  defaultSort: 'date',
});
