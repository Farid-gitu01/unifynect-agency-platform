import { initialClients } from '../mock/clients.js';
import { initialLeads } from '../mock/leads.js';
import { initialProjects } from '../mock/projects.js';
import { initialTasks } from '../mock/tasks.js';
import { initialProposals } from '../mock/proposals.js';
import { initialContracts } from '../mock/contracts.js';
import { initialInvoices } from '../mock/invoices.js';
import { initialPayments } from '../mock/payments.js';
import { initialFiles } from '../mock/files.js';
import { initialConversations } from '../mock/communication.js';
import { initialCalendarEvents } from '../mock/calendar.js';
import { initialExpenses } from '../mock/expenses.js';
import { initialPortfolio } from '../mock/portfolio.js';
import { initialUsers, initialAgencySettings } from '../mock/users.js';

const STORAGE_KEY = 'unifynect_platform_demo_db_v1';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function buildSeedDatabase() {
  return {
    clients: clone(initialClients),
    leads: clone(initialLeads),
    projects: clone(initialProjects),
    tasks: clone(initialTasks),
    proposals: clone(initialProposals),
    contracts: clone(initialContracts),
    invoices: clone(initialInvoices),
    payments: clone(initialPayments),
    files: clone(initialFiles),
    conversations: clone(initialConversations),
    calendarEvents: clone(initialCalendarEvents),
    expenses: clone(initialExpenses),
    portfolio: clone(initialPortfolio),
    users: clone(initialUsers),
    settings: clone(initialAgencySettings),
  };
}

function readDb() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    const seed = buildSeedDatabase();
    return { ...seed, ...parsed };
  } catch {
    return buildSeedDatabase();
  }
}

function writeDb(db) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export const mockStore = {
  getAll(collectionKey) {
    const db = readDb();
    return clone(db[collectionKey]);
  },

  setAll(collectionKey, nextValue) {
    const db = readDb();
    db[collectionKey] = clone(nextValue);
    writeDb(db);
    return clone(db[collectionKey]);
  },

  getDatabaseSnapshot() {
    return readDb();
  },

  resetAll() {
    const fresh = buildSeedDatabase();
    writeDb(fresh);
    return fresh;
  },
};

export function createEntityService(collectionKey, idPrefix) {
  return {
    async list() {
      return mockStore.getAll(collectionKey);
    },
    async getById(id) {
      const items = mockStore.getAll(collectionKey);
      return items.find((item) => item.id === id) || null;
    },
    async create(payload) {
      const items = mockStore.getAll(collectionKey);
      const nums = items
        .map((item) => {
          const match = String(item.id || '').match(/(\d+)$/);
          return match ? Number(match[1]) : 0;
        })
        .filter((n) => !Number.isNaN(n));
      const nextNum = (nums.length ? Math.max(...nums) : 100) + 1;
      const newRecord = {
        ...payload,
        id: payload.id || `${idPrefix}-${String(nextNum).padStart(3, '0')}`,
      };
      mockStore.setAll(collectionKey, [newRecord, ...items]);
      return newRecord;
    },
    async update(id, patch) {
      const items = mockStore.getAll(collectionKey);
      let updated = null;
      const nextItems = items.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...patch, id };
        return updated;
      });
      mockStore.setAll(collectionKey, nextItems);
      return updated;
    },
    async remove(id) {
      const items = mockStore.getAll(collectionKey);
      const nextItems = items.filter((item) => item.id !== id);
      mockStore.setAll(collectionKey, nextItems);
      return { deletedId: id };
    },
  };
}
