import { z } from 'zod';
import { Conversation } from '../models/Conversation.model.js';
import { Message } from '../models/Message.model.js';
import { Client } from '../models/Client.model.js';
import { Project } from '../models/Project.model.js';
import { generateNextCode } from '../models/helpers.js';
import { withOptionalTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/pagination.js';

export const createConversationSchema = z.object({
  clientId: z.string().trim().min(1, 'Client is required.'),
  projectId: z.string().nullable().optional().default(null),
  subject: z.string().trim().min(1, 'Subject is required.'),
  initialMessage: z.string().optional().default(''),
});

export const sendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message text is required.'),
});

export const communicationController = {
  list: asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.q) {
      filter.subject = new RegExp(escapeRegex(req.query.q), 'i');
    }

    const conversations = await Conversation.find(filter).sort('-lastUpdated');
    const convIds = conversations.map((c) => c._id);
    const messages = await Message.find({ conversationId: { $in: convIds } }).sort('timestamp');

    const grouped = {};
    messages.forEach((m) => {
      const k = m.conversationId.toString();
      if (!grouped[k]) grouped[k] = [];
      grouped[k].push(m.toJSON());
    });

    const data = conversations.map((c) => ({
      ...c.toJSON(),
      messages: grouped[c._id.toString()] || [],
    }));

    res.status(200).json({ success: true, data });
  }),

  createConversation: asyncHandler(async (req, res) => {
    const clientOk = await Client.exists({ _id: req.body.clientId });
    if (!clientOk) throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
    if (req.body.projectId) {
      const projOk = await Project.exists({ _id: req.body.projectId });
      if (!projOk) throw new AppError('Referenced project does not exist.', 400, 'INVALID_REFERENCE');
    }

    const result = await withOptionalTransaction(async (session) => {
      const code = await generateNextCode(Conversation, 'CONV', 1001);
      const now = new Date().toISOString().slice(0, 19);
      const [conv] = await Conversation.create(
        [
          {
            code,
            clientId: req.body.clientId,
            projectId: req.body.projectId || null,
            subject: req.body.subject,
            unreadCount: 0,
            lastMessagePreview: req.body.initialMessage || '',
            lastUpdated: now,
          },
        ],
        session ? { session } : {}
      );

      let messages = [];
      if (req.body.initialMessage?.trim()) {
        const [msg] = await Message.create(
          [
            {
              conversationId: conv._id,
              senderId: req.user._id,
              sender: req.user.name,
              senderRole: 'Agency',
              text: req.body.initialMessage.trim(),
              status: 'Sent',
              timestamp: now,
            },
          ],
          session ? { session } : {}
        );
        messages = [msg.toJSON()];
      }

      return { ...conv.toJSON(), messages };
    });

    res.status(201).json({ success: true, data: result });
  }),

  sendMessage: asyncHandler(async (req, res) => {
    const conv = await Conversation.findById(req.params.id);
    if (!conv) {
      throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    }

    const now = new Date().toISOString().slice(0, 19);
    const msg = await Message.create({
      conversationId: conv._id,
      senderId: req.user._id,
      sender: req.user.name,
      senderRole: req.user.role === 'Client' ? 'Client' : 'Agency',
      text: req.body.text,
      status: 'Delivered',
      timestamp: now,
    });

    conv.lastMessagePreview = req.body.text;
    conv.lastUpdated = now;
    conv.unreadCount = 0;
    await conv.save();

    res.status(201).json({ success: true, data: msg.toJSON() });
  }),

  markRead: asyncHandler(async (req, res) => {
    const conv = await Conversation.findByIdAndUpdate(
      req.params.id,
      { unreadCount: 0 },
      { returnDocument: 'after' }
    );
    if (!conv) throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    res.status(200).json({ success: true, data: conv.toJSON() });
  }),
};
