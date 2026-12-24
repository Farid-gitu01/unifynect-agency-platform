import { apiClient } from './api/apiClient.js';

export const filesService = {
  list: () => apiClient.get('/files'),

  getUploadSignature: () => apiClient.post('/files/signature', {}),

  uploadLocalFile(browserFile, metadata) {
    const formData = new FormData();
    formData.append('file', browserFile);
    if (metadata.name) formData.append('name', metadata.name);
    if (metadata.category) formData.append('category', metadata.category);
    if (metadata.clientId) formData.append('clientId', metadata.clientId);
    if (metadata.projectId) formData.append('projectId', metadata.projectId);
    if (metadata.description) formData.append('description', metadata.description);
    return apiClient.uploadFormData('/files/upload', formData);
  },

  registerMetadata: (payload) => apiClient.post('/files', payload),

  remove: (id) => apiClient.delete(`/files/${id}`),
};
