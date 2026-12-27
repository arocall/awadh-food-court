import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Shield,
  Sparkles,
  Store,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import ImageUploader from '../components/ImageUploader';
import VegBadge from '../components/VegBadge';
import ChangePasswordCard from '../components/ChangePasswordCard';
import Toast from '../components/Toast';

const CATEGORY_SUGGESTIONS = [
  'Specials',
  'Starters',
  'Main Course',
  'Breads',
  'Rice & Biryani',
  'Snacks & Chaat',
  'Beverages',
  'Desserts',
  'Combos',
];

const EMPTY_ITEM_FORM = {
  name: '',
  price: '',
  category: 'Specials',
  description: '',
  isVeg: 'veg',
  isBestSeller: false,
  isAvailable: true,
};

export default function StallDashboard() {
  const { user, setStall: setAuthStall } = useAuth();
  const [tab, setTab] = useState('menu');
  const [stall, setStall] = useState(null);
  const [items, setItems] = useState([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const [profileForm, setProfileForm] = useState({
    name: '',
    tagline: '',
    locationHint: '',
    description: '',
  });
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [itemImageFile, setItemImageFile] = useState(null);
  const [removeItemImage, setRemoveItemImage] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [itemFormError, setItemFormError] = useState('');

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
      const [meData, menuData] = await Promise.all([
        apiFetch('/api/stall/me'),
        apiFetch('/api/stall/menu'),
      ]);
      setStall(meData.stall);
      setAuthStall(meData.stall);
      setCloudinaryConfigured(meData.cloudinaryConfigured !== false);
      setProfileForm({
        name: meData.stall?.name || '',
        tagline: meData.stall?.tagline || '',
        locationHint: meData.stall?.locationHint || '',
        description: meData.stall?.description || '',
      });
      setItems(menuData.items || []);
    } catch (err) {
      showToast(err.message || 'Could not load your stall data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [setAuthStall, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const total = items.length;
    const bestSellers = items.filter((i) => i.isBestSeller).length;
    const available = items.filter((i) => i.isAvailable).length;
    return { total, bestSellers, available };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterMode === 'best' && !item.isBestSeller) return false;
      if (filterMode === 'soldout' && item.isAvailable) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, filterMode]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append('name', profileForm.name.trim());
      fd.append('tagline', profileForm.tagline.trim());
      fd.append('locationHint', profileForm.locationHint.trim());
      fd.append('description', profileForm.description.trim());
      if (removeProfileImage) fd.append('removeImage', 'true');
      if (profileImageFile) fd.append('image', profileImageFile);

      const res = await apiFetch('/api/stall/me', {
        method: 'PATCH',
        body: fd,
      });

      setStall(res.stall);
      setAuthStall(res.stall);
      setProfileImageFile(null);
      setRemoveProfileImage(false);
      showToast('Stall name & photo updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddItemModal = () => {
    setEditingItem(null);
    setItemForm(EMPTY_ITEM_FORM);
    setItemImageFile(null);
    setRemoveItemImage(false);
    setItemFormError('');
    setItemModalOpen(true);
  };

  const openEditItemModal = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name || '',
      price: String(item.price ?? ''),
      category: item.category || 'Specials',
      description: item.description || '',
      isVeg: item.isVeg || 'veg',
      isBestSeller: Boolean(item.isBestSeller),
      isAvailable: item.isAvailable !== false,
    });
    setItemImageFile(null);
    setRemoveItemImage(false);
    setItemFormError('');
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setItemFormError('');
    setSavingItem(true);

    try {
      const fd = new FormData();
      fd.append('name', itemForm.name.trim());
      fd.append('price', itemForm.price);
      fd.append('category', itemForm.category.trim() || 'Specials');
      fd.append('description', itemForm.description.trim());
      fd.append('isVeg', itemForm.isVeg);
      fd.append('isBestSeller', String(itemForm.isBestSeller));
      fd.append('isAvailable', String(itemForm.isAvailable));

      if (editingItem && removeItemImage) fd.append('removeImage', 'true');
      if (itemImageFile) fd.append('image', itemImageFile);

      if (editingItem) {
        const res = await apiFetch(`/api/stall/menu/${editingItem._id}`, {
          method: 'PATCH',
          body: fd,
        });
        setItems((prev) => prev.map((it) => (it._id === res.item._id ? res.item : it)));
        showToast(`Updated "${res.item.name}".`);
      } else {
        const res = await apiFetch('/api/stall/menu', {
          method: 'POST',
          body: fd,
        });
        setItems((prev) => [res.item, ...prev]);
        showToast(`Added "${res.item.name}" to your menu!`);
      }

      setItemModalOpen(false);
    } catch (err) {
      setItemFormError(err.message || 'Could not save menu item.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleQuickToggle = async (item, field) => {
    try {
      const nextVal = !item[field];
      const res = await apiFetch(`/api/stall/menu/${item._id}`, {
        method: 'PATCH',
        body: { [field]: nextVal },
      });
      setItems((prev) => prev.map((it) => (it._id === res.item._id ? res.item : it)));
      if (field === 'isBestSeller') {
        showToast(
          nextVal
            ? `"${item.name}" marked Top Seller.`
            : `"${item.name}" removed from Top Sellers.`
        );
      } else {
        showToast(
          nextVal
            ? `"${item.name}" marked Available.`
            : `"${item.name}" marked Sold Out.`
        );
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/stall/menu/${deleteTarget._id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((it) => it._id !== deleteTarget._id));
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-royal-gold" />
        <p className="text-sm text-slate-400">Loading your stall...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-gold">
            <span>Stall Portal</span>
            {stall?.stallCode && (
              <span className="rounded bg-royal-parchment px-1.5 py-0.5 text-royal-gold-light">
                {stall.stallCode}
              </span>
            )}
          </div>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {stall?.name || 'My Stall'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stall?.slug && (
            <Link
              to={`/stalls/${stall.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-royal-border bg-[#111c30] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-royal-gold/60"
            >
              View Menu
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {tab === 'menu' && (
            <button
              type="button"
              onClick={openAddItemModal}
              className="royal-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </button>
          )}
        </div>
      </div>

      {!cloudinaryConfigured && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Image uploads require Cloudinary keys configured by the admin. Text details and prices
            save normally.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 inline-flex flex-wrap rounded-xl border border-royal-border bg-[#111c30] p-1 text-xs font-semibold">
        {[
          { id: 'menu', label: 'My Menu', icon: UtensilsCrossed },
          { id: 'profile', label: 'Stall Info', icon: Store },
          { id: 'security', label: 'Password', icon: Shield },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
              tab === id
                ? 'bg-[#1f2f4a] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'security' && <ChangePasswordCard title="Update Your Login Password" />}

      {tab === 'profile' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="royal-card space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-8"
          >
            <div>
              <h2 className="text-lg font-bold text-white">Edit Stall Name &amp; Photo</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Updates immediately on the Food Court Home Page.
              </p>
            </div>

            <ImageUploader
              label="Stall Cover Photo"
              existingUrl={stall?.imageUrl || ''}
              file={profileImageFile}
              onFileSelect={setProfileImageFile}
              onRemoveExisting={setRemoveProfileImage}
            />

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Stall Name *
                </label>
                <input
                  type="text"
                  className="royal-input"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  required
                  minLength={2}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Counter / Location
                </label>
                <input
                  type="text"
                  className="royal-input"
                  value={profileForm.locationHint}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, locationHint: e.target.value })
                  }
                  placeholder="e.g. Counter 3"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Short Tagline
              </label>
              <input
                type="text"
                className="royal-input"
                value={profileForm.tagline}
                onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })}
                placeholder="e.g. Crispy momos & spicy chutneys"
                maxLength={140}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Description
              </label>
              <textarea
                className="royal-input min-h-[80px]"
                value={profileForm.description}
                onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                placeholder="Short note for customers..."
                maxLength={500}
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="royal-btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <aside className="royal-card h-fit rounded-2xl p-5 lg:col-span-4">
            <h3 className="text-sm font-bold text-white">Account Reference</h3>
            <p className="mt-1 text-xs text-slate-400">
              Contact the admin to update your login ID, username, or email.
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-royal-border bg-[#0d182b] p-3.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Stall ID</span>
                <span className="font-mono font-bold text-royal-gold-light">
                  {stall?.stallCode || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Username</span>
                <span className="font-mono text-slate-200">{user?.username || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="truncate text-slate-300">{user?.email || '—'}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {tab === 'menu' && (
        <>
          <div className="mb-5 grid grid-cols-3 gap-3">
            {[
              { label: 'Total', value: stats.total },
              { label: 'Top Sellers', value: stats.bestSellers },
              { label: 'Available', value: stats.available },
            ].map((stat) => (
              <div key={stat.label} className="royal-card rounded-2xl p-3.5 sm:p-4">
                <p className="text-[11px] font-medium text-slate-400">{stat.label}</p>
                <p className="mt-0.5 text-xl font-bold text-white sm:text-2xl">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="mb-5 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your menu..."
                className="royal-input !py-2 !pl-9"
              />
            </div>

            <div className="inline-flex rounded-xl border border-royal-border bg-[#111c30] p-0.5 text-xs font-semibold">
              {[
                { id: 'all', label: 'All' },
                { id: 'best', label: 'Top Sellers' },
                { id: 'soldout', label: 'Sold Out' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterMode(opt.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    filterMode === opt.id
                      ? 'bg-[#1f2f4a] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="royal-card rounded-2xl p-10 text-center">
              <UtensilsCrossed className="mx-auto mb-3 h-9 w-9 text-slate-500" />
              <h3 className="text-lg font-semibold text-white">Your menu is empty</h3>
              <p className="mt-1 text-sm text-slate-400">
                Add items and mark your favorites as Top Seller.
              </p>
              <button
                type="button"
                onClick={openAddItemModal}
                className="royal-btn-gold mt-5 inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-bold"
              >
                <Plus className="h-4 w-4" />
                Add First Item
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="royal-card rounded-2xl p-8 text-center text-sm text-slate-400">
              No menu items match your filter.
            </div>
          ) : (
            <div className="grid gap-3.5 md:grid-cols-2">
              {filteredItems.map((item) => (
                <article
                  key={item._id}
                  className={`royal-card flex flex-col gap-3 rounded-2xl p-3.5 ${
                    item.isAvailable ? '' : 'opacity-65'
                  }`}
                >
                  <div className="flex gap-3">
                    {item.imageUrl ? (
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0c1627]">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#0c1627] text-slate-600">
                        <UtensilsCrossed className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <VegBadge type={item.isVeg} />
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-royal-gold">
                              {item.category}
                            </span>
                            {!item.isAvailable && (
                              <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                Sold Out
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 truncate text-base font-bold text-white">
                            {item.name}
                          </h3>
                        </div>
                        <span className="shrink-0 font-bold text-emerald-400">
                          {formatPrice(item.price)}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-royal-border/80 pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(item, 'isBestSeller')}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          item.isBestSeller
                            ? 'border-royal-gold/60 bg-royal-gold/20 text-royal-gold-light'
                            : 'border-royal-border bg-[#111c30] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {item.isBestSeller ? 'Top Seller' : 'Mark Best'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(item, 'isAvailable')}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          item.isAvailable
                            ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-600 bg-slate-700/40 text-slate-300'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Sold Out'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditItemModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-royal-border bg-[#1f2f4a] px-2.5 py-1 text-xs font-semibold text-slate-100 hover:border-royal-gold/60"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-500/35 bg-red-500/15 px-2 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                        aria-label={`Delete ${item.name}`}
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

      {/* Add / Edit Item Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => !savingItem && setItemModalOpen(false)}
        title={editingItem ? `Edit — ${editingItem.name}` : 'Add Menu Item'}
        subtitle="Only shown inside your stall's menu."
        size="max-w-lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <ImageUploader
            label="Dish Photo (optional)"
            existingUrl={editingItem?.imageUrl || ''}
            file={itemImageFile}
            onFileSelect={setItemImageFile}
            onRemoveExisting={setRemoveItemImage}
          />

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Item Name *
              </label>
              <input
                type="text"
                className="royal-input"
                value={itemForm.name}
                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                placeholder="e.g. Paneer Burger"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="royal-input"
                value={itemForm.price}
                onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                placeholder="120"
                required
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Category
              </label>
              <input
                type="text"
                list="stall-category-list"
                className="royal-input"
                value={itemForm.category}
                onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                placeholder="Specials"
              />
              <datalist id="stall-category-list">
                {CATEGORY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Type
              </label>
              <select
                className="royal-input"
                value={itemForm.isVeg}
                onChange={(e) => setItemForm({ ...itemForm, isVeg: e.target.value })}
              >
                <option value="veg">Veg</option>
                <option value="non-veg">Non-Veg</option>
                <option value="none">No badge</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Description (optional)
            </label>
            <textarea
              className="royal-input min-h-[65px]"
              value={itemForm.description}
              onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
              placeholder="Ingredients or portion note..."
              maxLength={300}
            />
          </div>

          <div className="flex flex-wrap gap-5 rounded-xl border border-royal-border bg-[#0d182b] px-4 py-3 text-sm">
            <label className="flex cursor-pointer items-center gap-2 font-medium text-royal-gold-light">
              <input
                type="checkbox"
                checked={itemForm.isBestSeller}
                onChange={(e) => setItemForm({ ...itemForm, isBestSeller: e.target.checked })}
                className="h-4 w-4 accent-[#c1ab5f]"
              />
              <Sparkles className="h-4 w-4" />
              Top Seller
            </label>
            <label className="flex cursor-pointer items-center gap-2 font-medium text-emerald-300">
              <input
                type="checkbox"
                checked={itemForm.isAvailable}
                onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              Available Now
            </label>
          </div>

          {itemFormError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2.5 text-sm text-red-300">
              {itemFormError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-royal-border pt-4">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              disabled={savingItem}
              className="rounded-xl border border-royal-border px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-royal-parchment"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingItem}
              className="royal-btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60"
            >
              {savingItem && <Loader2 className="h-4 w-4 animate-spin" />}
              {savingItem ? 'Saving...' : editingItem ? 'Save Item' : 'Add Item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteItem}
        loading={deleting}
        title="Delete Menu Item?"
        message={`Delete "${deleteTarget?.name}" from your menu?`}
        confirmLabel="Delete Item"
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
