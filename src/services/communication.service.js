import { createEntityService } from '../data/seed/mockStore.js';

const baseService = createEntityService('conversations', 'CONV');

export const communicationService = {
  ...baseService,

  async sendMessage(conversationId, { sender, senderRole, text }) {
    const convo = await baseService.getById(conversationId);
    if (!convo) throw new Error('Conversation not found.');
    const now = new Date().toISOString().slice(0, 19);
    const nextMessage = {
      id: `MSG-${Date.now()}`,
      sender,
      senderRole,
      timestamp: now,
      text,
      status: 'Delivered (Demo)',
    };
    return baseService.update(conversationId, {
      messages: [...(convo.messages || []), nextMessage],
      lastUpdated: now,
      unreadCount: 0,
    });
  },

  async markRead(conversationId) {
    return baseService.update(conversationId, { unreadCount: 0 });
  },
};
