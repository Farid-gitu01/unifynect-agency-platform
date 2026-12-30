import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  ExternalLink,
  Eye,
  Github,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { portfolioService } from '../../services/portfolio.service.js';
import { filesService } from '../../services/files.service.js';
import { PORTFOLIO_CATEGORIES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate } from '../../utils/formatters.js';
import { validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

const THEME_ACCENTS = {
  lime: 'border-[#A3FF12]/30 bg-gradient-to-br from-[#151A17] to-[#080B0A]',
  amber: 'border-amber-400/30 bg-gradient-to-br from-[#1B140F] to-[#080B0A]',
  emerald: 'border-emerald-400/30 bg-gradient-to-br from-[#0F1B15] to-[#080B0A]',
  slate: 'border-sky-400/30 bg-gradient-to-br from-[#111820] to-[#080B0A]',
  teal: 'border-teal-400/30 bg-gradient-to-br from-[#0E1918] to-[#080B0A]',
};

const VISIBILITY_STATUSES = ['Draft', 'Published', 'Archived'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

function isSafeHttpUrl(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeGithubUrl(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (host === 'github.com' || host === 'www.github.com')
    );
  } catch {
    return false;
  }
}

function getEffectiveStatus(item) {
  if (item.status && VISIBILITY_STATUSES.includes(item.status)) {
    return item.status;
  }
  return item.published ? 'Published' : 'Draft';
}

function getStatusTone(status) {
  if (status === 'Published') return 'green';
  if (status === 'Archived') return 'amber';
  return 'neutral';
}

const DEFAULT_FORM = {
  title: '',
  category: PORTFOLIO_CATEGORIES[0],
  description: '',
  coverTheme: 'lime',
  coverImageUrl: '',
  techStackText: 'React, Tailwind CSS, Vite',
  completionDate: new Date().toISOString().slice(0, 10),
  projectUrl: '',
  githubUrl: '',
  featured: false,
  status: 'Draft',
  isDemoShowcase: false,
};

function PortfolioCover({ item, onClick, className = 'h-40' }) {
  const [imgError, setImgError] = useState(false);
  const safeCover = item.coverImageUrl && isSafeHttpUrl(item.coverImageUrl) ? item.coverImageUrl : '';
  const showImage = Boolean(safeCover) && !imgError;

  useEffect(() => {
    setImgError(false);
  }, [item.coverImageUrl]);

  return (
    <div
      onClick={onClick}
      className={`relative ${className} border-b border-white/[0.08] overflow-hidden cursor-pointer ${
        THEME_ACCENTS[item.coverTheme] || THEME_ACCENTS.lime
      }`}
    >
      {showImage ? (
        <>
          <img
            src={safeCover}
            alt={item.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B0A]/90 via-[#080B0A]/25 to-[#080B0A]/40" />
        </>
      ) : null}

      <div className="absolute inset-0 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          {item.isDemoShowcase ? (
            <span className="px-2 py-0.5 rounded bg-[#080B0A]/85 border border-white/15 font-mono text-[10px] text-[#A3FF12]">
              CONCEPT
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded bg-[#080B0A]/85 border border-white/15 font-mono text-[10px] text-[#F5F7F2]/80">
              {item.code || 'PORTFOLIO'}
            </span>
          )}
          {item.featured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#080B0A]/80 text-[10px] font-mono text-amber-300">
              <Star className="w-3 h-3 fill-amber-300" /> FEATURED
            </span>
          )}
        </div>
        <div>
          <div className="text-[11px] font-mono text-[#F5F7F2]/75">{item.category}</div>
          <div className="font-display text-base font-bold text-white line-clamp-1">
            {item.title}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortfolioPage() {
  const { user, dataVersion, notify } = useAgency();
  const canManage = ['Admin', 'Manager'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  const [previewItem, setPreviewItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    try {
      setItems(await portfolioService.list());
    } catch (err) {
      notify(err.message || 'Unable to load portfolio projects.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const effectiveStatus = getEffectiveStatus(item);
      const okCat = categoryFilter === 'All' || item.category === categoryFilter;
      const okStatus = statusFilter === 'All' || effectiveStatus === statusFilter;
      const okQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.techStack || []).join(' ').toLowerCase().includes(q);
      return okCat && okStatus && okQuery;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...DEFAULT_FORM, completionDate: new Date().toISOString().slice(0, 10) });
    setErrors({});
    setUploadError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      category: item.category || PORTFOLIO_CATEGORIES[0],
      description: item.description || '',
      coverTheme: item.coverTheme || 'lime',
      coverImageUrl: item.coverImageUrl || '',
      techStackText: (item.techStack || []).join(', '),
      completionDate: item.completionDate || new Date().toISOString().slice(0, 10),
      projectUrl: item.projectUrl || '',
      githubUrl: item.githubUrl || '',
      featured: Boolean(item.featured),
      status: getEffectiveStatus(item),
      isDemoShowcase: Boolean(item.isDemoShowcase),
    });
    setErrors({});
    setUploadError('');
    setFormOpen(true);
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Please select a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setUploadError('Image must be 10 MB or smaller.');
      return;
    }

    setUploadingImage(true);
    try {
      const uploaded = await filesService.uploadLocalFile(file, {
        name: form.title.trim() ? `${form.title.trim()} Thumbnail` : file.name,
        category: 'Images',
        description: 'Portfolio project thumbnail',
      });
      if (!uploaded?.secureUrl) {
        throw new Error('Upload succeeded but no image URL was returned.');
      }
      setForm((prev) => ({ ...prev, coverImageUrl: uploaded.secureUrl }));
      notify('Thumbnail uploaded to Cloudinary.');
    } catch (err) {
      const msg =
        err.code === 'CLOUDINARY_NOT_CONFIGURED'
          ? 'Cloudinary is not configured yet. You can paste a valid https:// image URL instead.'
          : err.message || 'Unable to upload thumbnail.';
      setUploadError(msg);
      notify(msg, 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Project title' },
      { key: 'description', label: 'Description' },
    ]);

    const trimmedCover = form.coverImageUrl.trim();
    const trimmedProjectUrl = form.projectUrl.trim();
    const trimmedGithubUrl = form.githubUrl.trim();

    if (trimmedCover && !isSafeHttpUrl(trimmedCover)) {
      nextErrors.coverImageUrl = 'Thumbnail URL must start with http:// or https://.';
    }
    if (trimmedProjectUrl && !isSafeHttpUrl(trimmedProjectUrl)) {
      nextErrors.projectUrl = 'Enter a valid http:// or https:// URL.';
    }
    if (trimmedGithubUrl && !isSafeGithubUrl(trimmedGithubUrl)) {
      nextErrors.githubUrl = 'Enter a valid GitHub URL (e.g. https://github.com/org/repo).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const isPublished = form.status === 'Published';
    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      coverTheme: form.coverTheme,
      coverImageUrl: trimmedCover || null,
      techStack: form.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15),
      completionDate: form.completionDate,
      projectUrl: trimmedProjectUrl,
      githubUrl: trimmedGithubUrl,
      featured: Boolean(form.featured),
      status: form.status,
      published: isPublished,
      isDemoShowcase: Boolean(form.isDemoShowcase),
    };

    setSaving(true);
    try {
      if (editing) {
        await portfolioService.update(editing.id, payload);
        notify(`Updated portfolio project "${payload.title}".`);
      } else {
        await portfolioService.create(payload);
        notify(`Created portfolio project "${payload.title}" (${form.status}).`);
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to save portfolio project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    if (!canManage) return;
    const currentStatus = getEffectiveStatus(item);
    const nextStatus = currentStatus === 'Published' ? 'Draft' : 'Published';
    try {
      await portfolioService.update(item.id, {
        title: item.title,
        category: item.category,
        description: item.description,
        coverTheme: item.coverTheme || 'lime',
        coverImageUrl: item.coverImageUrl || null,
        techStack: item.techStack || [],
        completionDate: item.completionDate,
        projectUrl: item.projectUrl || '',
        githubUrl: item.githubUrl || '',
        featured: Boolean(item.featured),
        status: nextStatus,
        published: nextStatus === 'Published',
        isDemoShowcase: Boolean(item.isDemoShowcase),
      });
      notify(
        nextStatus === 'Published'
          ? `"${item.title}" is now live on the public website.`
          : `"${item.title}" moved to Draft and hidden from the public website.`
      );
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to update project visibility.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await portfolioService.remove(deleteTarget.id);
      notify(`Removed project "${deleteTarget.title}".`, 'info');
      if (previewItem?.id === deleteTarget.id) setPreviewItem(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to delete project.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Management"
        badge="SYNCED TO PUBLIC WEBSITE"
        subtitle="Only projects marked Published appear publicly on unifynect.vercel.app. Draft and Archived items remain private."
        actions={
          canManage ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Project</span>
            </button>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...PORTFOLIO_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#A3FF12] text-[#080B0A] font-bold'
                  : 'bg-[#151A17] border border-white/[0.08] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...VISIBILITY_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono cursor-pointer ${
                statusFilter === st
                  ? 'bg-white/15 text-white border border-[#A3FF12]/60'
                  : 'bg-[#151A17] border border-white/[0.08] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects by title, stack, or description..."
          className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No portfolio projects found"
          description={
            canManage
              ? 'Add a new portfolio project or adjust the active filters.'
              : 'No matching portfolio projects are available.'
          }
          actionLabel={canManage ? 'Add Project' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const effectiveStatus = getEffectiveStatus(item);
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#151A17] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
              >
                <PortfolioCover item={item} onClick={() => setPreviewItem(item)} />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <p className="text-xs text-[#9CA3AF] leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(item.techStack || []).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded bg-[#080B0A] border border-white/10 text-[10px] font-mono text-white/80"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => togglePublished(item)}
                        className="cursor-pointer"
                        title={
                          effectiveStatus === 'Published'
                            ? 'Click to unpublish (move to Draft)'
                            : 'Click to publish on the public website'
                        }
                      >
                        <StatusBadge value={effectiveStatus} tone={getStatusTone(effectiveStatus)} />
                      </button>
                    ) : (
                      <StatusBadge value={effectiveStatus} tone={getStatusTone(effectiveStatus)} />
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        aria-label={`Preview ${item.title}`}
                        className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.title}`}
                            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Project — ${editing.code || editing.title}` : 'Add Portfolio Project'}
        subtitle="PUBLIC PORTFOLIO"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Project Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Urban Roast Cafe Website"
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLASS}
              >
                {PORTFOLIO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Visibility Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLASS}
              >
                {VISIBILITY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Published'
                      ? 'Published (Visible publicly)'
                      : st === 'Archived'
                        ? 'Archived (Hidden)'
                        : 'Draft (Hidden)'}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Cover Theme (fallback)">
              <select
                value={form.coverTheme}
                onChange={(e) => setForm({ ...form, coverTheme: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="lime">Electric Green</option>
                <option value="amber">Warm Ember</option>
                <option value="emerald">Deep Emerald</option>
                <option value="slate">Architectural Slate</option>
                <option value="teal">Ocean Teal</option>
              </select>
            </FormField>
            <FormField label="Completion Date">
              <input
                type="date"
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          {/* Thumbnail Upload (Cloudinary) or URL */}
          <div className="space-y-2">
            <FormField label="Project Thumbnail (optional)" error={errors.coverImageUrl}>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/... or upload an image"
                  className={`${INPUT_CLASS} flex-1`}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleThumbnailUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs font-medium text-white hover:border-[#A3FF12] disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A3FF12]" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-[#A3FF12]" />
                  )}
                  <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                </button>
              </div>
            </FormField>

            {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}

            {form.coverImageUrl && isSafeHttpUrl(form.coverImageUrl) && (
              <div className="relative h-28 w-full sm:w-52 rounded-lg overflow-hidden border border-white/10 bg-[#080B0A]">
                <img
                  src={form.coverImageUrl}
                  alt="Thumbnail preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, coverImageUrl: '' })}
                  aria-label="Remove thumbnail"
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-[#080B0A]/85 border border-white/15 text-white hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Live Project URL (optional)" error={errors.projectUrl}>
              <input
                type="text"
                value={form.projectUrl}
                onChange={(e) => setForm({ ...form, projectUrl: e.target.value })}
                placeholder="https://example.com"
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="GitHub URL (optional)" error={errors.githubUrl}>
              <input
                type="text"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                placeholder="https://github.com/org/repo"
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <FormField label="Tech Stack (comma-separated)">
            <input
              type="text"
              value={form.techStackText}
              onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
              placeholder="React, Tailwind CSS, Vite"
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField label="Description" required error={errors.description}>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the project goals, design, and key features."
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="flex flex-wrap gap-6 text-xs text-white">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#A3FF12]"
              />
              <span>Featured Project</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDemoShowcase}
                onChange={(e) => setForm({ ...form, isDemoShowcase: e.target.checked })}
                className="accent-[#A3FF12]"
              />
              <span>Label as Concept Project</span>
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || ''}
        subtitle={
          previewItem
            ? `${previewItem.code || 'PROJECT'} • ${previewItem.category} • ${getEffectiveStatus(previewItem)}`
            : ''
        }
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-white/10">
              <PortfolioCover item={previewItem} className="h-52" />
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[#9CA3AF]">
              <span>
                {previewItem.isDemoShowcase ? 'Concept Project' : 'Portfolio Project'}
              </span>
              {previewItem.completionDate && (
                <span>Completed {formatDate(previewItem.completionDate)}</span>
              )}
            </div>
            <p className="text-sm text-white/90 leading-relaxed">{previewItem.description}</p>
            {(previewItem.techStack || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {previewItem.techStack.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded bg-[#080B0A] border border-white/10 text-xs font-mono text-white"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              {previewItem.projectUrl && isSafeHttpUrl(previewItem.projectUrl) && (
                <a
                  href={previewItem.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110"
                >
                  <span>Live Preview</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {previewItem.githubUrl && isSafeGithubUrl(previewItem.githubUrl) && (
                <a
                  href={previewItem.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs font-semibold text-white hover:border-[#A3FF12] hover:text-[#A3FF12]"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>GitHub</span>
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Portfolio Project"
        message={`Delete "${deleteTarget?.title}"? Published projects will also be removed from the public website immediately.`}
      />
    </div>
  );
}
