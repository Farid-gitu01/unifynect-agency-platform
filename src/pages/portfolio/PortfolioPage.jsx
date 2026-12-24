import { useEffect, useMemo, useState } from 'react';
import { Briefcase, ExternalLink, Eye, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { portfolioService } from '../../services/portfolio.service.js';
import { PORTFOLIO_CATEGORIES } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { formatDate } from '../../utils/formatters.js';
import { isValidUrl, validateRequiredFields } from '../../utils/validation.js';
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

export function PortfolioPage() {
  const { dataVersion, notify } = useAgency();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: PORTFOLIO_CATEGORIES[0],
    description: '',
    coverTheme: 'lime',
    techStackText: 'React, Tailwind CSS, Vite',
    completionDate: new Date().toISOString().slice(0, 10),
    projectUrl: 'https://demo.unifynect.in',
    featured: true,
    published: true,
  });
  const [errors, setErrors] = useState({});
  const [previewItem, setPreviewItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    setItems(await portfolioService.list());
  };

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const okCat = categoryFilter === 'All' || item.category === categoryFilter;
      const okQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.techStack || []).join(' ').toLowerCase().includes(q);
      return okCat && okQuery;
    });
  }, [items, search, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      category: PORTFOLIO_CATEGORIES[0],
      description: '',
      coverTheme: 'lime',
      techStackText: 'React, Tailwind CSS, Vite',
      completionDate: new Date().toISOString().slice(0, 10),
      projectUrl: 'https://demo.unifynect.in',
      featured: true,
      published: true,
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      ...item,
      techStackText: (item.techStack || []).join(', '),
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(form, [
      { key: 'title', label: 'Showcase title' },
      { key: 'description', label: 'Description' },
    ]);
    if (form.projectUrl && !isValidUrl(form.projectUrl)) {
      nextErrors.projectUrl = 'Enter a valid URL (e.g. https://demo.unifynect.in).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      title: form.title.includes('Demo') ? form.title : `${form.title} (Demo Showcase)`,
      category: form.category,
      description: form.description,
      coverTheme: form.coverTheme,
      techStack: form.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      completionDate: form.completionDate,
      projectUrl: form.projectUrl,
      featured: Boolean(form.featured),
      published: Boolean(form.published),
      isDemoShowcase: true,
    };

    try {
      if (editing) {
        await portfolioService.update(editing.id, payload);
        notify(`Updated demo showcase "${payload.title}".`);
      } else {
        await portfolioService.create(payload);
        notify(`Added demo showcase "${payload.title}".`);
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to save showcase.', 'error');
    }
  };

  const togglePublished = async (item) => {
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
        featured: Boolean(item.featured),
        published: !item.published,
        isDemoShowcase: true,
      });
      notify(`${item.title} marked as ${!item.published ? 'Published (Demo)' : 'Draft'}.`);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to update showcase status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await portfolioService.remove(deleteTarget.id);
      notify(`Removed showcase ${deleteTarget.code || deleteTarget.id}.`, 'info');
      if (previewItem?.id === deleteTarget.id) setPreviewItem(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Unable to delete showcase.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Management"
        badge="DEMO SHOWCASE CONCEPTS"
        subtitle="Manage sample showcase concepts across business, e-commerce, portfolio, and agency websites (not live client claims)."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Showcase</span>
          </button>
        }
      />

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

      <div className="relative">
        <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search showcases by title, stack, or description..."
          className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#151A17] border border-white/10 text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No showcase items found"
          description="Add a new sample portfolio showcase or reset filters."
          actionLabel="Add Showcase"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#151A17] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
            >
              {/* Geometric Concept Cover */}
              <div
                onClick={() => setPreviewItem(item)}
                className={`h-40 p-5 border-b border-white/[0.08] flex flex-col justify-between cursor-pointer ${
                  THEME_ACCENTS[item.coverTheme] || THEME_ACCENTS.lime
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#080B0A]/80 border border-white/15 font-mono text-[10px] text-[#A3FF12]">
                    DEMO SHOWCASE
                  </span>
                  {item.featured && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                      <Star className="w-3 h-3 fill-amber-300" /> FEATURED
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-[11px] font-mono text-[#9CA3AF]">{item.category}</div>
                  <div className="font-display text-base font-bold text-white line-clamp-1">
                    {item.title}
                  </div>
                </div>
              </div>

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
                  <button
                    type="button"
                    onClick={() => togglePublished(item)}
                    className="cursor-pointer"
                    title="Toggle published demo status"
                  >
                    <StatusBadge
                      value={item.published ? 'Published (Demo)' : 'Draft'}
                      tone={item.published ? 'green' : 'neutral'}
                    />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-[#A3FF12] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Showcase — ${editing.id}` : 'Add Demo Showcase'}
        subtitle="PORTFOLIO CONCEPT"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Project Title" required error={errors.title}>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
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
            <FormField label="Cover Theme">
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
            <FormField label="Demo URL" error={errors.projectUrl}>
              <input
                type="text"
                value={form.projectUrl}
                onChange={(e) => setForm({ ...form, projectUrl: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Tech Stack (comma-separated)">
            <input
              type="text"
              value={form.techStackText}
              onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Description" required error={errors.description}>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              <span>Featured Showcase</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="accent-[#A3FF12]"
              />
              <span>Published (Demo)</span>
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
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {editing ? 'Save Showcase' : 'Add Showcase'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Showcase Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || ''}
        subtitle={previewItem ? `${previewItem.id} • ${previewItem.category}` : ''}
      >
        {previewItem && (
          <div className="space-y-4">
            <div
              className={`rounded-xl p-6 border ${
                THEME_ACCENTS[previewItem.coverTheme] || THEME_ACCENTS.lime
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="px-2.5 py-0.5 rounded bg-[#080B0A] border border-[#A3FF12]/40 font-mono text-[10px] text-[#A3FF12]">
                  SAMPLE CONCEPT SHOWCASE
                </span>
                <span className="text-xs font-mono text-[#9CA3AF]">
                  Completed {formatDate(previewItem.completionDate)}
                </span>
              </div>
              <p className="text-sm text-white/90 leading-relaxed">{previewItem.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(previewItem.techStack || []).map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded bg-[#080B0A] border border-white/10 text-xs font-mono text-white"
                >
                  {t}
                </span>
              ))}
            </div>
            {previewItem.projectUrl && (
              <div className="p-3 rounded-lg bg-[#080B0A] border border-white/[0.06] flex items-center justify-between text-xs">
                <span className="font-mono text-[#9CA3AF] truncate">{previewItem.projectUrl}</span>
                <span className="inline-flex items-center gap-1 text-[#A3FF12]">
                  Demo Concept URL <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Showcase"
        message={`Delete portfolio showcase "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
