import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Store,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDateShort, generateSecurePassword } from '../lib/format';
import { BRAND } from '../config/brand';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import ImageUploader from '../components/ImageUploader';
import ChangePasswordCard from '../components/ChangePasswordCard';
import Toast from '../components/Toast';

const EMPTY_FORM = {
  name: '',
  stallCode: '',
  tagline: '',
  locationHint: '',
  description: '',
  username: '',
  email: '',
  password: '',
  isActive: true,
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('stalls');
  const [overview, setOverview] = useState({
    totalStalls: 0,
    activeStalls: 0,
    totalMenuItems: 0,
    totalBestSellers: 0,
    cloudinaryConfigured: true,
  });
  const [stalls, setStalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStall, setEditingStall] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetSaving, setResetSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__royalToastTimer);
    window.__royalToastTimer = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewData, stallsData] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch('/api/admin/stalls'),
      ]);
      setOverview(overviewData);
      setStalls(stallsData.stalls || []);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredStalls = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stalls;
    return stalls.filter((s) => {
      const hay = `${s.name} ${s.stallCode} ${s.owner?.username || ''} ${s.owner?.email || ''} ${s.locationHint || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [stalls, search]);

  const openCreateModal = async () => {
    setEditingStall(null);
    setFormError('');
    setImageFile(null);
    setRemoveExistingImage(false);
    setShowPassword(true);
    setForm({ ...EMPTY_FORM, password: generateSecurePassword(12) });
    setModalOpen(true);

    try {
      const { stallCode } = await apiFetch('/api/admin/suggest-code');
      setForm((prev) => ({
        ...prev,
        stallCode: prev.stallCode || stallCode,
      }));
    } catch {
      // Optional suggestion
    }
  };

  const openEditModal = (stall) => {
    setEditingStall(stall);
    setFormError('');
    setImageFile(null);
    setRemoveExistingImage(false);
    setShowPassword(false);
    setForm({
      name: stall.name || '',
      stallCode: stall.stallCode || '',
      tagline: stall.tagline || '',
      locationHint: stall.locationHint || '',
      description: stall.description || '',
      username: stall.owner?.username || '',
      email: stall.owner?.email || '',
      password: '',
      isActive: stall.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSaveStall = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      if (form.stallCode.trim()) fd.append('stallCode', form.stallCode.trim().toUpperCase());
      fd.append('tagline', form.tagline.trim());
      fd.append('locationHint', form.locationHint.trim());
      fd.append('description', form.description.trim());
      fd.append('username', form.username.trim().toLowerCase());
      fd.append('email', form.email.trim().toLowerCase());

      if (form.password) fd.append('password', form.password);
      if (editingStall) {
        fd.append('isActive', String(form.isActive));
        if (removeExistingImage) fd.append('removeImage', 'true');
      }
      if (imageFile) fd.append('image', imageFile);

      if (editingStall) {
        await apiFetch(`/api/admin/stalls/${editingStall._id}`, {
          method: 'PATCH',
          body: fd,
        });
        showToast(`Updated "${form.name.trim()}".`);
        setModalOpen(false);
      } else {
        const res = await apiFetch('/api/admin/stalls', {
          method: 'POST',
          body: fd,
        });
        setModalOpen(false);
        setCreatedCredentials({
          stallName: res.stall.name,
          stallCode: res.stall.stallCode,
          username: form.username.trim().toLowerCase(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        });
        setCopiedKey(false);
        showToast(`Created stall "${res.stall.name}"!`);
      }

      await loadData();
    } catch (err) {
      setFormError(err.message || 'Could not save stall.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (stall) => {
    try {
      await apiFetch(`/api/admin/stalls/${stall._id}`, {
        method: 'PATCH',
        body: { isActive: !stall.isActive },
      });
      showToast(
        `${stall.name} is now ${!stall.isActive ? 'live on Home Page' : 'hidden'}.`
      );
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPassword.length < 6) return;
    setResetSaving(true);
    try {
      await apiFetch(`/api/admin/stalls/${resetTarget._id}/reset-password`, {
        method: 'POST',
        body: { newPassword: resetPassword },
      });
      setCreatedCredentials({
        stallName: resetTarget.name,
        stallCode: resetTarget.stallCode,
        username: resetTarget.owner?.username || '',
        email: resetTarget.owner?.email || '',
        password: resetPassword,
      });
      setCopiedKey(false);
      setResetTarget(null);
      setResetPassword('');
      showToast('Stall password updated.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setResetSaving(false);
    }
  };

  const handleDeleteStall = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/admin/stalls/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      showToast(res.message || 'Stall removed.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const copyCredentialsText = async () => {
    if (!createdCredentials) return;
    const text = [
      `Stall: ${createdCredentials.stallName}`,
      `Login URL: ${window.location.origin}/login`,
      `Stall ID: ${createdCredentials.stallCode}`,
      `Username: ${createdCredentials.username}`,
      `Email: ${createdCredentials.email}`,
      `Password: ${createdCredentials.password}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2500);
    } catch {
      showToast('Could not copy automatically — please copy manually.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      {/* Header Row */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-gold">
            Admin Console
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Manage Stalls
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-royal-border bg-[#111c30] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('stalls')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                tab === 'stalls'
                  ? 'bg-[#1f2f4a] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Stalls
            </button>
            <button
              type="button"
              onClick={() => setTab('security')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                tab === 'security'
                  ? 'bg-[#1f2f4a] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Security
            </button>
          </div>

          {tab === 'stalls' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="royal-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              Add Stall
            </button>
          )}
        </div>
      </div>

      {!overview.cloudinaryConfigured && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>Cloudinary not configured yet.</strong> Add{' '}
            <code className="rounded bg-amber-500/20 px-1 text-xs">CLOUDINARY_*</code> keys in{' '}
            <code>.env</code> / Render to enable photo uploads.
          </span>
        </div>
      )}

      {/* Compact KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total Stalls', value: overview.totalStalls, icon: Store },
          { label: 'Active', value: overview.activeStalls, icon: Check },
          { label: 'Menu Items', value: overview.totalMenuItems, icon: UtensilsCrossed },
          { label: 'Top Sellers', value: overview.totalBestSellers, icon: Sparkles },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="royal-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-royal-parchment text-royal-gold-light">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">{label}</p>
              <p className="text-xl font-bold leading-tight text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {tab === 'security' ? (
        <ChangePasswordCard title="Change Admin Password" />
      ) : (
        <>
          <div className="mb-5 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search stalls, ID, username..."
                className="royal-input !py-2 !pl-9"
              />
            </div>
            <p className="text-xs text-slate-400">
              Stall login:{' '}
              <code className="rounded bg-[#1f2f4a] px-1.5 py-0.5 text-royal-gold-light">
                /login
              </code>
            </p>
          </div>

          {loading ? (
            <div className="flex min-h-[200px] items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-royal-gold" />
            </div>
          ) : filteredStalls.length === 0 ? (
            <div className="royal-card rounded-2xl p-10 text-center">
              <Store className="mx-auto mb-3 h-9 w-9 text-slate-500" />
              <h3 className="text-lg font-semibold text-white">
                {search ? 'No stalls match your search' : 'No stalls added yet'}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Add your first stall with its photo and owner login details.
              </p>
              {!search && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="royal-btn-gold mt-5 inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-bold"
                >
                  <Plus className="h-4 w-4" />
                  Add First Stall
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStalls.map((stall) => (
                <article
                  key={stall._id}
                  className={`royal-card flex flex-col rounded-2xl p-3 ${
                    stall.isActive ? '' : 'opacity-65'
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#062f65]">
                    {stall.imageUrl ? (
                      <img
                        src={stall.imageUrl}
                        alt={stall.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-4">
                        <img
                          src={BRAND.emblemSrc}
                          alt=""
                          className="h-14 w-14 object-contain opacity-90"
                        />
                      </div>
                    )}
                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                      <span className="rounded-md bg-[#091324]/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-royal-gold-light backdrop-blur">
                        {stall.stallCode}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          stall.isActive
                            ? 'bg-emerald-500/85 text-[#062016]'
                            : 'bg-slate-700/90 text-slate-200'
                        }`}
                      >
                        {stall.isActive ? 'Live' : 'Hidden'}
                      </span>
                    </div>
                    <Link
                      to={`/stalls/${stall.slug}`}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur hover:bg-black/75"
                    >
                      View <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  </div>

                  <div className="flex flex-1 flex-col px-0.5 pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-white">
                          {stall.name}
                        </h3>
                        {stall.tagline && (
                          <p className="truncate text-xs text-slate-400">{stall.tagline}</p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-md bg-[#1f2f4a] px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        {stall.menuCount} items
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 rounded-xl border border-royal-border/80 bg-[#0d182b] p-2.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Username</span>
                        <span className="font-mono font-semibold text-slate-200">
                          {stall.owner?.username || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Email</span>
                        <span className="truncate text-slate-300">
                          {stall.owner?.email || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Last login</span>
                        <span className="text-slate-400">
                          {formatDateShort(stall.owner?.lastLoginAt)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(stall)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-royal-border bg-[#1f2f4a] px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-royal-gold/60"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(stall);
                          setResetPassword(generateSecurePassword(12));
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-royal-border bg-[#111c30] px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-royal-gold/60 hover:text-white"
                      >
                        <KeyRound className="h-3 w-3" />
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(stall)}
                        className="rounded-lg border border-royal-border bg-[#111c30] px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-royal-gold/60 hover:text-white"
                      >
                        {stall.isActive ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(stall)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-500/35 bg-red-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                        aria-label={`Remove ${stall.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Stall Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingStall ? `Edit Stall — ${editingStall.name}` : 'Add New Stall'}
        subtitle={
          editingStall
            ? 'Update stall details, photo, or owner login credentials.'
            : 'Creates the stall and a secure login account for its owner.'
        }
        size="max-w-2xl"
      >
        <form onSubmit={handleSaveStall} className="space-y-4">
          <ImageUploader
            label="Stall Photo"
            existingUrl={editingStall?.imageUrl || ''}
            file={imageFile}
            onFileSelect={setImageFile}
            onRemoveExisting={setRemoveExistingImage}
          />

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Stall Name *
              </label>
              <input
                type="text"
                className="royal-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Burger House"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Stall ID *
              </label>
              <input
                type="text"
                className="royal-input font-mono uppercase"
                value={form.stallCode}
                onChange={(e) => setForm({ ...form, stallCode: e.target.value.toUpperCase() })}
                placeholder="STALL-01"
                required
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tagline (optional)
              </label>
              <input
                type="text"
                className="royal-input"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="e.g. Burgers, fries & shakes"
                maxLength={140}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Counter / Location
              </label>
              <input
                type="text"
                className="royal-input"
                value={form.locationHint}
                onChange={(e) => setForm({ ...form, locationHint: e.target.value })}
                placeholder="e.g. Counter 1"
                maxLength={80}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Description (optional)
            </label>
            <textarea
              className="royal-input min-h-[65px]"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short note shown on the stall's menu page..."
              maxLength={500}
            />
          </div>

          <div className="rounded-xl border border-royal-border bg-[#0d182b] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-royal-gold-light" />
                <h4 className="text-sm font-bold text-white">Stall Login Credentials</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, password: generateSecurePassword(12) }));
                  setShowPassword(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-royal-border bg-[#1f2f4a] px-2.5 py-1 text-[11px] font-semibold text-royal-gold-light hover:border-royal-gold/60"
              >
                <RefreshCw className="h-3 w-3" />
                Generate
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Username *
                </label>
                <input
                  type="text"
                  className="royal-input font-mono text-sm"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="burger_house"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email *
                </label>
                <input
                  type="email"
                  className="royal-input text-sm"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="stall@example.com"
                  required
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                {editingStall ? 'New Password (blank = keep current)' : 'Password *'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="royal-input pr-10 font-mono text-sm"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingStall ? 'Unchanged' : 'Min 6 characters'}
                  required={!editingStall}
                  minLength={form.password ? 6 : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {editingStall && (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 accent-[#c1ab5f]"
              />
              Visible on Home Page (unchecking also pauses stall login)
            </label>
          )}

          {formError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2.5 text-sm text-red-300">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-royal-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="rounded-xl border border-royal-border px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-royal-parchment"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="royal-btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editingStall ? 'Save Changes' : 'Create Stall'}
            </button>
          </div>
        </form>
      </Modal>

      {/* One-time Credentials Modal */}
      <Modal
        open={Boolean(createdCredentials)}
        onClose={() => setCreatedCredentials(null)}
        title="Save & Share Credentials"
        subtitle="Passwords are encrypted in MongoDB and won't be shown again."
        size="max-w-md"
      >
        {createdCredentials && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-royal-border bg-[#0d182b] p-4 font-mono text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Stall:</span>
                <span className="font-sans font-bold text-white">
                  {createdCredentials.stallName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Stall ID:</span>
                <span className="font-bold text-royal-gold-light">
                  {createdCredentials.stallCode}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Username:</span>
                <span className="text-slate-100">{createdCredentials.username}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Email:</span>
                <span className="truncate text-slate-200">{createdCredentials.email}</span>
              </div>
              <div className="flex justify-between gap-2 border-t border-royal-border pt-2">
                <span className="text-slate-400">Password:</span>
                <span className="font-bold text-emerald-400">
                  {createdCredentials.password}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={copyCredentialsText}
                className="royal-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey ? 'Copied!' : 'Copy Details'}
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="rounded-xl border border-royal-border px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-royal-parchment"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => !resetSaving && setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.name || ''}`}
        size="max-w-md"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              New Password
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                className="royal-input font-mono text-sm"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                minLength={6}
                required
              />
              <button
                type="button"
                onClick={() => setResetPassword(generateSecurePassword(12))}
                className="shrink-0 rounded-xl border border-royal-border bg-[#1f2f4a] px-3 text-royal-gold-light hover:border-royal-gold/60"
                title="Generate new password"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="rounded-xl border border-royal-border px-4 py-2 text-sm font-semibold text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetSaving}
              className="royal-btn-gold rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-60"
            >
              {resetSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteStall}
        loading={deleting}
        title="Remove Stall Permanently?"
        message={`Removing "${deleteTarget?.name}" will delete its stall page, owner login credentials, all menu items, and its uploaded photos from Cloudinary.`}
        confirmLabel="Remove Stall"
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
