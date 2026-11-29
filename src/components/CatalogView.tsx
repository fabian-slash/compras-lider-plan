'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Star,
  ShoppingCart,
  Edit3,
  Check,
  Trash2,
  FolderPlus,
} from 'lucide-react';
import { AppState, CatalogProduct } from '@/types/app';
import { formatCLP, getCategoryMeta, normalizeText, UNITS } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export default function CatalogView({ state, onUpdateState }: Props) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');

  // New Product form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Verduras');
  const [unit, setUnit] = useState('unidad');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');

  // Inline Editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editName, setEditName] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of state.catalog) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [state.catalog]);

  const filteredProducts = useMemo(() => {
    const q = normalizeText(search);
    return state.catalog
      .filter((p) => {
        if (onlyFavorites && !p.isFavorite) return false;
        if (selectedCategory !== 'Todas' && p.category !== selectedCategory) return false;
        if (q) {
          const matchName = normalizeText(p.name).includes(q);
          const matchCode = normalizeText(p.receiptCode || '').includes(q);
          const matchCat = normalizeText(p.category).includes(q);
          if (!matchName && !matchCode && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.timesBought - a.timesBought);
  }, [state.catalog, search, selectedCategory, onlyFavorites]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const pNum = Math.max(0, Math.round(parseFloat(price) || 0));
    const newProd: CatalogProduct = {
      id: `cat-${Date.now()}`,
      name: name.trim(),
      category,
      unit,
      referencePrice: pNum,
      lastPrice: pNum,
      minPrice: pNum,
      maxPrice: pNum,
      timesBought: 0,
      lastBoughtDate: null,
      isEstimated: pNum === 0,
      isFavorite: true,
      notes: notes.trim() || 'Agregado manualmente al catálogo',
    };
    onUpdateState((prev) => ({
      ...prev,
      catalog: [newProd, ...prev.catalog],
    }));
    setName('');
    setPrice('');
    setNotes('');
    setShowAddForm(false);
    showToast(`"${newProd.name}" guardado definitivamente en ${newProd.category}`);
  };

  const handleAddCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customCategoryName.trim();
    if (!clean) return;
    onUpdateState((prev) => ({
      ...prev,
      categories: prev.categories.includes(clean) ? prev.categories : [...prev.categories, clean],
    }));
    setCategory(clean);
    setCustomCategoryName('');
    setShowNewCategoryInput(false);
    showToast(`Categoría "${clean}" agregada`);
  };

  const handleAddToShoppingList = (prod: CatalogProduct) => {
    onUpdateState((prev) => {
      const idx = prev.activeCart.findIndex(
        (i) => i.productId === prod.id || normalizeText(i.name) === normalizeText(prod.name)
      );
      if (idx >= 0) {
        const copy = [...prev.activeCart];
        copy[idx] = { ...copy[idx], plannedQty: copy[idx].plannedQty + 1 };
        return { ...prev, activeCart: copy };
      }
      return {
        ...prev,
        activeCart: [
          {
            id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            productId: prod.id,
            name: prod.name.replace(' (Boleta Líder)', ''),
            category: prod.category,
            unit: prod.unit,
            plannedQty: 1,
            inHomeQty: 0,
            referencePrice: prod.referencePrice,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: prod.isEstimated,
            note: prod.notes || '',
          },
          ...prev.activeCart,
        ],
      };
    });
    showToast(`"${prod.name.replace(' (Boleta Líder)', '')}" enviado a Mi Lista de Compra`);
  };

  const saveEdit = (prod: CatalogProduct) => {
    const newPriceNum = Math.max(0, Math.round(parseFloat(editPrice) || 0));
    onUpdateState((prev) => ({
      ...prev,
      catalog: prev.catalog.map((p) =>
        p.id === prod.id
          ? {
              ...p,
              name: editName.trim() || p.name,
              category: editCategory || p.category,
              referencePrice: newPriceNum,
              lastPrice: newPriceNum,
              isEstimated: false,
            }
          : p
      ),
      activeCart: prev.activeCart.map((ci) =>
        ci.productId === prod.id
          ? {
              ...ci,
              name: editName.trim() || ci.name,
              category: editCategory || ci.category,
              referencePrice: newPriceNum,
              isEstimated: false,
            }
          : ci
      ),
    }));
    setEditingId(null);
    showToast('Producto actualizado');
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-10">
      {/* Header */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F2D28]">
              Catálogo de Productos y Precios Líder Express
            </h1>
            <p className="text-sm text-[#5F6B64]">
              {state.catalog.length} productos registrados con historial de boletas y categorías organizadas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewCategoryInput((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CEB8] text-xs font-semibold text-[#3C4A43] hover:bg-[#F4EFE4] cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              + Categoría
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar producto definitivo
            </button>
          </div>
        </div>

        {toastMsg && (
          <div className="rounded-xl bg-[#2C463F] text-white text-xs font-semibold px-4 py-2.5">
            ✓ {toastMsg}
          </div>
        )}

        {showNewCategoryInput && (
          <form onSubmit={handleAddCustomCategory} className="flex items-center gap-2 bg-[#F4EFE4] p-3 rounded-xl">
            <input
              type="text"
              value={customCategoryName}
              onChange={(e) => setCustomCategoryName(e.target.value)}
              placeholder="Nombre de nueva categoría (ej. Congelados, Farmacia)..."
              className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#D8CEB8] text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
            >
              Crear
            </button>
          </form>
        )}

        {showAddForm && (
          <form
            onSubmit={handleAddProduct}
            className="rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Nombre del producto</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Pechuga de pavo, Camarón ecuatoriano, Agua con gas..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
              >
                {state.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryMeta(cat).emoji} {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Unidad</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Precio ($)</label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="3990"
                  className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm font-semibold"
                />
              </div>
            </div>
            <div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
              >
                Guardar en catálogo
              </button>
            </div>
          </form>
        )}

        {/* Search & Favorites Toggle */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#78837C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o categoría (aguas, verduras, ensaladas, carnes rojas, pollo, cerdo, pescados, mariscos)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F3EB] border border-[#DDD4C3] text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              onlyFavorites
                ? 'bg-[#C69749] text-white border-[#C69749]'
                : 'bg-white text-[#4A5750] border-[#E6DFD1]'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            Solo habituales ({state.catalog.filter((p) => p.isFavorite).length})
          </button>
        </div>

        {/* All Category Chips */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('Todas')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              selectedCategory === 'Todas'
                ? 'bg-[#2C463F] text-white border-[#2C463F]'
                : 'bg-white text-[#4A5750] border-[#E6DFD1]'
            }`}
          >
            Todas ({state.catalog.length})
          </button>
          {state.categories.map((cat) => {
            const meta = getCategoryMeta(cat);
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? 'Todas' : cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[#2C463F] text-white border-[#2C463F]'
                    : 'bg-white text-[#4A5750] border-[#E6DFD1] hover:border-[#2C463F]/40'
                }`}
              >
                {meta.emoji} {cat} ({categoryCounts[cat] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filteredProducts.map((prod) => {
          const meta = getCategoryMeta(prod.category);
          const isEditing = editingId === prod.id;

          return (
            <div
              key={prod.id}
              className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-4 flex flex-col justify-between gap-3 hover:border-[#C5BBA6] transition"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#D8CEB8] text-sm font-semibold"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="px-2 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#D8CEB8] text-xs"
                    >
                      {state.categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#D8CEB8] text-sm font-bold"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1 rounded-lg text-xs text-[#5F6B64]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(prod)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Guardar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {meta.emoji} {prod.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState((prev) => ({
                              ...prev,
                              catalog: prev.catalog.map((p) =>
                                p.id === prod.id ? { ...p, isFavorite: !p.isFavorite } : p
                              ),
                            }))
                          }
                          className={`p-1 rounded cursor-pointer ${
                            prod.isFavorite ? 'text-[#C69749]' : 'text-[#C5BBA6] hover:text-[#C69749]'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${prod.isFavorite ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(prod.id);
                            setEditName(prod.name);
                            setEditCategory(prod.category);
                            setEditPrice(String(prod.referencePrice));
                          }}
                          className="p-1 text-[#78837C] hover:text-[#1F2D28] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState((prev) => ({
                              ...prev,
                              catalog: prev.catalog.filter((p) => p.id !== prod.id),
                            }))
                          }
                          className="p-1 text-[#9AA29C] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="font-semibold text-base text-[#1F2D28] leading-snug">
                      {prod.name}
                    </h3>
                    {prod.notes && <p className="text-xs text-[#6E7871] line-clamp-2">{prod.notes}</p>}
                  </div>

                  <div className="pt-2 border-t border-[#ECE5D8] flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#6E7871]">
                        Precio referencia ({prod.unit})
                      </div>
                      <div className="font-serif text-xl font-bold text-[#2C463F]">
                        {formatCLP(prod.referencePrice)}
                        {prod.isEstimated && (
                          <span className="ml-1.5 text-[10px] font-sans font-bold text-[#9D6B1E] bg-[#FDF3DF] px-1.5 py-0.5 rounded">
                            ESTIMADO
                          </span>
                        )}
                      </div>
                      {prod.minPrice !== prod.maxPrice && prod.minPrice > 0 && (
                        <div className="text-[11px] text-[#78837C]">
                          Rango 2026: {formatCLP(prod.minPrice)} – {formatCLP(prod.maxPrice)}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToShoppingList(prod)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      + Mi Lista
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
