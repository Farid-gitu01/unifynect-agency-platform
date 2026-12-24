import { useEffect, useState } from 'react';
import { Pencil, Plus, Shield, Trash2, UserCog } from 'lucide-react';
import { settingsService } from '../../services/settings.service.js';
import { clientsService } from '../../services/clients.service.js';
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
  const { settings, users, activeRole, activeUser, refreshUser, bumpDataVersion, notify } =
    useAgency();

  const [tab, setTab] = useState('general');
  const [clients, setClients] = useState([]);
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
    designation: '',
  });

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Staff',
    designation: '',
    clientId: '',
    status: 'Active',
  });
  const [userErrors, setUserErrors] = useState({});
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  useEffect(() => {
    if (settings) setAgencyForm(settings);
  }, [settings]);

  useEffect(() => {
    if (activeUser) {
      setProfileForm({
        name: activeUser.name || '',
        designation: activeUser.designation || '',
      });
    }
  }, [activeUser]);

  useEffect(() => {
    if (activeRole === 'Admin') {
      clientsService.list().then(setClients).catch(() => {});
    }
  }, [activeRole]);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    try {
      await settingsService.updateSettings({
        ...agencyForm,
        defaultTaxRate: Number(agencyForm.defaultTaxRate) || 18,
      });
      bumpDataVersion();
      notify('Saved agency settings to MongoDB.');
    } catch (err) {
      notify(err.message || 'Unable to save settings.', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await settingsService.updateOwnProfile(profileForm);
      await refreshUser();
      notify('Updated your profile.');
    } catch (err) {
      notify(err.message || 'Unable to update profile.', 'error');
    }
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'Staff',
      designation: '',
      clientId: '',
      status: 'Active',
    });
    setUserErrors({});
    setUserModalOpen(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      designation: u.designation || '',
      clientId: u.clientId || '',
      status: u.status || 'Active',
    });
    setUserErrors({});
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const required = [
      { key: 'name', label: 'Full name' },
      { key: 'email', label: 'Email' },
    ];
    if (!editingUser) {
      required.push({ key: 'password', label: 'Initial password' });
    }
    const nextErrors = validateRequiredFields(userForm, required);
    if (userForm.email && !isValidEmail(userForm.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (userForm.password && userForm.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setUserErrors(nextErrors);
      return;
    }

    const payload = {
      name: userForm.name,
      email: userForm.email,
      role: userForm.role,
      designation: userForm.designation,
      status: userForm.status,
      clientId: userForm.role === 'Client' ? userForm.clientId || null : null,
      ...(userForm.password ? { password: userForm.password } : {}),
    };

    try {
      if (editingUser) {
        await settingsService.updateUser(editingUser.id, payload);
        notify(`Updated user ${userForm.name}.`);
      } else {
        await settingsService.createUser(payload);
        notify(`Created user ${userForm.name} (${userForm.role}).`);
      }
      setUserModalOpen(false);
      bumpDataVersion();
    } catch (err) {
      notify(err.message || 'Unable to save user.', 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await settingsService.deleteUser(deleteUserTarget.id);
      notify(`Deleted user ${deleteUserTarget.name}.`, 'info');
      setDeleteUserTarget(null);
      bumpDataVersion();
    } catch (err) {
      notify(err.message || 'Unable to delete user.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & User Roles"
        badge="RBAC ENFORCED"
        subtitle="Configure Unifynect agency defaults, your profile, and server-authenticated team/client accounts."
      />

      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'general', label: 'General Settings' },
          { id: 'profile', label: 'Profile Settings' },
          { id: 'roles', label: 'User & Role Management' },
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

      {tab === 'general' && (
        <form
          onSubmit={handleSaveGeneral}
          className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5 max-w-3xl"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div>
              <div className="text-xs font-mono uppercase text-[#9CA3AF] mb-2">Agency Branding</div>
              <UnifynectLogo />
            </div>
            <span className="text-[11px] font-mono text-[#72D92A]">MONGODB PERSISTED</span>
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
            <FormField label="GSTIN">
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

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl bg-[#151A17] border border-white/[0.08] p-6 space-y-5 max-w-2xl"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-white/[0.08]">
            <div className="w-14 h-14 rounded-xl bg-[#A3FF12]/15 border border-[#A3FF12]/40 text-[#A3FF12] font-display text-xl font-bold flex items-center justify-center">
              {activeUser?.avatarInitials || 'UN'}
            </div>
            <div>
              <div className="text-base font-bold text-white">{activeUser?.name}</div>
              <div className="text-xs text-[#9CA3AF]">
                Authenticated Role: <span className="text-[#A3FF12] font-mono">{activeRole}</span>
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
          <FormField label="Email (Managed by Admin)">
            <input type="email" value={activeUser?.email || ''} disabled className={INPUT_CLASS} />
          </FormField>
          <FormField label="Designation">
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

      {tab === 'roles' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-[#151A17] border border-[#A3FF12]/30 flex items-start gap-3 text-xs text-white/90">
            <Shield className="w-4 h-4 text-[#A3FF12] shrink-0 mt-0.5" />
            <span>
              <strong>Server-Side Authorization Active:</strong> Permissions are enforced on every Express API route via HTTP-only JWT verification and role middleware.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
            {DEMO_ROLES.map((role) => (
              <div
                key={role}
                className={`rounded-xl bg-[#151A17] border p-4 space-y-2 ${
                  activeRole === role ? 'border-[#A3FF12]' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-white">{role}</span>
                  {activeRole === role && <StatusBadge value="Active" />}
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#9CA3AF] list-disc list-inside">
                  {(ROLE_PERMISSIONS[role] || []).map((perm, idx) => (
                    <li key={idx}>{perm}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#151A17] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#A3FF12]" />
                <h3 className="font-display text-base font-bold text-white">
                  System Users ({users.length})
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
                    {u.id !== activeUser?.id && (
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

      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit User — ${editingUser.code || editingUser.name}` : 'Create User Account'}
        subtitle="USER & ROLE MANAGEMENT"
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
          <FormField
            label={editingUser ? 'New Password (optional)' : 'Password (min 8 chars)'}
            required={!editingUser}
            error={userErrors.password}
          >
            <input
              type="password"
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              placeholder={editingUser ? 'Leave blank to keep existing password' : 'Minimum 8 characters'}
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
            <FormField label="Status">
              <select
                value={userForm.status}
                onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </FormField>
          </div>
          {userForm.role === 'Client' && (
            <FormField label="Linked Client Record">
              <select
                value={userForm.clientId}
                onChange={(e) => setUserForm({ ...userForm, clientId: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </FormField>
          )}
          <FormField label="Designation">
            <input
              type="text"
              value={userForm.designation}
              onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })}
              className={INPUT_CLASS}
            />
          </FormField>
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
              {editingUser ? 'Save User' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete User Account"
        message={`Permanently remove ${deleteUserTarget?.name} (${deleteUserTarget?.email})?`}
      />
    </div>
  );
}
