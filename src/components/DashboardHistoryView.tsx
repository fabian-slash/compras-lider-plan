'use client';

import React, { useMemo, useState } from 'react';
import {
  Receipt,
  TrendingUp,
  Wallet,
  Calendar,
  ChevronDown,
  ChevronUp,
  Plus,
  CheckCircle2,
  Edit3,
} from 'lucide-react';
import { AppState, PurchaseRecord } from '@/types/app';
import { formatCLP, getCategoryMeta } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export default function DashboardHistoryView({ state, onUpdateState }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(
    state.purchaseHistory[0]?.id || null
  );
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(state.monthlyBudget));
  const [showManualPurchase, setShowManualPurchase] = useState(false);
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualStore, setManualStore] = useState('Líder Express');
  const [manualBuyer, setManualBuyer] = useState('Fabián & Liz');
  const [manualTotal, setManualTotal] = useState('');
  const [manualNotes, setManualNotes] = useState('');

  // Current active list breakdown by category
  const categoryBreakdown = useMemo(() => {
    const totalsByCat: Record<string, number> = {};
    let grandTotal = 0;

    for (const item of state.activeCart) {
      const qty = Math.max(0, item.plannedQty - item.inHomeQty);
      const unitP = item.actualPrice !== null ? item.actualPrice : item.referencePrice || 0;
      const sub = Math.round(qty * unitP);
      if (sub > 0) {
        totalsByCat[item.category] = (totalsByCat[item.category] || 0) + sub;
        grandTotal += sub;
      }
    }

    const rows = Object.entries(totalsByCat)
      .map(([category, total]) => ({
        category,
        total,
        pct: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { rows, grandTotal };
  }, [state.activeCart]);

  // Stats from Purchase History
  const historyStats = useMemo(() => {
    const currentMonthPrefix = new Date().toISOString().slice(0, 7); // YYYY-MM
    const thisMonthPurchases = state.purchaseHistory.filter((p) =>
      p.date.startsWith(currentMonthPrefix)
    );
    const spentThisMonth = thisMonthPurchases.reduce((s, p) => s + p.actualTotal, 0);
    const total2026 = state.purchaseHistory.reduce((s, p) => s + p.actualTotal, 0);
    const avgTicket =
      state.purchaseHistory.length > 0
        ? Math.round(total2026 / state.purchaseHistory.length)
        : 0;

    return {
      spentThisMonth,
      thisMonthCount: thisMonthPurchases.length,
      total2026,
      avgTicket,
    };
  }, [state.purchaseHistory]);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(10000, Math.round(parseFloat(budgetInput) || 250000));
    onUpdateState((prev) => ({ ...prev, monthlyBudget: val }));
    setEditingBudget(false);
  };

  const handleAddManualPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Math.round(parseFloat(manualTotal) || 0));
    if (amt <= 0) return;

    const rec: PurchaseRecord = {
      id: `manual-${Date.now()}`,
      date: manualDate,
      store: manualStore || 'Líder Express',
      buyer: manualBuyer,
      itemCount: 1,
      estimatedTotal: amt,
      actualTotal: amt,
      notes: manualNotes || 'Registro rápido de boleta',
      items: [],
    };

    onUpdateState((prev) => ({
      ...prev,
      purchaseHistory: [rec, ...prev.purchaseHistory],
    }));
    setManualTotal('');
    setManualNotes('');
    setShowManualPurchase(false);
  };

  const remainingBudget = state.monthlyBudget - historyStats.spentThisMonth;

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Top Hero Cards (Inspired by Financial Template 1.0) */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#C69749]">
              Control Financiero & Supermercado · {state.householdName}
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F2D28]">
              Resumen Mensual e Historial de Compras
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowManualPurchase((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Registrar boleta manual
          </button>
        </div>

        {showManualPurchase && (
          <form
            onSubmit={handleAddManualPurchase}
            className="rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Fecha</label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Comercio</label>
              <input
                type="text"
                value={manualStore}
                onChange={(e) => setManualStore(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Total Boleta ($)</label>
              <input
                type="number"
                required
                min="100"
                value={manualTotal}
                onChange={(e) => setManualTotal(e.target.value)}
                placeholder="Ej. 45990"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">Nota</label>
              <input
                type="text"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Compra reposición..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
              />
            </div>
            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
            >
              Guardar boleta
            </button>
          </form>
        )}

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DFD1] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6E7871]">
              <span>PRESUPUESTO MENSUAL</span>
              <button
                type="button"
                onClick={() => {
                  setBudgetInput(String(state.monthlyBudget));
                  setEditingBudget((v) => !v);
                }}
                className="text-[#2C463F] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" /> Editar
              </button>
            </div>
            {editingBudget ? (
              <form onSubmit={handleSaveBudget} className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-full px-2.5 py-1 rounded-lg bg-white border border-[#2C463F] text-sm font-bold"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-semibold"
                >
                  OK
                </button>
              </form>
            ) : (
              <div className="font-serif text-3xl font-bold text-[#1F2D28] mt-1">
                {formatCLP(state.monthlyBudget)}
              </div>
            )}
            <p className="text-xs text-[#6E7871] mt-1">Meta mensual definida para ambos</p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DFD1] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6E7871]">
              <span>COMPRAS REGISTRADAS ESTE MES</span>
              <Wallet className="w-4 h-4 text-[#2C463F]" />
            </div>
            <div className="font-serif text-3xl font-bold text-[#2C463F] mt-1">
              {formatCLP(historyStats.spentThisMonth)}
            </div>
            <p className="text-xs text-[#6E7871] mt-1">
              {historyStats.thisMonthCount} compras cerradas · Restante:{' '}
              <strong className={remainingBudget >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                {formatCLP(remainingBudget)}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DFD1] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6E7871]">
              <span>TU LISTA ACTIVA ACTUAL</span>
              <TrendingUp className="w-4 h-4 text-[#C69749]" />
            </div>
            <div className="font-serif text-3xl font-bold text-[#1F2D28] mt-1">
              {formatCLP(categoryBreakdown.grandTotal)}
            </div>
            <p className="text-xs text-[#6E7871] mt-1">
              {state.activeCart.length} productos en preparación para Líder Express
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DFD1] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6E7871]">
              <span>TICKET PROMEDIO BOLETAS</span>
              <Calendar className="w-4 h-4 text-[#2C463F]" />
            </div>
            <div className="font-serif text-3xl font-bold text-[#1F2D28] mt-1">
              {formatCLP(historyStats.avgTicket)}
            </div>
            <p className="text-xs text-[#6E7871] mt-1">
              Sobre {state.purchaseHistory.length} boletas en tu historial
            </p>
          </div>
        </div>
      </div>

      {/* Middle Bento Row: Category Breakdown + Weekly Habit Adherence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#1F2D28]">
            Distribución por Categorías (Lista Actual)
          </h2>
          {categoryBreakdown.rows.length === 0 ? (
            <p className="text-sm text-[#6E7871]">Agrega productos a tu lista para ver el desglose.</p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.rows.map((row) => {
                const meta = getCategoryMeta(row.category);
                return (
                  <div key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1F2D28]">
                        {meta.emoji} {row.category}
                      </span>
                      <span className="font-bold text-[#2C463F]">
                        {formatCLP(row.total)}{' '}
                        <span className="text-[#78837C] font-normal">({row.pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EFEAE0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2C463F]"
                        style={{ width: `${Math.max(3, row.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#1F2D28]">
            Seguimiento Hábito Saludable Semanal
          </h2>
          <p className="text-xs text-[#5F6B64]">
            Marca cada día que cumplieron su plan de alimentación saludable sin pedir delivery fuera de presupuesto.
          </p>
          <div className="grid grid-cols-7 gap-2 pt-1">
            {state.weeklyPlan.map((d, idx) => (
              <button
                key={d.day}
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    weeklyPlan: prev.weeklyPlan.map((item, i) =>
                      i === idx ? { ...item, completed: !item.completed } : item
                    ),
                  }))
                }
                className={`rounded-xl py-3 px-1 flex flex-col items-center gap-1.5 border transition cursor-pointer ${
                  d.completed
                    ? 'bg-[#2C463F] text-white border-[#2C463F]'
                    : 'bg-[#FAF7F0] text-[#4A5750] border-[#E6DFD1] hover:border-[#2C463F]'
                }`}
              >
                <span className="text-[11px] font-bold">{d.day.slice(0, 3)}</span>
                <CheckCircle2 className={`w-4 h-4 ${d.completed ? 'opacity-100' : 'opacity-25'}`} />
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-[#F4EFE4] p-3.5 text-xs text-[#3C4A43] space-y-1">
            <div className="font-bold text-[#2C463F]">Progreso de esta semana</div>
            <div>
              {state.weeklyPlan.filter((d) => d.completed).length} de 7 días completados (
              {Math.round((state.weeklyPlan.filter((d) => d.completed).length / 7) * 100)}%).
            </div>
          </div>
        </div>
      </div>

      {/* Purchase History Table / Accordion */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1F2D28] flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#2C463F]" />
              Registro de Compras Realizadas ({state.purchaseHistory.length})
            </h2>
            <p className="text-xs text-[#5F6B64]">
              Incluye tus boletas históricas de Líder Express 2026 más cada compra nueva que finalices en la app.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {state.purchaseHistory.map((rec) => {
            const isOpen = expandedId === rec.id;
            const diff = rec.actualTotal - rec.estimatedTotal;

            return (
              <div
                key={rec.id}
                className="rounded-xl border border-[#E6DFD1] bg-[#FAF7F0] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : rec.id)}
                  className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#F3EEE3] transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="px-2.5 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-bold">
                      {rec.date}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-[#1F2D28]">
                        {rec.store} · <span className="text-[#5F6B64] font-normal">{rec.buyer}</span>
                      </div>
                      <div className="text-xs text-[#6E7871]">
                        {rec.notes} · {rec.itemCount} productos
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {diff !== 0 && (
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded ${
                          diff < 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {diff > 0 ? `+${formatCLP(diff)}` : formatCLP(diff)} vs ref.
                      </span>
                    )}
                    <span className="font-serif text-lg font-bold text-[#1F2D28]">
                      {formatCLP(rec.actualTotal)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#5F6B64]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5F6B64]" />
                    )}
                  </div>
                </button>

                {isOpen && rec.items && rec.items.length > 0 && (
                  <div className="bg-white border-t border-[#E6DFD1] px-4 py-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {rec.items.map((line, i) => (
                        <div
                          key={`${rec.id}-${i}`}
                          className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-[#FAF7F0] border border-[#ECE5D8]"
                        >
                          <span className="font-medium text-[#1F2D28] truncate pr-2">
                            {line.qty}× {line.name}
                          </span>
                          <span className="font-bold text-[#2C463F] shrink-0">
                            {formatCLP(line.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
