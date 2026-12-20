import { createEntityService, mockStore } from '../data/seed/mockStore.js';

const usersBase = createEntityService('users', 'USR');

export const settingsService = {
  async getSettings() {
    return mockStore.getAll('settings');
  },

  async updateSettings(patch) {
    const current = mockStore.getAll('settings');
    return mockStore.setAll('settings', { ...current, ...patch });
  },

  async listUsers() {
    return usersBase.list();
  },

  async createUser(payload) {
    const initials = (payload.name || 'UN')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
    return usersBase.create({
      ...payload,
      avatarInitials: initials || 'UN',
      status: payload.status || 'Active',
    });
  },

  async updateUser(id, patch) {
    return usersBase.update(id, patch);
  },

  async deleteUser(id) {
    return usersBase.remove(id);
  },

  async resetDemoData() {
    return mockStore.resetAll();
  },
};
