'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  ShoppingCart,
  Utensils,
  Tags,
  Wallet,
  CloudCheck,
  RefreshCw,
  AlertCircle,
  Maximize2,
} from 'lucide-react';
import { AppState } from '@/types/app';
import BentoHubDashboard, { NavTabKey } from '@/components/BentoHubDashboard';
import ShoppingCalculatorView from '@/components/ShoppingCalculatorView';
import MealPlannerView from '@/components/MealPlannerView';
import CatalogView from '@/components/CatalogView';
import DashboardHistoryView from '@/components/DashboardHistoryView';
import PersonalFocusModal, { PersonKey } from '@/components/PersonalFocusModal';

interface Props {
  initialState: AppState;
  initialStorageMode: string;
}

const LOCAL_BACKUP_KEY = 'lider_plan_hogar_backup_v1';

export default function AppClient({ initialState, initialStorageMode }: Props) {
  const [state, setState] = useState<AppState>(initialState);
  const [activeTab, setActiveTab] = useState<NavTabKey>('hub');
  const [focusPerson, setFocusPerson] = useState<PersonKey | null>(null);
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [storageMode, setStorageMode] = useState(initialStorageMode);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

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

  const navItems: {
    id: NavTabKey;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: 'hub',
      label: 'Dashboard',
      shortLabel: 'Inicio',
      icon: <Home className="w-3.5 h-3.5" />,
    },
    {
      id: 'comidas',
      label: 'Plan Saludable',
      shortLabel: 'Comidas',
      icon: <Utensils className="w-3.5 h-3.5" />,
    },
    {
      id: 'super',
      label: 'Súper & Calc',
      shortLabel: 'Súper',
      icon: <ShoppingCart className="w-3.5 h-3.5" />,
      badge: `${inCartCount}/${totalItems}`,
    },
    {
      id: 'catalogo',
      label: 'Catálogo Precios',
      shortLabel: 'Catálogo',
      icon: <Tags className="w-3.5 h-3.5" />,
    },
    {
      id: 'dashboard',
      label: 'Finanzas & Boletas',
      shortLabel: 'Finanzas',
      icon: <Wallet className="w-3.5 h-3.5" />,
    },
  ];

  const handleLegacySwitch = (tab: 'super' | 'comidas' | 'catalogo' | 'dashboard') => {
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-[#F1EAE0] text-[#1E282A] flex flex-col lg:flex-row">
      {/* Desktop Floating Rounded Dark-Teal Pill Sidebar (Exact match to reference image!) */}
      <div className="hidden lg:block lg:w-64 xl:w-68 shrink-0 p-3.5 sticky top-0 h-screen">
        <aside className="h-full w-full rounded-[28px] bg-[#2A444A] text-[#F4EFE6] border border-[#1E3237] shadow-lg flex flex-col justify-between overflow-hidden relative">
          {/* Top Navigation Section */}
          <div className="p-4 space-y-4 z-10">
            <div className="px-2 pt-1 pb-2 border-b border-white/12 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-[#E3AE88] font-bold">
                  All-In-One Hogar
                </div>
                <div className="font-serif text-lg font-bold text-white leading-tight">
                  {state.householdName}
                </div>
              </div>
              <div title={`Estado: ${storageMode}`}>
                {syncStatus === 'saving' && (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E3AE88]" />
                )}
                {syncStatus === 'saved' && <CloudCheck className="w-4 h-4 text-[#A9D8B8]" />}
                {syncStatus === 'error' && <AlertCircle className="w-4 h-4 text-amber-300" />}
              </div>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs xl:text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#48666D] text-white border border-[#7C9BA1] shadow-xs'
                        : 'text-[#DCE7E9] hover:bg-white/8 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#E3AE88] text-[#1E282A] flex items-center justify-center shrink-0 shadow-2xs">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/25 text-[#F4EFE6] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Quick Individual Fullscreen Buttons inside Sidebar */}
            <div className="pt-1 space-y-1.5">
              <div className="px-2 text-[10px] uppercase tracking-wider text-[#B8CDD1] font-bold">
                Vista Grande Individual
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setFocusPerson('liz')}
                  className="py-2 px-2 rounded-xl bg-[#EFE3EA] text-[#4A2533] hover:bg-white text-xs font-extrabold shadow-2xs cursor-pointer"
                >
                  🌸 Lo de Liz
                </button>
                <button
                  type="button"
                  onClick={() => setFocusPerson('fabian')}
                  className="py-2 px-2 rounded-xl bg-[#F3DFC8] text-[#1E282A] hover:bg-white text-xs font-extrabold shadow-2xs cursor-pointer"
                >
                  💪 Lo Mío
                </button>
              </div>
            </div>
          </div>

          {/* Quote + Bottom Mountain Summit Trail Illustration (Exact homage to left sidebar in reference!) */}
          <div className="relative pt-2">
            <div className="px-5 pb-32 z-10 relative">
              <div className="font-serif text-3xl leading-none text-[#DFA682] select-none">“</div>
              <p className="text-xs leading-relaxed text-[#E4ECEE] font-medium -mt-2">
                Disciplina hoy,
                <br />
                salud y éxito
                <br />
                mañana.
              </p>
            </div>

            {/* Layered Mountain Peak & Winding Golden Trail SVG */}
            <svg
              viewBox="0 0 240 165"
              className="w-full h-36 absolute bottom-0 left-0 right-0 pointer-events-none"
              preserveAspectRatio="none"
            >
              {/* Distant sky glow */}
              <circle cx="120" cy="48" r="38" fill="#F2DEC4" opacity="0.16" />
              {/* Flag at summit */}
              <line x1="120" y1="16" x2="120" y2="38" stroke="#F4EFE6" strokeWidth="2" />
              <polygon points="121,17 140,23 121,29" fill="#D97F57" />
              {/* Main Mountain Peak */}
              <polygon points="20,165 120,35 220,165" fill="#466870" />
              <polygon points="120,35 152,78 132,82 120,66 106,80 94,70" fill="#F3ECE1" opacity="0.9" />
              <polygon points="120,35 220,165 142,165" fill="#35535A" />
              {/* Side Hills */}
              <polygon points="-15,165 55,95 125,165" fill="#21383D" opacity="0.85" />
              <polygon points="135,165 198,98 255,165" fill="#1D3237" opacity="0.9" />
              {/* Winding Golden Trail to the Summit */}
              <path
                d="M 120 38 C 128 56, 102 68, 118 86 C 136 104, 92 118, 122 138 C 142 150, 112 158, 98 165 L 138 165 C 146 154, 158 144, 134 130 C 110 115, 146 102, 127 82 C 112 66, 134 54, 123 38 Z"
                fill="#E3B386"
              />
              {/* Dark Pine Silhouettes at bottom */}
              <polygon points="14,165 24,132 34,165" fill="#15262A" />
              <polygon points="30,165 39,140 48,165" fill="#182C30" />
              <polygon points="196,165 207,130 218,165" fill="#15262A" />
              <polygon points="214,165 224,138 234,165" fill="#182C30" />
            </svg>
          </div>
        </aside>
      </div>

      {/* Mobile Top Header (Safe-area aware for iOS & Android + 1-Tap Liz / Fabián Big Buttons) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#2A444A] text-white px-3.5 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2 shadow-sm border-b border-[#1E3237]">
        <div className="min-w-0">
          <div className="font-serif text-base sm:text-lg font-bold leading-tight truncate">
            Hogar {state.householdName}
          </div>
          <div className="text-[10px] text-[#BDD2C9] flex items-center gap-1">
            {syncStatus === 'saving' ? (
              <>
                <RefreshCw className="w-2.5 h-2.5 animate-spin text-[#E3AE88]" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <CloudCheck className="w-3 h-3 text-[#A9D8B8]" />
                <span>Sincronizado</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setFocusPerson('liz')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EFE3EA] text-[#4A2533] text-xs font-extrabold shadow-xs cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            🌸 Liz
          </button>
          <button
            type="button"
            onClick={() => setFocusPerson('fabian')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F3DFC8] text-[#1E282A] text-xs font-extrabold shadow-xs cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            💪 Mío
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-3.5 sm:px-5 lg:px-6 py-4 max-w-7xl mx-auto w-full">
        {activeTab === 'hub' && (
          <BentoHubDashboard
            state={state}
            onUpdateState={handleUpdateState}
            onNavigate={setActiveTab}
            onOpenFocusPerson={(who) => setFocusPerson(who)}
          />
        )}
        {activeTab === 'super' && (
          <ShoppingCalculatorView
            state={state}
            onUpdateState={handleUpdateState}
            onSwitchTab={handleLegacySwitch}
          />
        )}
        {activeTab === 'comidas' && (
          <MealPlannerView
            state={state}
            onUpdateState={handleUpdateState}
            onSwitchTab={handleLegacySwitch}
            onOpenFocusPerson={(who) => setFocusPerson(who)}
          />
        )}
        {activeTab === 'catalogo' && (
          <CatalogView state={state} onUpdateState={handleUpdateState} />
        )}
        {activeTab === 'dashboard' && (
          <DashboardHistoryView state={state} onUpdateState={handleUpdateState} />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (5 Tabs with Warm Bento Colors) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF6EF] border-t-[1.5px] border-[#9E8872] grid grid-cols-5 px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-lg">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                active ? 'text-white bg-[#2A444A]' : 'text-[#5A6568]'
              }`}
            >
              {item.icon}
              <span className="mt-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Screen Big View Modal for Liz or Fabián */}
      {focusPerson && (
        <PersonalFocusModal
          person={focusPerson}
          state={state}
          onClose={() => setFocusPerson(null)}
          onSwitchPerson={(who) => setFocusPerson(who)}
          onUpdateState={handleUpdateState}
        />
      )}
    </div>
  );
}
