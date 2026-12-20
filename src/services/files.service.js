import { createEntityService } from '../data/seed/mockStore.js';

const baseService = createEntityService('files', 'FIL');

/**
 * File Service Boundary
 * ---------------------
 * Currently manages local browser file metadata & object URLs/data previews.
 * Ready for future Cloudinary / S3 signed-upload integration without changing UI components.
 */
export const filesService = {
  ...baseService,

  async uploadLocalFile(browserFile, metadata) {
    const previewUrl =
      browserFile && browserFile.type?.startsWith('image/')
        ? URL.createObjectURL(browserFile)
        : null;

    let previewText = metadata.previewText || null;
    if (
      browserFile &&
      !previewText &&
      (browserFile.type.startsWith('text/') || browserFile.name.endsWith('.json') || browserFile.name.endsWith('.md'))
    ) {
      previewText = await browserFile.text().catch(() => null);
    }

    return baseService.create({
      name: browserFile ? browserFile.name : metadata.name,
      category: metadata.category || 'Documents',
      clientId: metadata.clientId || null,
      projectId: metadata.projectId || null,
      size: browserFile ? browserFile.size : Number(metadata.size) || 12000,
      mimeType: browserFile ? browserFile.type || 'application/octet-stream' : 'application/octet-stream',
      uploadedBy: metadata.uploadedBy || 'Farid Shaikh',
      uploadedAt: new Date().toISOString().slice(0, 10),
      description: metadata.description || 'Uploaded via browser local demo handler.',
      previewUrl,
      previewText,
    });
  },
};
