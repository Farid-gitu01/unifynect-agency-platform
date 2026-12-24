import { z } from 'zod';
import { Client } from '../models/Client.model.js';
import { Project } from '../models/Project.model.js';
import { Task } from '../models/Task.model.js';
import { FileRecord } from '../models/File.model.js';
import { Proposal } from '../models/Proposal.model.js';
import { Invoice } from '../models/Invoice.model.js';
import { Conversation } from '../models/Conversation.model.js';
import { Message } from '../models/Message.model.js';
import { resolveAuthorizedClientId } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const portalReplySchema = z.object({
  text: z.string().trim().min(1, 'Message text cannot be empty.'),
});

export const getClientPortalData = asyncHandler(async (req, res) => {
  let targetClientId = resolveAuthorizedClientId(req);

  let clients = [];
  if (req.user.role === 'Client') {
    const ownClient = await Client.findById(targetClientId);
    if (!ownClient) {
      throw new AppError('Client profile not found.', 404, 'NOT_FOUND');
    }
    clients = [ownClient];
  } else {
    clients = await Client.find().sort('companyName');
    if (!targetClientId && clients.length) {
      targetClientId = clients[0]._id.toString();
    }
  }

  const currentClient = clients.find((c) => c._id.toString() === targetClientId) || null;
  if (!currentClient) {
    return res.status(200).json({
      success: true,
      data: {
        client: null,
        availableClients: [],
        projects: [],
        tasks: [],
        files: [],
        proposals: [],
        invoices: [],
        conversations: [],
      },
    });
  }

  const clientObjectId = currentClient._id;
  const projects = await Project.find({ clientId: clientObjectId }).sort('-createdAt');
  const projectIds = projects.map((p) => p._id);

  const [tasks, files, proposals, invoices, conversations] = await Promise.all([
    Task.find({ projectId: { $in: projectIds } }).sort('-createdAt'),
    FileRecord.find({ clientId: clientObjectId }).sort('-createdAt'),
    Proposal.find({ clientId: clientObjectId }).sort('-createdAt'),
    Invoice.find({ clientId: clientObjectId }).sort('-createdAt'),
    Conversation.find({ clientId: clientObjectId }).sort('-lastUpdated'),
  ]);

  const convIds = conversations.map((c) => c._id);
  const messages = await Message.find({ conversationId: { $in: convIds } }).sort('timestamp');
  const messagesByConv = {};
  messages.forEach((m) => {
    const key = m.conversationId.toString();
    if (!messagesByConv[key]) messagesByConv[key] = [];
    messagesByConv[key].push(m.toJSON());
  });

  res.status(200).json({
    success: true,
    data: {
      client: currentClient.toJSON(),
      availableClients: clients.map((c) => c.toJSON()),
      projects: projects.map((p) => p.toJSON()),
      tasks: tasks.map((t) => t.toJSON()),
      files: files.map((f) => f.toJSON()),
      proposals: proposals.map((pr) => pr.toJSON()),
      invoices: invoices.map((inv) => inv.toJSON()),
      conversations: conversations.map((conv) => ({
        ...conv.toJSON(),
        messages: messagesByConv[conv._id.toString()] || [],
      })),
    },
  });
});

export const postClientPortalMessage = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) {
    throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
  }

  if (req.user.role === 'Client') {
    if (!req.user.clientId || conv.clientId.toString() !== req.user.clientId.toString()) {
      throw new AppError('You are not authorized to post in this conversation.', 403, 'FORBIDDEN');
    }
  }

  const now = new Date().toISOString().slice(0, 19);
  const message = await Message.create({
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
  await conv.save();

  res.status(201).json({ success: true, data: message.toJSON() });
});
