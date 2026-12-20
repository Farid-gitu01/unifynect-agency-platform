import { useEffect, useState } from 'react';
import { Pencil, Plus, RotateCcw, Shield, Trash2, UserCog } from 'lucide-react';
import { settingsService } from '../../services/settings.service.js';
import { DEMO_ROLES, ROLE_PERMISSIONS } from '../../constants/index.js';
import { useAgency } from '../../context/AgencyContext.jsx';
import { isValidEmail, validateRequiredFields } from '../../utils/validation.js';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';
import { UnifynectLogo } from '../../components/ui/UnifynectLogo.jsx';

export function SettingsPage() {
  const {
    settings,
    users,
    activeRole,
    setActiveRole,
    activeUser,
    bumpDataVersion,
    resetAllDemoData,
    notify,
  } = useAgency();

  const [tab, setTab] = useState('general');
  const [agencyForm, setAgencyForm] = useState({
    agencyName: 'UNIFYNECT',
    tagline: 'Connecting Ideas. Building Digital Experiences.',
    contactEmail: 'hello@unifynect.in',
    contactPhone: '+91 98204 51290',
    address: '',
    gstin: '',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST, UTC+05:30)',
    defaultTaxRate: 18,
  });

  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    designation: '',
  });

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'Developer',
    designation: '',
  });
  const [userErrors, setUserErrors] = useState({});
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    if (settings) setAgencyForm(settings);
  }, [settings]);

  useEffect(() => {
    if (activeUser) {
      setProfileForm({
        name: activeUser.name || '',
        email: activeUser.email || '',
        designation: activeUser.designation || '',
      });
    }
  }, [activeUser]);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    await settingsService.updateSettings({
      ...agencyForm,
      defaultTaxRate: Number(agencyForm.defaultTaxRate) || 18,
    });
    bumpDataVersion();
    notify('Saved agency general settings.');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!activeUser?.id) return;
    await settingsService.updateUser(activeUser.id, profileForm);
    bumpDataVersion();
    notify('Updated active profile settings.');
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({ name: '', email: '', role: 'Developer', designation: '' });
    setUserErrors({});
    setUserModalOpen(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      role: u.role,
      designation: u.designation || '',
    });
    setUserErrors({});
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const nextErrors = validateRequiredFields(userForm, [
      { key: 'name', label: 'Full name' },
      { key: 'email', label: 'Email' },
    ]);
    if (userForm.email && !isValidEmail(userForm.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setUserErrors(nextErrors);
      return;
    }

    if (editingUser) {
      await settingsService.updateUser(editingUser.id, userForm);
      notify(`Updated user ${userForm.name}.`);
    } else {
      await settingsService.createUser(userForm);
      notify(`Added user ${userForm.name} (${userForm.role}).`);
    }
    setUserModalOpen(false);
    bumpDataVersion();
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    await settingsService.deleteUser(deleteUserTarget.id);
    notify(`Removed demo user ${deleteUserTarget.name}.`, 'info');
    setDeleteUserTarget(null);
    bumpDataVersion();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & User Roles"
        badge="FRONTEND SIMULATION"
        subtitle="Configure Unifynect agency defaults, profile details, demo roles, and reset sample data."
        actions={
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#151A17] border border-white/15 text-xs font-medium text-white hover:border-[#A3FF12] hover:text-[#A3FF12] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'general', label: 'General Settings' },
          { id: 'profile', label: 'Profile Settings' },
          { id: 'roles', label: 'User & Role Management (Demo)' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
              tab === item.id
                ? 'bg-[#A3FF12] text-[#080B0A] font-bold'
                : 'bg-[#151A17] border border-white/[0.08] text-[#9CA3AF] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: General Settings */}
      {tab === 'general' && (
        <form
          onSubmit={handleSaveGeneral}
          className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5 max-w-3xl"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div>
              <div className="text-xs font-mono uppercase text-[#9CA3AF] mb-2">
                Agency Logo Placeholder
              </div>
              <UnifynectLogo />
            </div>
            <span className="text-[11px] font-mono text-[#72D92A]">BRAND LOCKED TO #A3FF12</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Agency Name">
              <input
                type="text"
                value={agencyForm.agencyName}
                onChange={(e) => setAgencyForm({ ...agencyForm, agencyName: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Tagline">
              <input
                type="text"
                value={agencyForm.tagline}
                onChange={(e) => setAgencyForm({ ...agencyForm, tagline: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Contact Email">
              <input
                type="email"
                value={agencyForm.contactEmail}
                onChange={(e) => setAgencyForm({ ...agencyForm, contactEmail: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Contact Phone">
              <input
                type="text"
                value={agencyForm.contactPhone}
                onChange={(e) => setAgencyForm({ ...agencyForm, contactPhone: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Currency">
              <input
                type="text"
                value={agencyForm.currency}
                onChange={(e) => setAgencyForm({ ...agencyForm, currency: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Timezone">
              <input
                type="text"
                value={agencyForm.timezone}
                onChange={(e) => setAgencyForm({ ...agencyForm, timezone: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="GSTIN (Demo)">
              <input
                type="text"
                value={agencyForm.gstin || ''}
                onChange={(e) => setAgencyForm({ ...agencyForm, gstin: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
            <FormField label="Default GST Rate (%)">
              <input
                type="number"
                value={agencyForm.defaultTaxRate}
                onChange={(e) => setAgencyForm({ ...agencyForm, defaultTaxRate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <FormField label="Studio Address">
            <input
              type="text"
              value={agencyForm.address || ''}
              onChange={(e) => setAgencyForm({ ...agencyForm, address: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
            >
              Save General Settings
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Profile Settings */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5 max-w-2xl"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-white/[0.08]">
            <div className="w-14 h-14 rounded-xl bg-[#A3FF12]/15 border border-[#A3FF12]/40 text-[#A3FF12] font-display text-xl font-bold flex items-center justify-center">
              {activeUser?.avatarInitials || 'FS'}
            </div>
            <div>
              <div className="text-base font-bold text-white">{activeUser?.name}</div>
              <div className="text-xs text-[#9CA3AF]">
                Active Demo Role: <span className="text-[#A3FF12] font-mono">{activeRole}</span>
              </div>
            </div>
          </div>

          <FormField label="Full Name">
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Email">
            <input
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Role / Designation">
            <input
              type="text"
              value={profileForm.designation}
              onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
          >
            Update Profile
          </button>
        </form>
      )}

      {/* Tab 3: User & Role Management (Demo) */}
      {tab === 'roles' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-[#151A17] border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
            <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Frontend Role Simulation Only:</strong> Switching roles changes navigation and module visibility in the browser UI. Real JWT &amp; HTTP-only cookie enforcement will be implemented in the future Express + MongoDB backend.
            </span>
          </div>

          {/* Role Permission Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {DEMO_ROLES.map((role) => {
              const isCurrent = activeRole === role;
              return (
                <div
                  key={role}
                  className={`rounded-xl bg-[#151A17] border p-4 flex flex-col justify-between gap-3 ${
                    isCurrent ? 'border-[#A3FF12]' : 'border-white/[0.08]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-display text-sm font-bold text-white">{role}</span>
                      {isCurrent && <StatusBadge value="Active" />}
                    </div>
                    <ul className="space-y-1.5 text-[11px] text-[#9CA3AF] list-disc list-inside">
                      {ROLE_PERMISSIONS[role].map((perm, idx) => (
                        <li key={idx}>{perm}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRole(role);
                      notify(`Switched demo navigation role to ${role}.`, 'info');
                    }}
                    className={`w-full py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      isCurrent
                        ? 'bg-[#A3FF12]/15 text-[#A3FF12] border border-[#A3FF12]/30'
                        : 'bg-[#080B0A] text-white border border-white/10 hover:border-[#A3FF12]'
                    }`}
                  >
                    {isCurrent ? 'Current Demo Role' : `Simulate ${role}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Team & Demo User Listing */}
          <div className="rounded-xl bg-[#151A17] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#A3FF12]" />
                <h3 className="font-display text-base font-bold text-white">
                  Demo Users ({users.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={openAddUser}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add User
              </button>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#080B0A] border border-white/10 text-[#A3FF12] font-display text-xs font-bold flex items-center justify-center">
                      {u.avatarInitials}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white">{u.name}</div>
                      <div className="text-xs text-[#9CA3AF]">
                        {u.email} &middot; {u.designation || u.role}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={u.role} tone={u.role === 'Admin' ? 'electric' : 'blue'} />
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {users.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDeleteUserTarget(u)}
                        className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit Demo User — ${editingUser.id}` : 'Add Demo User'}
        subtitle="ROLE ASSIGNMENT"
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <FormField label="Full Name" required error={userErrors.name}>
            <input
              type="text"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Email" required error={userErrors.email}>
            <input
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Role">
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className={INPUT_CLASS}
              >
                {DEMO_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Designation">
              <input
                type="text"
                value={userForm.designation}
                onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#080B0A] border border-white/15 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {editingUser ? 'Save User' : 'Add User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete Demo User"
        message={`Remove ${deleteUserTarget?.name} from demo users?`}
      />

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetAllDemoData}
        title="Reset All Demo Data"
        message="This restores all 16 modules (clients, leads, projects, tasks, proposals, contracts, invoices, payments, files, messages, calendar, expenses, portfolio, users) back to the original Unifynect seed dataset."
        confirmLabel="Reset Demo Data"
        tone="primary"
      />
    </div>
  );
}
