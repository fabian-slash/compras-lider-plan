'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ShoppingCart,
  Utensils,
  Tags,
  LayoutDashboard,
  CloudCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { AppState } from '@/types/app';
import ShoppingCalculatorView from '@/components/ShoppingCalculatorView';
import MealPlannerView from '@/components/MealPlannerView';
import CatalogView from '@/components/CatalogView';
import DashboardHistoryView from '@/components/DashboardHistoryView';
import { formatCLP } from '@/lib/format';

type TabKey = 'super' | 'comidas' | 'catalogo' | 'dashboard';

interface Props {
  initialState: AppState;
  initialStorageMode: string;
}

const LOCAL_BACKUP_KEY = 'lider_plan_hogar_backup_v1';

export default function AppClient({ initialState, initialStorageMode }: Props) {
  const [state, setState] = useState<AppState>(initialState);
  const [activeTab, setActiveTab] = useState<TabKey>('super');
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [storageMode, setStorageMode] = useState(initialStorageMode);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  // Hydrate newer local backup only if initialState had no cloud timestamp yet
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
      if (raw && !initialState.updatedAt) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed?.catalog?.length) {
          setState(parsed);
        }
      }
    } catch {
      // ignore local storage errors
    }
  }, [initialState.updatedAt]);

  const persistStateToServer = async (nextState: AppState) => {
    setSyncStatus('saving');
    try {
      localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(nextState));
    } catch {
      // ignore quota errors
    }

    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: nextState }),
      });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      if (data.storageMode) setStorageMode(data.storageMode);
      setSyncStatus('saved');
    } catch (err) {
      console.error('Failed syncing state:', err);
      setSyncStatus('error');
    }
  };

  const handleUpdateState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSyncStatus('saving');
      saveTimerRef.current = setTimeout(() => {
        void persistStateToServer(next);
      }, 450);
      return next;
    });
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const inCartCount = state.activeCart.filter((i) => i.checked).length;
  const totalItems = state.activeCart.length;
  const quickCartTotal = state.activeCart.reduce((acc, item) => {
    if (!item.checked) return acc;
    const qty = Math.max(0, item.plannedQty - item.inHomeQty);
    const unit = item.actualPrice !== null ? item.actualPrice : item.referencePrice || 0;
    return acc + Math.round(qty * unit);
  }, 0);

  const navItems: { id: TabKey; label: string; shortLabel: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'super',
      label: 'Súper & Calculadora',
      shortLabel: 'Súper',
      icon: <ShoppingCart className="w-4 h-4" />,
      badge: `${inCartCount}/${totalItems}`,
    },
    {
      id: 'comidas',
      label: 'Plan Saludable',
      shortLabel: 'Comidas',
      icon: <Utensils className="w-4 h-4" />,
    },
    {
      id: 'catalogo',
      label: 'Catálogo y Precios',
      shortLabel: 'Catálogo',
      icon: <Tags className="w-4 h-4" />,
      badge: String(state.catalog.length),
    },
    {
      id: 'dashboard',
      label: 'Resumen & Boletas',
      shortLabel: 'Historial',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F3EB] text-[#1F2D28] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar (Inspired by Study/Notion Setup & Financial Control 1.0) */}
      <aside className="hidden lg:flex lg:w-68 xl:w-72 shrink-0 bg-[#263D36] text-[#F5F1E8] flex-col justify-between p-5 sticky top-0 h-screen">
        <div className="space-y-6">
          {/* Brand */}
          <div className="border-b border-white/15 pb-4">
            <div className="text-[11px] uppercase tracking-widest text-[#E5B96E] font-bold">
              Hogar {state.householdName}
            </div>
            <div className="font-serif text-2xl font-bold tracking-tight text-white mt-0.5">
              Líder & Plan Sano
            </div>
            <p className="text-xs text-[#BDD2C9] mt-1">
              Compras inteligentes, precios reales y alimentación saludable
            </p>
          </div>

          {/* Navigation */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#F7F3EB] text-[#1F2D28] shadow-sm'
                      : 'text-[#D7E5DF] hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                        active ? 'bg-[#2C463F] text-white' : 'bg-white/15 text-[#E5ECE9]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mini Live Cart Summary inside Sidebar */}
          <div className="rounded-2xl bg-white/8 border border-white/12 p-4 space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-[#E5B96E] font-bold">
              Carro Actual Líder Express
            </div>
            <div className="font-serif text-2xl font-bold text-white">
              {formatCLP(quickCartTotal)}
            </div>
            <div className="text-xs text-[#BDD2C9]">
              {inCartCount} productos marcados en el carro de {totalItems} en lista
            </div>
          </div>
        </div>

        {/* Cloud Sync Footer */}
        <div className="border-t border-white/15 pt-4 text-xs text-[#BDD2C9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {syncStatus === 'saving' && (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E5B96E]" />
                <span>Guardando cambios...</span>
              </>
            )}
            {syncStatus === 'saved' && (
              <>
                <CloudCheck className="w-4 h-4 text-emerald-300" />
                <span>
                  Sincronizado ({storageMode === 'vercel-blob' ? 'Nube Vercel' : 'Local'})
                </span>
              </>
            )}
            {syncStatus === 'error' && (
              <>
                <AlertCircle className="w-4 h-4 text-amber-300" />
                <span>Respaldo en dispositivo</span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#263D36] text-white px-4 py-3 flex items-center justify-between shadow-sm">
        <div>
          <div className="font-serif text-lg font-bold leading-tight">Líder & Plan Sano</div>
          <div className="text-[11px] text-[#BDD2C9]">{state.householdName} · Precios & Comidas</div>
        </div>
        <div className="text-xs px-2.5 py-1 rounded-full bg-white/12 flex items-center gap-1.5">
          {syncStatus === 'saving' ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin text-[#E5B96E]" />
              <span>Guardando</span>
            </>
          ) : (
            <>
              <CloudCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Sincronizado</span>
            </>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-3.5 sm:px-6 lg:px-8 py-5 max-w-7xl mx-auto w-full">
        {activeTab === 'super' && (
          <ShoppingCalculatorView
            state={state}
            onUpdateState={handleUpdateState}
            onSwitchTab={setActiveTab}
          />
        )}
        {activeTab === 'comidas' && (
          <MealPlannerView
            state={state}
            onUpdateState={handleUpdateState}
            onSwitchTab={setActiveTab}
          />
        )}
        {activeTab === 'catalogo' && (
          <CatalogView state={state} onUpdateState={handleUpdateState} />
        )}
        {activeTab === 'dashboard' && (
          <DashboardHistoryView state={state} onUpdateState={handleUpdateState} />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFCF7] border-t border-[#DDD4C3] grid grid-cols-4 px-1 py-1.5 shadow-lg">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active ? 'text-[#2C463F] bg-[#2C463F]/10' : 'text-[#6E7871]'
              }`}
            >
              {item.icon}
              <span className="mt-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
