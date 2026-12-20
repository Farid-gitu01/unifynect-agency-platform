import { createEntityService } from '../data/seed/mockStore.js';

const baseService = createEntityService('projects', 'PRJ');

export const projectsService = {
  ...baseService,

  async create(payload) {
    const created = await baseService.create({
      ...payload,
      activityHistory: payload.activityHistory || [
        {
          id: `ACT-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          text: 'Project initialized in Unifynect workspace.',
        },
      ],
    });
    return created;
  },

  async addActivity(projectId, text) {
    const project = await baseService.getById(projectId);
    if (!project) return null;
    const nextHistory = [
      {
        id: `ACT-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        text,
      },
      ...(project.activityHistory || []),
    ];
    return baseService.update(projectId, { activityHistory: nextHistory });
  },
};
