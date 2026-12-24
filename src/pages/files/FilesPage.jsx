import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, FileText, FolderOpen, Image as ImageIcon, Plus, Search, Trash2, Upload } from 'lucide-react';
import { filesService } from '../../services/files.service.js';
import { clientsService } from '../../services/clients.service.js';
import { projectsService } from '../../services/projects.service.js';
import { FILE_CATEGORIES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate, formatFileSize } from '../../utils/formatters.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

export function FilesPage() {
  const { dataVersion, notify } = useAgency();
  const [files, setFiles] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMeta, setUploadMeta] = useState({
    name: '',
    category: 'Documents',
    clientId: '',
    projectId: '',
    description: '',
  });

  const [previewFile, setPreviewFile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileInputRef = useRef(null);

  const loadData = async () => {
    try {
      const [f, c, p] = await Promise.all([
        filesService.list(),
        clientsService.list(),
        projectsService.list(),
      ]);
      setFiles(f);
      setClients(c);
      setProjects(p);
    } catch (err) {
      notify(err.message || 'Failed to load files.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const clientMap = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      const okCat = categoryFilter === 'All' || f.category === categoryFilter;
      const okClient = clientFilter === 'All' || f.clientId === clientFilter;
      const okQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        (f.description || '').toLowerCase().includes(q) ||
        (clientMap[f.clientId]?.companyName || '').toLowerCase().includes(q);
      return okCat && okClient && okQuery;
    });
  }, [files, clientMap, search, categoryFilter, clientFilter]);

  const openUploadModal = () => {
    setSelectedFile(null);
    setUploadMeta({
      name: '',
      category: 'Documents',
      clientId: clients[0]?.id || '',
      projectId: projects[0]?.id || '',
      description: '',
    });
    setUploadOpen(true);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    let inferredCat = 'Other';
    if (file.type.startsWith('image/')) inferredCat = 'Images';
    else if (file.name.endsWith('.fig') || file.name.endsWith('.sketch')) inferredCat = 'Designs';
    else if (file.type === 'application/pdf' || file.name.endsWith('.txt') || file.name.endsWith('.doc'))
      inferredCat = 'Documents';

    setUploadMeta((prev) => ({
      ...prev,
      name: file.name,
      category: inferredCat,
    }));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      notify('Select a file to upload to Cloudinary.', 'error');
      return;
    }
    setUploading(true);
    try {
      await filesService.uploadLocalFile(selectedFile, uploadMeta);
      notify(`Uploaded "${uploadMeta.name || selectedFile.name}" via Cloudinary.`);
      setUploadOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'File upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = (file) => {
    if (file.secureUrl) {
      window.open(file.secureUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (file.previewText) {
      const blob = new Blob([file.previewText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    notify('No remote Cloudinary URL is attached to this seeded metadata record.', 'info');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await filesService.remove(deleteTarget.id);
      notify(`Removed file "${deleteTarget.name}".`, 'info');
      if (previewFile?.id === deleteTarget.id) setPreviewFile(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Failed to delete file.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="File Management"
        badge="CLOUDINARY BACKEND"
        subtitle="Server-authorized Cloudinary uploads with MongoDB metadata storage (no binaries stored in MongoDB)."
        actions={
          <button
            type="button"
            onClick={openUploadModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload File</span>
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {['All', ...FILE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#A3FF12] text-[#080B0A] font-bold'
                : 'bg-[#151A17] border border-white/[0.08] text-[#9CA3AF] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files by filename, description, or client..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A3FF12]"
        >
          <option value="All">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.companyName}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No files match your filters"
          description="Upload a file via Cloudinary or adjust your filters."
          actionLabel="Upload File"
          onAction={openUploadModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((file) => {
            const isImg = file.category === 'Images' || file.mimeType?.startsWith('image/');
            return (
              <div
                key={file.id}
                className="rounded-xl bg-[#151A17] border border-white/[0.08] hover:border-[#A3FF12]/50 transition-colors p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-9 h-9 rounded-lg bg-[#080B0A] border border-white/10 flex items-center justify-center text-[#A3FF12] shrink-0">
                      {isImg ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                    </div>
                    <StatusBadge value={file.category} tone="electric" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white truncate" title={file.name}>
                      {file.name}
                    </div>
                    <div className="text-xs text-[#9CA3AF] mt-0.5 truncate">
                      {clientMap[file.clientId]?.companyName || 'Internal'} &middot;{' '}
                      {projectMap[file.projectId]?.name || 'General'}
                    </div>
                  </div>
                  <p className="text-xs text-[#9CA3AF] line-clamp-2">{file.description}</p>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <div className="text-[11px] font-mono text-[#9CA3AF]">
                    {formatFileSize(file.size)} &middot; {formatDate(file.uploadedAt)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      title="Preview file"
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(file)}
                      title="Open / Download file"
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(file)}
                      title="Delete file"
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Asset to Cloudinary"
        subtitle="SECURE SERVER UPLOAD"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-6 rounded-xl border border-dashed border-white/20 hover:border-[#A3FF12] bg-[#080B0A] text-center cursor-pointer transition-colors"
          >
            <input ref={fileInputRef} type="file" onChange={handleFileInput} className="hidden" />
            <Plus className="w-6 h-6 text-[#A3FF12] mx-auto mb-2" />
            <div className="text-xs font-semibold text-white">
              {selectedFile ? selectedFile.name : 'Click to pick an image, PDF, or document (max 10 MB)'}
            </div>
            <div className="text-[11px] text-[#9CA3AF] mt-1">
              Validated on the server and stored in Cloudinary with metadata in MongoDB.
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Display Name">
              <input
                type="text"
                value={uploadMeta.name}
                onChange={(e) => setUploadMeta({ ...uploadMeta, name: e.target.value })}
                placeholder="Design_Mockup_v1.png"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Category">
              <select
                value={uploadMeta.category}
                onChange={(e) => setUploadMeta({ ...uploadMeta, category: e.target.value })}
                className={INPUT_CLASS}
              >
                {FILE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Client Association">
              <select
                value={uploadMeta.clientId}
                onChange={(e) => setUploadMeta({ ...uploadMeta, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None (Internal)</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Project Association">
              <select
                value={uploadMeta.projectId}
                onChange={(e) => setUploadMeta({ ...uploadMeta, projectId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Description">
            <textarea
              rows={2}
              value={uploadMeta.description}
              onChange={(e) => setUploadMeta({ ...uploadMeta, description: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Uploading...' : 'Upload to Cloudinary'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name || ''}
        subtitle={previewFile ? `${previewFile.code || previewFile.id} • ${previewFile.category}` : ''}
        footer={
          previewFile && (
            <button
              type="button"
              onClick={() => handleDownload(previewFile)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Open Asset
            </button>
          )
        }
      >
        {previewFile && (
          <div className="space-y-4 text-xs">
            {previewFile.secureUrl && previewFile.mimeType?.startsWith('image/') ? (
              <div className="rounded-xl bg-[#080B0A] border border-white/10 p-3 flex justify-center">
                <img
                  src={previewFile.secureUrl}
                  alt={previewFile.name}
                  className="max-h-72 rounded-lg object-contain"
                />
              </div>
            ) : previewFile.previewText ? (
              <pre className="p-4 rounded-xl bg-[#080B0A] border border-white/10 text-white/90 font-mono whitespace-pre-wrap overflow-x-auto">
                {previewFile.previewText}
              </pre>
            ) : (
              <div className="p-6 rounded-xl bg-[#080B0A] border border-white/10 text-center text-[#9CA3AF]">
                {previewFile.secureUrl
                  ? 'Cloudinary asset hosted remotely. Click Open Asset to view or download.'
                  : 'Metadata-only seeded record.'}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#080B0A] border border-white/[0.06]">
              <div>
                <span className="text-[#9CA3AF]">Client: </span>
                <span className="text-white">{clientMap[previewFile.clientId]?.companyName || 'Internal'}</span>
              </div>
              <div>
                <span className="text-[#9CA3AF]">Project: </span>
                <span className="text-white">{projectMap[previewFile.projectId]?.name || 'General'}</span>
              </div>
              <div>
                <span className="text-[#9CA3AF]">Uploaded By: </span>
                <span className="text-white">{previewFile.uploadedByName || 'Team'}</span>
              </div>
              <div>
                <span className="text-[#9CA3AF]">Size: </span>
                <span className="text-white font-mono">{formatFileSize(previewFile.size)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete File"
        message={`Permanently delete "${deleteTarget?.name}"${
          deleteTarget?.cloudinaryPublicId ? ' and its Cloudinary asset' : ''
        }?`}
      />
    </div>
  );
}
