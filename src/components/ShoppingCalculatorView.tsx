'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Plus,
  Search,
  ShoppingCart,
  Calculator,
  Trash2,
  BookmarkCheck,
  Tag,
  Sparkles,
  CheckCircle2,
  PackagePlus,
  Home,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { AppState, CartItem, CatalogProduct, PurchaseRecord } from '@/types/app';
import { formatCLP, getCategoryMeta, normalizeText, UNITS } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onSwitchTab: (tab: 'super' | 'comidas' | 'catalogo' | 'dashboard') => void;
}

export default function ShoppingCalculatorView({ state, onUpdateState, onSwitchTab }: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'checked'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // Quick Add New Product form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Verduras');
  const [newUnit, setNewUnit] = useState('unidad');
  const [newQty, setNewQty] = useState('1');
  const [newPrice, setNewPrice] = useState('');
  const [savePermanently, setSavePermanently] = useState(true);
  const [markCheckedNow, setMarkCheckedNow] = useState(true);

  // Checkout Modal form state
  const [buyer, setBuyer] = useState('Fabián & Liz');
  const [storeName, setStoreName] = useState(state.activeTripMeta.store || 'Líder Express');
  const [tripNotes, setTripNotes] = useState(state.activeTripMeta.title || 'Compra supermercado');
  const [keepUnchecked, setKeepUnchecked] = useState(true);

  // Matching catalog suggestions when typing in search bar
  const catalogMatches = useMemo(() => {
    const q = normalizeText(searchQuery);
    if (!q || q.length < 2) return [];
    return state.catalog
      .filter((p) => {
        const nameNorm = normalizeText(p.name);
        const codeNorm = normalizeText(p.receiptCode || '');
        const catNorm = normalizeText(p.category);
        return nameNorm.includes(q) || codeNorm.includes(q) || catNorm.includes(q);
      })
      .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.timesBought - a.timesBought)
      .slice(0, 8);
  }, [searchQuery, state.catalog]);

  // Live Calculator Totals
  const totals = useMemo(() => {
    let estimatedAll = 0;
    let projectedRealAll = 0;
    let inCartReal = 0;
    let inCartEstimated = 0;
    let checkedCount = 0;
    let activeBuyCount = 0;

    for (const item of state.activeCart) {
      const toBuy = Math.max(0, item.plannedQty - item.inHomeQty);
      if (toBuy <= 0) continue;
      activeBuyCount += 1;

      const estLine = toBuy * (item.referencePrice || 0);
      const unitReal = item.actualPrice !== null && item.actualPrice >= 0 ? item.actualPrice : item.referencePrice || 0;
      const realLine = toBuy * unitReal;

      estimatedAll += estLine;
      projectedRealAll += realLine;

      if (item.checked) {
        checkedCount += 1;
        inCartReal += realLine;
        inCartEstimated += estLine;
      }
    }

    return {
      estimatedAll,
      projectedRealAll,
      diffAll: projectedRealAll - estimatedAll,
      inCartReal,
      inCartEstimated,
      inCartDiff: inCartReal - inCartEstimated,
      checkedCount,
      activeBuyCount,
    };
  }, [state.activeCart]);

  // Categories present in current cart
  const cartCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of state.activeCart) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return state.categories.filter((c) => counts[c] > 0).map((c) => ({ name: c, count: counts[c] }));
  }, [state.activeCart, state.categories]);

  // Filtered Cart Items
  const filteredCart = useMemo(() => {
    const q = normalizeText(searchQuery);
    return state.activeCart.filter((item) => {
      if (statusFilter === 'pending' && item.checked) return false;
      if (statusFilter === 'checked' && !item.checked) return false;
      if (categoryFilter !== 'Todas' && item.category !== categoryFilter) return false;
      if (q && !normalizeText(item.name).includes(q) && !normalizeText(item.category).includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.activeCart, statusFilter, categoryFilter, searchQuery]);

  const handleAddFromCatalog = (product: CatalogProduct, checkImmediately = false) => {
    onUpdateState((prev) => {
      const existingIdx = prev.activeCart.findIndex(
        (i) => i.productId === product.id || normalizeText(i.name) === normalizeText(product.name)
      );
      if (existingIdx >= 0) {
        const updated = [...prev.activeCart];
        updated[existingIdx] = {
          ...updated[existingIdx],
          plannedQty: updated[existingIdx].plannedQty + 1,
          checked: checkImmediately ? true : updated[existingIdx].checked,
        };
        return { ...prev, activeCart: updated };
      }

      const newItem: CartItem = {
        id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: product.id,
        name: product.name.replace(' (Boleta Líder)', ''),
        category: product.category,
        unit: product.unit,
        plannedQty: 1,
        inHomeQty: 0,
        referencePrice: product.referencePrice,
        actualPrice: checkImmediately ? product.referencePrice : null,
        checked: checkImmediately,
        savePriceToCatalog: true,
        isEstimated: product.isEstimated,
        note: product.notes || '',
      };
      return { ...prev, activeCart: [newItem, ...prev.activeCart] };
    });
    setSearchQuery('');
  };

  const handleOpenQuickAddWithQuery = () => {
    if (searchQuery.trim()) {
      setNewName(searchQuery.trim());
    }
    if (categoryFilter !== 'Todas') {
      setNewCategory(categoryFilter);
    }
    setShowQuickAdd(true);
  };

  const handleCreateQuickProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;

    const qtyNum = Math.max(0.1, parseFloat(newQty) || 1);
    const priceNum = Math.max(0, Math.round(parseFloat(newPrice) || 0));
    const newProdId = `custom-${Date.now()}`;

    onUpdateState((prev) => {
      let nextCatalog = prev.catalog;
      if (savePermanently) {
        const newCatalogItem: CatalogProduct = {
          id: newProdId,
          name: cleanName,
          category: newCategory,
          unit: newUnit,
          referencePrice: priceNum,
          lastPrice: priceNum,
          minPrice: priceNum,
          maxPrice: priceNum,
          timesBought: markCheckedNow ? 1 : 0,
          lastBoughtDate: markCheckedNow ? new Date().toISOString().slice(0, 10) : null,
          isEstimated: priceNum === 0,
          isFavorite: true,
          notes: 'Agregado desde la app en Líder Express',
        };
        nextCatalog = [newCatalogItem, ...prev.catalog];
      }

      const newCartItem: CartItem = {
        id: `cart-${Date.now()}`,
        productId: savePermanently ? newProdId : null,
        name: cleanName,
        category: newCategory,
        unit: newUnit,
        plannedQty: qtyNum,
        inHomeQty: 0,
        referencePrice: priceNum,
        actualPrice: priceNum > 0 ? priceNum : null,
        checked: markCheckedNow,
        savePriceToCatalog: savePermanently,
        isEstimated: false,
        note: savePermanently ? 'Guardado en catálogo' : 'Compra puntual',
      };

      return {
        ...prev,
        catalog: nextCatalog,
        activeCart: [newCartItem, ...prev.activeCart],
      };
    });

    setNewName('');
    setNewPrice('');
    setNewQty('1');
    setSearchQuery('');
    setShowQuickAdd(false);
  };

  const updateCartItem = (id: string, patch: Partial<CartItem>) => {
    onUpdateState((prev) => ({
      ...prev,
      activeCart: prev.activeCart.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleSyncSinglePriceToCatalog = (item: CartItem) => {
    if (item.actualPrice === null || item.actualPrice <= 0) return;
    const realP = Math.round(item.actualPrice);

    onUpdateState((prev) => {
      const existingIdx = prev.catalog.findIndex(
        (p) => p.id === item.productId || normalizeText(p.name) === normalizeText(item.name)
      );
      let nextCatalog = [...prev.catalog];
      let linkedId = item.productId;

      if (existingIdx >= 0) {
        const old = nextCatalog[existingIdx];
        linkedId = old.id;
        nextCatalog[existingIdx] = {
          ...old,
          referencePrice: realP,
          lastPrice: realP,
          minPrice: old.minPrice > 0 ? Math.min(old.minPrice, realP) : realP,
          maxPrice: Math.max(old.maxPrice, realP),
          isEstimated: false,
          lastBoughtDate: new Date().toISOString().slice(0, 10),
        };
      } else {
        linkedId = `cat-${Date.now()}`;
        nextCatalog = [
          {
            id: linkedId,
            name: item.name,
            category: item.category,
            unit: item.unit,
            referencePrice: realP,
            lastPrice: realP,
            minPrice: realP,
            maxPrice: realP,
            timesBought: 1,
            lastBoughtDate: new Date().toISOString().slice(0, 10),
            isEstimated: false,
            isFavorite: true,
            notes: 'Precio confirmado en Líder Express',
          },
          ...nextCatalog,
        ];
      }

      return {
        ...prev,
        catalog: nextCatalog,
        activeCart: prev.activeCart.map((ci) =>
          ci.id === item.id
            ? { ...ci, productId: linkedId, referencePrice: realP, isEstimated: false, savePriceToCatalog: true }
            : ci
        ),
      };
    });
  };

  const removeCartItem = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      activeCart: prev.activeCart.filter((item) => item.id !== id),
    }));
  };

  const handleFinishPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const boughtItems = state.activeCart.filter(
      (i) => i.checked && Math.max(0, i.plannedQty - i.inHomeQty) > 0
    );
    if (boughtItems.length === 0) return;

    const todayStr = new Date().toISOString().slice(0, 10);

    onUpdateState((prev) => {
      const nextCatalog = [...prev.catalog];

      const purchaseLines = boughtItems.map((item) => {
        const qty = Math.max(0, item.plannedQty - item.inHomeQty);
        const finalUnitPrice =
          item.actualPrice !== null && item.actualPrice >= 0 ? Math.round(item.actualPrice) : item.referencePrice;

        // Update catalog permanently if savePriceToCatalog !== false and price > 0
        if (item.savePriceToCatalog !== false && finalUnitPrice > 0) {
          const idx = nextCatalog.findIndex(
            (p) => p.id === item.productId || normalizeText(p.name) === normalizeText(item.name)
          );
          if (idx >= 0) {
            const existing = nextCatalog[idx];
            const newTimes = (existing.timesBought || 0) + 1;
            nextCatalog[idx] = {
              ...existing,
              referencePrice: finalUnitPrice,
              lastPrice: finalUnitPrice,
              minPrice: existing.minPrice > 0 ? Math.min(existing.minPrice, finalUnitPrice) : finalUnitPrice,
              maxPrice: Math.max(existing.maxPrice, finalUnitPrice),
              timesBought: newTimes,
              lastBoughtDate: todayStr,
              isEstimated: false,
            };
          } else {
            nextCatalog.unshift({
              id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              name: item.name,
              category: item.category,
              unit: item.unit,
              referencePrice: finalUnitPrice,
              lastPrice: finalUnitPrice,
              minPrice: finalUnitPrice,
              maxPrice: finalUnitPrice,
              timesBought: 1,
              lastBoughtDate: todayStr,
              isEstimated: false,
              isFavorite: true,
              notes: `Agregado en compra ${todayStr}`,
            });
          }
        }

        return {
          name: item.name,
          category: item.category,
          qty,
          unit: item.unit,
          unitPrice: finalUnitPrice,
          total: Math.round(qty * finalUnitPrice),
        };
      });

      const actualSum = purchaseLines.reduce((acc, l) => acc + l.total, 0);
      const estSum = boughtItems.reduce(
        (acc, i) => acc + Math.round(Math.max(0, i.plannedQty - i.inHomeQty) * (i.referencePrice || 0)),
        0
      );

      const newRecord: PurchaseRecord = {
        id: `compra-${Date.now()}`,
        date: todayStr,
        store: storeName || 'Líder Express',
        buyer,
        itemCount: purchaseLines.length,
        estimatedTotal: estSum,
        actualTotal: actualSum,
        notes: tripNotes,
        items: purchaseLines,
      };

      const remainingCart = keepUnchecked
        ? prev.activeCart
            .filter((i) => !i.checked)
            .map((i) => ({ ...i, actualPrice: null }))
        : [];

      const nextPantry = (prev.pantry || []).map((p) => {
        const wasBought = boughtItems.some(
          (bi) =>
            normalizeText(bi.name).includes(normalizeText(p.shortName)) ||
            normalizeText(p.name).includes(normalizeText(bi.name))
        );
        return wasBought ? { ...p, inStock: true } : p;
      });

      return {
        ...prev,
        pantry: nextPantry,
        catalog: nextCatalog,
        activeCart: remainingCart,
        purchaseHistory: [newRecord, ...prev.purchaseHistory],
      };
    });

    setShowCheckoutModal(false);
    onSwitchTab('dashboard');
  };

  return (
    <div className="space-y-5 pb-28 lg:pb-10">
      {/* Top Banner + Search & Quick Add */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#2C463F]/10 text-[#2C463F] text-xs font-semibold mb-1">
              <ShoppingCart className="w-3.5 h-3.5" />
              Modo Pasillo · {state.activeTripMeta.store || 'Líder Express'}
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1F2D28] font-semibold tracking-tight">
              Lista de Compra y Calculadora Real
            </h1>
            <p className="text-sm text-[#5F6B64]">
              Marca lo que pones en el carro y anota al lado el precio real de góndola para llevar la cuenta exacta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuickAdd((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-sm font-semibold transition shadow-xs cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" />
              + Nuevo producto
            </button>
          </div>
        </div>

        {/* Instant Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#78837C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en tu lista o en los 428 productos (ej. agua, salmón, pollo, cerdo, cloro, palta)..."
            className="w-full pl-10 pr-24 py-3 rounded-xl bg-[#F7F3EB] border border-[#DDD4C3] text-[#1F2D28] placeholder:text-[#88918A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2C463F]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#5F6B64] hover:text-[#1F2D28] px-2 py-1 rounded-md bg-white/80"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Instant Catalog Matches Dropdown Panel */}
        {searchQuery.trim().length >= 2 && (
          <div className="mt-3 rounded-xl border border-[#DDD4C3] bg-[#FAF7F1] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6B64]">
                Coincidencias en tu Catálogo Líder Express ({catalogMatches.length})
              </span>
              <button
                type="button"
                onClick={handleOpenQuickAddWithQuery}
                className="text-xs font-semibold text-[#2C463F] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Crear &ldquo;{searchQuery.trim()}&rdquo; con categoría y precio
              </button>
            </div>

            {catalogMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {catalogMatches.map((prod) => {
                  const meta = getCategoryMeta(prod.category);
                  return (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E6DFD1] hover:border-[#2C463F]/50 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1F2D28] truncate">
                          {meta.emoji} {prod.name}
                        </div>
                        <div className="text-xs text-[#6B766F] flex items-center gap-2">
                          <span>{prod.category}</span>
                          <span>·</span>
                          <span className="font-semibold text-[#2C463F]">
                            Ref: {formatCLP(prod.referencePrice)} / {prod.unit}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAddFromCatalog(prod, false)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#2C463F]/30 text-[#2C463F] hover:bg-[#2C463F]/10 text-xs font-semibold cursor-pointer"
                        >
                          + Lista
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddFromCatalog(prod, true)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#2C463F] text-white hover:bg-[#213630] text-xs font-semibold cursor-pointer"
                        >
                          + Al Carro
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 px-1">
                <p className="text-sm text-[#5F6B64]">
                  No estaba en el Excel todavía. ¡Agrégalo en 5 segundos!
                </p>
                <button
                  type="button"
                  onClick={handleOpenQuickAddWithQuery}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C69749] text-white text-xs font-semibold hover:bg-[#b3853a] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Agregar &ldquo;{searchQuery.trim()}&rdquo; ahora
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quick Create Product Form */}
        {showQuickAdd && (
          <form
            onSubmit={handleCreateQuickProduct}
            className="mt-4 rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-base text-[#1F2D28] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C69749]" />
                Agregar producto rápido (al carro y/o al catálogo)
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="text-xs text-[#5F6B64] hover:text-[#1F2D28]"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Producto</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Agua sin gas 1.6L, Lomo de cerdo, Camarones..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm text-[#1F2D28]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Categoría</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm text-[#1F2D28]"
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
                  <label className="block text-xs font-semibold text-[#4A5750] mb-1">Cantidad</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm text-[#1F2D28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5750] mb-1">Unidad</label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm text-[#1F2D28]"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Precio actual ($ CLP)</label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Ej. 2490"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm font-semibold text-[#1F2D28]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#2C463F]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={savePermanently}
                    onChange={(e) => setSavePermanently(e.target.checked)}
                    className="rounded accent-[#2C463F] w-4 h-4"
                  />
                  Guardar definitivamente en mi catálogo
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markCheckedNow}
                    onChange={(e) => setMarkCheckedNow(e.target.checked)}
                    className="rounded accent-[#2C463F] w-4 h-4"
                  />
                  Ya lo llevo en el carro (sumar a calculadora)
                </label>
              </div>

              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-sm font-semibold transition cursor-pointer"
              >
                Agregar ahora
              </button>
            </div>
          </form>
        )}

        {/* Filter Pills (Status + Categories) */}
        <div className="mt-4 pt-3 border-t border-[#ECE5D8] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-[#F2EDE2] p-1 gap-1">
              {[
                { id: 'all', label: `Todos (${state.activeCart.length})` },
                { id: 'pending', label: `Pendientes (${state.activeCart.filter((i) => !i.checked).length})` },
                { id: 'checked', label: `En carro (${state.activeCart.filter((i) => i.checked).length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as 'all' | 'pending' | 'checked')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#2C463F] text-white shadow-2xs'
                      : 'text-[#5F6B64] hover:text-[#1F2D28]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#5F6B64]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtra por pasillo/categoría:</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategoryFilter('Todas')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                categoryFilter === 'Todas'
                  ? 'bg-[#2C463F] text-white border-[#2C463F]'
                  : 'bg-white text-[#4A5750] border-[#E6DFD1] hover:border-[#2C463F]/40'
              }`}
            >
              Todas
            </button>
            {cartCategories.map((c) => {
              const meta = getCategoryMeta(c.name);
              const active = categoryFilter === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCategoryFilter(active ? 'Todas' : c.name)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#2C463F] text-white border-[#2C463F]'
                      : 'bg-white text-[#4A5750] border-[#E6DFD1] hover:border-[#2C463F]/40'
                  }`}
                >
                  {meta.emoji} {c.name} ({c.count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Grid: Shopping Items (Left) + Sticky Live Calculator (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: Product Rows with Reference vs Real Price Side-by-Side */}
        <div className="lg:col-span-8 space-y-2.5">
          {filteredCart.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-8 text-center space-y-3">
              <p className="font-serif text-lg text-[#1F2D28]">No hay productos en esta vista</p>
              <p className="text-sm text-[#5F6B64]">
                Usa el buscador de arriba o agrega ingredientes desde tu Plan de Comidas Saludables.
              </p>
              <button
                type="button"
                onClick={() => onSwitchTab('comidas')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
              >
                Ir al Plan de Comidas
              </button>
            </div>
          ) : (
            filteredCart.map((item) => {
              const meta = getCategoryMeta(item.category);
              const toBuy = Math.max(0, Number((item.plannedQty - item.inHomeQty).toFixed(2)));
              const estLine = Math.round(toBuy * (item.referencePrice || 0));
              const unitReal =
                item.actualPrice !== null && item.actualPrice >= 0 ? item.actualPrice : item.referencePrice || 0;
              const realLine = Math.round(toBuy * unitReal);
              const lineDiff = item.actualPrice !== null ? realLine - estLine : 0;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition ${
                    item.checked
                      ? 'bg-[#EEF5F1] border-[#9EC5B2]'
                      : toBuy === 0
                      ? 'bg-[#F5F2EA]/60 border-[#E6DFD1] opacity-70'
                      : 'bg-[#FFFCF7] border-[#E6DFD1] hover:border-[#C5BBA6]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Left: Checkbox + Name + Category + Quantities */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartItem(item.id, {
                            checked: !item.checked,
                            actualPrice:
                              !item.checked && item.actualPrice === null && item.referencePrice > 0
                                ? item.referencePrice
                                : item.actualPrice,
                          })
                        }
                        aria-label={`Marcar ${item.name}`}
                        className={`mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center border-2 shrink-0 transition cursor-pointer ${
                          item.checked
                            ? 'bg-[#2C463F] border-[#2C463F] text-white'
                            : 'bg-white border-[#B9B09F] hover:border-[#2C463F]'
                        }`}
                      >
                        {item.checked && <Check className="w-4 h-4 stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-semibold text-base leading-snug ${
                              item.checked ? 'text-[#1B3B31]' : 'text-[#1F2D28]'
                            }`}
                          >
                            {item.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badgeBg} ${meta.badgeText}`}
                          >
                            {meta.emoji} {item.category}
                          </span>
                          {item.isEstimated && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF3DF] text-[#9D6B1E] border border-[#EED29B]">
                              PRECIO ESTIMADO
                            </span>
                          )}
                        </div>

                        {item.note && (
                          <p className="text-xs text-[#6E7871] mt-0.5 line-clamp-1">{item.note}</p>
                        )}

                        {/* Quantity Controls: Plan vs En Casa -> Comprar */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                          <div className="inline-flex items-center gap-1.5 bg-white/90 border border-[#DFD7C7] rounded-lg px-2 py-1">
                            <span className="text-[#5F6B64]">Necesito:</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItem(item.id, {
                                  plannedQty: Math.max(0.5, Number((item.plannedQty - (item.unit === 'kg' ? 0.5 : 1)).toFixed(2))),
                                })
                              }
                              className="w-5 h-5 rounded bg-[#F2EDE2] hover:bg-[#E5DEC9] font-bold text-[#1F2D28] cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-bold text-[#1F2D28] min-w-[1.5rem] text-center">
                              {item.plannedQty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItem(item.id, {
                                  plannedQty: Number((item.plannedQty + (item.unit === 'kg' ? 0.5 : 1)).toFixed(2)),
                                })
                              }
                              className="w-5 h-5 rounded bg-[#F2EDE2] hover:bg-[#E5DEC9] font-bold text-[#1F2D28] cursor-pointer"
                            >
                              +
                            </button>
                            <span className="text-[#6E7871]">{item.unit}</span>
                          </div>

                          <div className="inline-flex items-center gap-1.5 bg-white/90 border border-[#DFD7C7] rounded-lg px-2 py-1">
                            <Home className="w-3 h-3 text-[#78837C]" />
                            <span className="text-[#5F6B64]">En casa:</span>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={item.inHomeQty}
                              onChange={(e) =>
                                updateCartItem(item.id, { inHomeQty: Math.max(0, parseFloat(e.target.value) || 0) })
                              }
                              className="w-11 text-center font-semibold text-[#1F2D28] bg-[#F7F3EB] rounded px-1 py-0.5"
                            />
                          </div>

                          <span
                            className={`px-2 py-1 rounded-lg font-bold ${
                              toBuy === 0
                                ? 'bg-stone-200 text-stone-600'
                                : 'bg-[#2C463F]/10 text-[#2C463F]'
                            }`}
                          >
                            Comprar: {toBuy} {item.unit}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Side-by-Side Reference Price vs Real Supermarket Price Calculator */}
                    <div className="flex items-stretch gap-2 sm:shrink-0">
                      {/* Box 1: Reference Price */}
                      <div className="flex-1 sm:w-32 rounded-xl bg-[#F6F2E9] border border-[#E2DAC9] px-3 py-2 flex flex-col justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E7871]">
                          Precio Ref.
                        </span>
                        <div className="text-sm font-semibold text-[#3C4A43] mt-0.5">
                          {item.referencePrice > 0 ? formatCLP(item.referencePrice) : 'Sin ref.'}
                          <span className="text-[11px] font-normal text-[#78837C]"> /{item.unit}</span>
                        </div>
                        <div className="text-xs font-bold text-[#5F6B64] border-t border-[#E6DFD1] pt-1 mt-1">
                          Sub: {formatCLP(estLine)}
                        </div>
                      </div>

                      {/* Box 2: Real Price Input (Live Calculator) */}
                      <div
                        className={`flex-1 sm:w-40 rounded-xl border px-3 py-2 flex flex-col justify-between ${
                          item.actualPrice !== null
                            ? 'bg-white border-[#2C463F] ring-1 ring-[#2C463F]/20'
                            : 'bg-white border-[#D5CCB8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2C463F]">
                            Precio Real ($)
                          </span>
                          {lineDiff !== 0 && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                lineDiff < 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {lineDiff > 0 ? `+${formatCLP(lineDiff)}` : formatCLP(lineDiff)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-xs font-bold text-[#6E7871]">$</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="10"
                            value={item.actualPrice ?? ''}
                            placeholder={item.referencePrice > 0 ? String(item.referencePrice) : 'Anotar'}
                            onChange={(e) => {
                              const raw = e.target.value;
                              updateCartItem(item.id, {
                                actualPrice: raw === '' ? null : Math.max(0, parseFloat(raw) || 0),
                                checked: raw !== '' ? true : item.checked,
                              });
                            }}
                            className="w-full text-sm font-bold text-[#1F2D28] placeholder:text-[#B0ACA2] placeholder:font-normal focus:outline-none bg-transparent"
                          />
                        </div>

                        <div className="flex items-center justify-between border-t border-[#ECE5D8] pt-1 mt-1 gap-1">
                          <span className="text-xs font-extrabold text-[#1F2D28]">
                            {formatCLP(realLine)}
                          </span>
                          {item.actualPrice !== null && item.actualPrice !== item.referencePrice && (
                            <button
                              type="button"
                              title="Guardar este precio real como nuevo precio fijo en tu catálogo"
                              onClick={() => handleSyncSinglePriceToCatalog(item)}
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#2C463F] bg-[#2C463F]/10 hover:bg-[#2C463F] hover:text-white px-1.5 py-0.5 rounded transition cursor-pointer"
                            >
                              <BookmarkCheck className="w-3 h-3" />
                              Fijar
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        title="Quitar de esta lista"
                        className="self-center p-2 text-[#9AA29C] hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Optional Toggle when real price differs: Save to catalog vs Offer only today */}
                  {item.actualPrice !== null && item.actualPrice > 0 && item.actualPrice !== item.referencePrice && (
                    <div className="mt-2 pt-2 border-t border-[#DFD7C7]/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#4A5750]">
                        Cambiaste el precio ({formatCLP(item.referencePrice)} →{' '}
                        <strong>{formatCLP(item.actualPrice)}</strong>):
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { savePriceToCatalog: true })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                            item.savePriceToCatalog !== false
                              ? 'bg-[#2C463F] text-white'
                              : 'bg-white text-[#5F6B64] border border-[#D8CEB8]'
                          }`}
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          Actualizar catálogo al finalizar
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { savePriceToCatalog: false })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                            item.savePriceToCatalog === false
                              ? 'bg-[#C69749] text-white'
                              : 'bg-white text-[#5F6B64] border border-[#D8CEB8]'
                          }`}
                        >
                          <Tag className="w-3.5 h-3.5" />
                          Solo oferta por hoy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right 4 cols: Sticky Live Supermarket Calculator Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div className="rounded-2xl bg-[#2C463F] text-white p-5 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#CBE2D8]">
                <Calculator className="w-4 h-4 text-[#E5B96E]" />
                Calculadora en Vivo
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-white/15 font-semibold">
                {totals.checkedCount} / {totals.activeBuyCount} en carro
              </span>
            </div>

            {/* Primary Real-Time Cart Counter */}
            <div className="rounded-xl bg-white/10 border border-white/15 p-4">
              <div className="text-xs text-[#D5E6DF] font-medium">
                Total Real en tu Carro Ahora (Caja Líder)
              </div>
              <div className="font-serif text-4xl font-bold tracking-tight text-white mt-1">
                {formatCLP(totals.inCartReal)}
              </div>
              <div className="text-xs text-[#CFE0D9] mt-1.5 flex items-center justify-between">
                <span>Ref. de esos productos: {formatCLP(totals.inCartEstimated)}</span>
                {totals.inCartDiff !== 0 && (
                  <span
                    className={`px-2 py-0.5 rounded font-bold ${
                      totals.inCartDiff < 0
                        ? 'bg-emerald-400/20 text-emerald-200'
                        : 'bg-amber-400/25 text-amber-200'
                    }`}
                  >
                    {totals.inCartDiff > 0
                      ? `+${formatCLP(totals.inCartDiff)}`
                      : formatCLP(totals.inCartDiff)}
                  </span>
                )}
              </div>
            </div>

            {/* Full List Projection Comparison */}
            <div className="space-y-2 text-sm border-t border-white/15 pt-3">
              <div className="flex items-center justify-between text-[#D5E6DF]">
                <span>Lista completa (Precio Ref.):</span>
                <span className="font-semibold">{formatCLP(totals.estimatedAll)}</span>
              </div>
              <div className="flex items-center justify-between text-white">
                <span>Lista completa (Con precios reales):</span>
                <span className="font-bold text-base">{formatCLP(totals.projectedRealAll)}</span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#CBE2D8]">Diferencia vs. Referencia:</span>
                <span
                  className={`font-bold ${
                    totals.diffAll <= 0 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {totals.diffAll === 0
                    ? 'Exacto al plan'
                    : totals.diffAll > 0
                    ? `+${formatCLP(totals.diffAll)} sobre ref.`
                    : `${formatCLP(totals.diffAll)} de ahorro`}
                </span>
              </div>
            </div>

            {/* Budget Context */}
            <div className="rounded-xl bg-black/20 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#CBE2D8]">Presupuesto mensual hogar:</span>
                <span className="font-bold">{formatCLP(state.monthlyBudget)}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    totals.projectedRealAll > state.monthlyBudget ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((totals.projectedRealAll / Math.max(1, state.monthlyBudget)) * 100))}%`,
                  }}
                />
              </div>
              <div className="text-[11px] text-[#CBE2D8]">
                Esta compra representa el{' '}
                <strong>
                  {Math.round((totals.projectedRealAll / Math.max(1, state.monthlyBudget)) * 100)}%
                </strong>{' '}
                del presupuesto mensual ({state.activeTripMeta.daysCovered} días ·{' '}
                {formatCLP(
                  totals.projectedRealAll /
                    Math.max(1, state.activeTripMeta.daysCovered * state.activeTripMeta.peopleCount)
                )}{' '}
                por persona/día).
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={totals.checkedCount === 0}
                onClick={() => setShowCheckoutModal(true)}
                className="w-full py-3 px-4 rounded-xl bg-[#E5B96E] hover:bg-[#d9ab5c] disabled:opacity-45 text-[#1F2D28] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Finalizar y Registrar Compra ({totals.checkedCount})
              </button>

              {totals.checkedCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      activeCart: prev.activeCart.map((i) => ({ ...i, checked: false, actualPrice: null })),
                    }))
                  }
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#D5E6DF] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Desmarcar carro actual
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Live Calculator Bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 px-3 pointer-events-none">
        <div className="pointer-events-auto rounded-2xl bg-[#2C463F] text-white px-4 py-3 shadow-xl border border-white/15 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#CBE2D8] font-semibold">
              En Carro ({totals.checkedCount}/{totals.activeBuyCount}) · Lista {formatCLP(totals.projectedRealAll)}
            </div>
            <div className="font-serif text-xl font-bold leading-tight">
              Caja Real: {formatCLP(totals.inCartReal)}
            </div>
          </div>
          <button
            type="button"
            disabled={totals.checkedCount === 0}
            onClick={() => setShowCheckoutModal(true)}
            className="px-3.5 py-2 rounded-xl bg-[#E5B96E] disabled:opacity-40 text-[#1F2D28] text-xs font-bold shrink-0 cursor-pointer"
          >
            Guardar Compra
          </button>
        </div>
      </div>

      {/* Checkout / Register Purchase Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleFinishPurchase}
            className="w-full max-w-md rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-serif text-2xl font-bold text-[#1F2D28]">
              Guardar Compra en Historial
            </h3>
            <p className="text-sm text-[#5F6B64]">
              Se registrarán los <strong>{totals.checkedCount} productos</strong> marcados en el carro por un total real de{' '}
              <strong className="text-[#2C463F]">{formatCLP(totals.inCartReal)}</strong> y se actualizarán los precios definitivos en tu catálogo.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Supermercado</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F3EB] border border-[#D8CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">¿Quién realizó la compra?</label>
                <select
                  value={buyer}
                  onChange={(e) => setBuyer(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F3EB] border border-[#D8CEB8] text-sm"
                >
                  <option value="Fabián & Liz">Fabián & Liz</option>
                  <option value="Fabián">Fabián</option>
                  <option value="Liz">Liz</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Nota o nombre de compra</label>
                <input
                  type="text"
                  value={tripNotes}
                  onChange={(e) => setTripNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F3EB] border border-[#D8CEB8] text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-[#2C463F] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepUnchecked}
                  onChange={(e) => setKeepUnchecked(e.target.checked)}
                  className="rounded accent-[#2C463F] w-4 h-4"
                />
                Mantener los productos NO marcados como pendientes para la próxima ida
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="px-4 py-2 rounded-xl border border-[#D8CEB8] text-sm font-semibold text-[#5F6B64]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
              >
                Confirmar y Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
