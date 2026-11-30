'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Calendar,
  ShoppingCart,
  Sparkles,
  Target,
  ClipboardList,
  Wallet,
  HeartPulse,
  Refrigerator,
  Utensils,
  Hourglass,
  CheckCircle2,
} from 'lucide-react';
import { AppState } from '@/types/app';
import { formatCLP } from '@/lib/format';
import { PersonKey } from '@/components/PersonalFocusModal';

export type NavTabKey = 'hub' | 'comidas' | 'super' | 'catalogo' | 'dashboard';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onNavigate: (tab: NavTabKey) => void;
  onOpenFocusPerson: (who: PersonKey) => void;
}

const HABIT_ROWS = [
  { id: 'comidas', label: 'Cumplir menú sano' },
  { id: 'agua', label: 'Tomar 2L de agua' },
  { id: 'cena20', label: 'Cena < 20:00 (sin pan)' },
  { id: 'entreno', label: 'Entreno / Caminata' },
  { id: 'ceroazucar', label: 'Cero azúcar / picoteo' },
];

const DAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function getActivePlanDayIdx(): number {
  const jsDay = new Date().getDay();
  // On Sunday night show Lunes (mañana) so Monday's Tallarines con Tártara is front & center!
  if (jsDay === 0) return 0;
  return jsDay - 1;
}

export default function BentoHubDashboard({
  state,
  onUpdateState,
  onNavigate,
  onOpenFocusPerson,
}: Props) {
  const [clockStr, setClockStr] = useState('22:08');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(getActivePlanDayIdx);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockStr(
        now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 20000);
    return () => clearInterval(timer);
  }, []);

  const now = new Date();
  const dayNum = now.getDate();
  const dateFormatted = now.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const weekdayFormatted = now.toLocaleDateString('es-CL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const activeDay = state.weeklyPlan[selectedDayIdx] || state.weeklyPlan[0];
  const completedDaysCount = state.weeklyPlan.filter((d) => d.completed).length;
  const weekProgressPct = Math.round((completedDaysCount / 7) * 100);

  const pendingShopItems = state.activeCart.filter(
    (i) => !i.checked && Math.max(0, i.plannedQty - i.inHomeQty) > 0
  );
  const checkedShopCount = state.activeCart.filter((i) => i.checked).length;

  const pantryItems = state.pantry ?? [];
  const inStockCount = pantryItems.filter((p) => p.inStock).length;
  const pantryPct =
    pantryItems.length > 0 ? Math.round((inStockCount / pantryItems.length) * 100) : 100;

  const liz = state.nutritionProfiles?.liz ?? {
    name: 'Liz',
    currentWeightKg: 56,
    targetWeightKg: 51,
    dailyCalories: 1400,
    dailyProteinG: 100,
  };
  const fabian = state.nutritionProfiles?.fabian ?? {
    name: 'Fabián',
    currentWeightKg: 78,
    targetWeightKg: 75,
    dailyCalories: 2150,
    dailyProteinG: 165,
  };

  const latestBoleta = state.purchaseHistory[0];
  const pendingEstimatedCLP = pendingShopItems.reduce(
    (sum, i) => sum + Math.round(Math.max(0, i.plannedQty - i.inHomeQty) * (i.referencePrice || 0)),
    0
  );

  const defaultNote =
    'Mañana Lunes: Tallarines con carne tártara magra.\nEn casa: 6 latas atún Líder, 3 de alcachofas y 250g cerezas.';
  const quickNoteValue = state.quickNotes !== undefined ? state.quickNotes : defaultNote;

  const toggleTodayMealCheck = (slotKey: string) => {
    const key = `hub-${activeDay.day}-${slotKey}`;
    onUpdateState((prev) => ({
      ...prev,
      personalChecks: {
        ...(prev.personalChecks || {}),
        [key]: !prev.personalChecks?.[key],
      },
    }));
  };

  const toggleHabitCell = (habitId: string, dIdx: number) => {
    const key = `${habitId}-${dIdx}`;
    onUpdateState((prev) => ({
      ...prev,
      habitChecks: {
        ...(prev.habitChecks || {}),
        [key]: !prev.habitChecks?.[key],
      },
    }));
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* TOP DECORATIVE EDITORIAL HEADER (Taped Quote Note + Desk/Clock + Quick Focus Buttons) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1 pb-1">
        {/* Left: Taped Quote Paper Card */}
        <div className="relative inline-block self-start bg-[#F6EFE0] border border-[#CBBBA4] px-6 py-2.5 rounded-md shadow-xs -rotate-[0.8deg]">
          {/* Masking tape strip */}
          <div className="w-16 h-3.5 bg-[#DFC99B]/80 border border-[#CBB587]/50 absolute -top-2 left-1/2 -translate-x-1/2 rotate-[1.5deg] rounded-[2px]" />
          <p className="font-hand text-2xl sm:text-[27px] leading-tight text-[#1E282A] font-bold">
            Disciplina hoy, salud y metas mañana.
          </p>
        </div>

        {/* Right: Quick Big-View Buttons + Retro Digital Desk Clock */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenFocusPerson('liz')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#EFE2EA] hover:bg-[#e7d4e0] border-[1.5px] border-[#9E8872] text-[#4A2533] text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer"
          >
            🌸 Ver en Grande: Liz
          </button>
          <button
            type="button"
            onClick={() => onOpenFocusPerson('fabian')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#DCEAE4] hover:bg-[#cde0d8] border-[1.5px] border-[#9E8872] text-[#1D3B32] text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer"
          >
            💪 Ver en Grande: Mío
          </button>

          {/* Retro Digital Clock Widget matching top-right of reference image */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#2A444A] border-2 border-[#7E6B58] text-[#DCE9EB] font-mono text-base font-bold tracking-widest shadow-xs">
            <span>{clockStr}</span>
          </div>
        </div>
      </div>

      {/* ROW 1: 4-COLUMN TOP KPI BENTO STRIP (Exact match to TODAY'S DATE | STUDY HOURS | TASKS | COUNTDOWN) */}
      <div className="bento-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:divide-x divide-[#D8CBB8]">
        {/* KPI 1: Calendar Flip Date */}
        <div className="flex items-center gap-3.5 pr-2">
          <div className="w-14 h-14 rounded-2xl border-[1.5px] border-[#2A444A] bg-white overflow-hidden shrink-0 flex flex-col items-center shadow-2xs">
            <div className="w-full h-4 bg-[#DFA682] border-b border-[#2A444A] flex items-center justify-around px-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2A444A]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#2A444A]" />
            </div>
            <div className="flex-1 flex items-center justify-center font-serif text-xl font-extrabold text-[#1E282A]">
              {dayNum}
            </div>
          </div>
          <div>
            <div className="bento-title text-xs text-[#5A6568]">Fecha de Hoy</div>
            <div className="font-bold text-base sm:text-lg text-[#1E282A] capitalize">
              {dateFormatted}
            </div>
            <div className="text-xs text-[#6B7476] capitalize">{weekdayFormatted}</div>
          </div>
        </div>

        {/* KPI 2: Concentric Ring Gauge (Proteína & Despensa) */}
        <div className="flex items-center gap-3.5 sm:pl-4 pr-2">
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 60 60" className="w-14 h-14 -rotate-90">
              <circle cx="30" cy="30" r="24" fill="none" stroke="#E4DCD0" strokeWidth="5.5" />
              <circle
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke="#2A444A"
                strokeWidth="5.5"
                strokeDasharray="150.8"
                strokeDashoffset={150.8 * (1 - pantryPct / 100)}
                strokeLinecap="round"
              />
              <circle cx="30" cy="30" r="16" fill="none" stroke="#EFE6DA" strokeWidth="5" />
              <circle
                cx="30"
                cy="30"
                r="16"
                fill="none"
                stroke="#DFA682"
                strokeWidth="5"
                strokeDasharray="100.5"
                strokeDashoffset={100.5 * 0.15}
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="bento-title text-xs text-[#5A6568]">Meta Proteína Diaria</div>
            <div className="font-bold text-base sm:text-lg text-[#1E282A]">
              100g <span className="text-xs font-normal text-[#6B7476]">Liz</span> · 165g{' '}
              <span className="text-xs font-normal text-[#6B7476]">Fabián</span>
            </div>
            <div className="w-full h-1.5 bento-progress-track mt-1">
              <div className="h-full bento-progress-fill" style={{ width: `${pantryPct}%` }} />
            </div>
          </div>
        </div>

        {/* KPI 3: Shopping & Pantry Status */}
        <div
          onClick={() => onNavigate('super')}
          className="flex items-center gap-3.5 sm:pl-4 pr-2 cursor-pointer group"
        >
          <div className="w-13 h-13 rounded-2xl bg-[#F3DFC8] border-[1.5px] border-[#8C7058] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
            <CheckCircle2 className="w-7 h-7 text-[#2A444A]" />
          </div>
          <div>
            <div className="bento-title text-xs text-[#5A6568]">Despensa / Súper</div>
            <div className="font-extrabold text-xl text-[#1E282A]">
              {inStockCount} <span className="text-[#8E9698] font-normal">/</span>{' '}
              {pendingShopItems.length}
            </div>
            <div className="text-xs text-[#6B7476]">En casa · Por comprar</div>
          </div>
        </div>

        {/* KPI 4: Goal Target */}
        <div
          onClick={() => onOpenFocusPerson('liz')}
          className="flex items-center gap-3.5 sm:pl-4 cursor-pointer group"
        >
          <div className="w-13 h-13 rounded-2xl bg-[#E5ECE9] border-[1.5px] border-[#2A444A] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
            <Hourglass className="w-6 h-6 text-[#C5835A]" />
          </div>
          <div>
            <div className="bento-title text-xs text-[#5A6568]">Objetivo Físico</div>
            <div className="font-extrabold text-base sm:text-lg text-[#1E282A]">
              Liz {liz.currentWeightKg}→{liz.targetWeightKg}kg
            </div>
            <div className="text-xs text-[#6B7476]">Fabián: Músculo + cintura</div>
          </div>
        </div>
      </div>

      {/* ROW 2: 3-COLUMN BENTO (TODAY/TOMORROW PLAN | WEEKLY OVERVIEW | STICKY QUICK NOTES) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 2A: TODAY'S / TOMORROW'S PLAN (with terracotta left accent bar like reference) */}
        <div className="lg:col-span-5 bento-card p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="w-1.5 bg-[#C88D74] absolute left-0 top-4 bottom-4 rounded-r-full" />
          <div className="pl-2 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="bento-title text-lg">
                Menú · {activeDay.day}{' '}
                {selectedDayIdx === 0 && (
                  <span className="text-xs font-sans font-bold text-[#9C6340] normal-case">
                    (Mañana)
                  </span>
                )}
              </h2>
              <div className="flex items-center gap-1">
                {state.weeklyPlan.map((d, idx) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`w-6 h-6 rounded-md text-[10px] font-bold cursor-pointer ${
                      idx === selectedDayIdx
                        ? 'bg-[#2A444A] text-white'
                        : 'bg-[#EDE6DA] text-[#5A6568] hover:bg-[#DFD5C5]'
                    }`}
                  >
                    {d.day.slice(0, 1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {[
                { k: 'desayuno', tag: 'Desayuno', text: activeDay.desayuno },
                { k: 'merienda', tag: 'Colación', text: activeDay.merienda },
                { k: 'almuerzo', tag: 'Almuerzo', text: activeDay.almuerzo },
                { k: 'cena', tag: 'Cena <20h', text: activeDay.cena },
              ].map((row) => {
                const checked = Boolean(state.personalChecks?.[`hub-${activeDay.day}-${row.k}`]);
                return (
                  <button
                    key={row.k}
                    type="button"
                    onClick={() => toggleTodayMealCheck(row.k)}
                    className="w-full flex items-start gap-2.5 text-left py-1 group cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-[6px] border-[1.5px] flex items-center justify-center shrink-0 transition ${
                        checked
                          ? 'bg-[#2A444A] border-[#2A444A] text-white'
                          : 'bg-white border-[#8E7B68] group-hover:border-[#2A444A]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0 text-xs sm:text-sm leading-snug">
                      <span className="font-bold text-[#2A444A]">{row.tag}: </span>
                      <span className={checked ? 'line-through text-[#889092]' : 'text-[#1E282A]'}>
                        {row.text}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pl-2 pt-3 mt-3 border-t border-[#E5DDD0] flex items-center justify-between text-xs font-bold text-[#2A444A]">
            <button
              type="button"
              onClick={() => onNavigate('comidas')}
              className="hover:underline cursor-pointer"
            >
              Editar o arrastrar platos →
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onOpenFocusPerson('liz')}
                className="px-2 py-0.5 rounded bg-[#EFE2EA] text-[#5D3340] cursor-pointer"
              >
                🌸 Liz
              </button>
              <button
                type="button"
                onClick={() => onOpenFocusPerson('fabian')}
                className="px-2 py-0.5 rounded bg-[#DCEAE4] text-[#223B34] cursor-pointer"
              >
                💪 Fabián
              </button>
            </div>
          </div>
        </div>

        {/* Card 2B: WEEKLY OVERVIEW (M T W T F S S circles + gradient progress bar) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="bento-title text-lg">Resumen Semanal</h2>

            <div className="grid grid-cols-7 gap-1.5 text-center pt-1">
              {state.weeklyPlan.map((d, idx) => {
                const done = d.completed;
                return (
                  <div key={d.day} className="flex flex-col items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E282A]">
                      {DAY_INITIALS[idx]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          weeklyPlan: prev.weeklyPlan.map((item, i) =>
                            i === idx ? { ...item, completed: !item.completed } : item
                          ),
                        }))
                      }
                      className={`w-8 h-8 rounded-full border-[1.5px] flex items-center justify-center transition cursor-pointer ${
                        done
                          ? 'bg-gradient-to-br from-[#2A444A] to-[#C28B68] border-[#2A444A] text-white shadow-2xs'
                          : 'bg-[#FAF6EF] border-[#9E8872] hover:border-[#2A444A]'
                      }`}
                    >
                      {done && <Check className="w-4 h-4 stroke-[2.5]" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#1E282A]">
              <span>Progreso de esta semana</span>
              <span>{weekProgressPct}%</span>
            </div>
            <div className="w-full h-3 bento-progress-track">
              <div
                className="h-full bento-progress-fill transition-all duration-300"
                style={{ width: `${Math.max(8, weekProgressPct)}%` }}
              />
            </div>
            <p className="text-[11px] text-[#6B7476]">
              Marca cada círculo el día que cumplieron su alimentación limpia.
            </p>
          </div>
        </div>

        {/* Card 2C: QUICK NOTES (Taped Yellow Sticky Note!) */}
        <div className="lg:col-span-3 bento-card p-4 flex flex-col justify-between">
          <h2 className="bento-title text-lg mb-2">Notas Rápidas</h2>
          <div className="relative flex-1 bg-[#F7E7B4] border border-[#DFCA8A] rounded-md p-3.5 shadow-sm rotate-[0.7deg] flex flex-col">
            {/* Masking Tape on top center */}
            <div className="w-14 h-3.5 bg-[#DFC58E]/80 border border-[#CBB078]/50 absolute -top-2 left-1/2 -translate-x-1/2 -rotate-1 rounded-[2px]" />
            <textarea
              value={quickNoteValue}
              onChange={(e) =>
                onUpdateState((prev) => ({ ...prev, quickNotes: e.target.value }))
              }
              rows={4}
              placeholder="Escribe recordatorios para mañana..."
              className="w-full flex-1 bg-transparent resize-none focus:outline-none font-hand text-xl leading-snug text-[#2A261B]"
            />
          </div>
        </div>
      </div>

      {/* ROW 3: 3-COLUMN BENTO (NUTRITION PLANNER | CENTRAL HUB TILES | SHOPPING TRACKER) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 3A: NUTRITION & GOALS PROGRESS (modeled on STUDY PLANNER) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#2A444A]" />
              <h2 className="bento-title text-lg">Metas &amp; Nutrición</h2>
            </div>

            <div className="grid grid-cols-12 text-[11px] font-bold text-[#6B7476] border-b border-[#E5DDD0] pb-1">
              <span className="col-span-4">Enfoque</span>
              <span className="col-span-4">Avance</span>
              <span className="col-span-4 text-right">Foco Hoy</span>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                {
                  name: 'Liz (50–52 kg)',
                  pct: Math.min(95, Math.max(25, Math.round(((60 - liz.currentWeightKg) / 9) * 100))),
                  next: '1.400 kcal · 100g P',
                },
                {
                  name: 'Fabián (Músculo)',
                  pct: 75,
                  next: '2.150 kcal · 165g P',
                },
                {
                  name: 'Stock Despensa',
                  pct: pantryPct,
                  next: `${inStockCount} disponibles`,
                },
                {
                  name: 'Atún Líder',
                  pct: 100,
                  next: '6 latitas en casa',
                },
                {
                  name: 'Alcachofas / Cerezas',
                  pct: 90,
                  next: '3 latas · 250g',
                },
              ].map((r) => (
                <div key={r.name} className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-4 font-bold text-[#1E282A] truncate">{r.name}</span>
                  <div className="col-span-4 flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold w-7">{r.pct}%</span>
                    <div className="flex-1 h-2 bento-progress-track">
                      <div className="h-full bento-progress-fill" style={{ width: `${r.pct}%` }} />
                    </div>
                  </div>
                  <span className="col-span-4 text-right text-[11px] text-[#5A6568] truncate">
                    {r.next}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('comidas')}
            className="text-xs font-bold text-[#2A444A] hover:underline text-left cursor-pointer"
          >
            Abrir Planificador Completo →
          </button>
        </div>

        {/* Card 3B: 6 PASTEL TILES HUB (modeled pixel-by-pixel on NOTES HUB!) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C5835A]" />
              <h2 className="bento-title text-lg">Central de Accesos</h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  title: 'Plan de\nLiz 🌸',
                  bg: 'bg-[#EFE3EA] hover:bg-[#e6d4df]',
                  action: () => onOpenFocusPerson('liz'),
                },
                {
                  title: 'Mi Plan\nFabián 💪',
                  bg: 'bg-[#DCEAE4] hover:bg-[#cde0d8]',
                  action: () => onOpenFocusPerson('fabian'),
                },
                {
                  title: 'Súper &\nCalc 🛒',
                  bg: 'bg-[#F6E6CC] hover:bg-[#eed9b7]',
                  action: () => onNavigate('super'),
                },
                {
                  title: 'Jugos &\nSalsas 🥤',
                  bg: 'bg-[#DCE7EE] hover:bg-[#cbdbe5]',
                  action: () => onNavigate('comidas'),
                },
                {
                  title: 'Despensa\nViva 🥫',
                  bg: 'bg-[#EDE1D1] hover:bg-[#e2d2bd]',
                  action: () => onNavigate('comidas'),
                },
                {
                  title: 'Precios\nLíder 🏷️',
                  bg: 'bg-[#E7EAD8] hover:bg-[#dadec6]',
                  action: () => onNavigate('catalogo'),
                },
              ].map((tile) => (
                <button
                  key={tile.title}
                  type="button"
                  onClick={tile.action}
                  className={`${tile.bg} border border-[#9E8872] rounded-xl p-3 min-h-[78px] flex items-center justify-center text-center font-bold text-xs text-[#1E282A] whitespace-pre-line leading-snug shadow-2xs transition cursor-pointer`}
                >
                  {tile.title}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('catalogo')}
            className="text-xs font-bold text-[#2A444A] hover:underline text-left cursor-pointer"
          >
            Ver los {state.catalog.length} productos del catálogo →
          </button>
        </div>

        {/* Card 3C: SHOPPING LIST TRACKER (modeled on ASSIGNMENT TRACKER with pastel High/Med/Low pills!) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#2A444A]" />
                <h2 className="bento-title text-lg">Próxima Compra Líder</h2>
              </div>
              <span className="text-xs font-bold text-[#5A6568]">
                {checkedShopCount} en carro
              </span>
            </div>

            <div className="grid grid-cols-12 text-[11px] font-bold text-[#6B7476] border-b border-[#E5DDD0] pb-1">
              <span className="col-span-6">Producto</span>
              <span className="col-span-3 text-right">Ref.</span>
              <span className="col-span-3 text-right">Prioridad</span>
            </div>

            <div className="space-y-2 text-xs">
              {pendingShopItems.slice(0, 5).map((item, idx) => {
                const pill =
                  idx < 2
                    ? { label: 'Alta', cls: 'bg-[#F2D4D0] text-[#7D342E]' }
                    : idx < 4
                    ? { label: 'Media', cls: 'bg-[#F5E4C3] text-[#7A561E]' }
                    : { label: 'Hogar', cls: 'bg-[#D4E6DB] text-[#23533A]' };
                return (
                  <div key={item.id} className="grid grid-cols-12 items-center gap-1.5">
                    <span className="col-span-6 font-semibold text-[#1E282A] truncate">
                      {item.name}
                    </span>
                    <span className="col-span-3 text-right text-[#5A6568] font-medium">
                      {formatCLP(item.referencePrice)}
                    </span>
                    <div className="col-span-3 flex justify-end">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pill.cls}`}
                      >
                        {pill.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('super')}
            className="text-xs font-bold text-[#2A444A] hover:underline text-left cursor-pointer"
          >
            Abrir Calculadora en Vivo ({formatCLP(pendingEstimatedCLP)}) →
          </button>
        </div>
      </div>

      {/* ROW 4: 3-COLUMN BENTO (PANTRY STOCK | HABIT TRACKER MATRIX | FINANCE TRACKER) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 4A: DESPENSA EN CASA (Quick "Ya no hay" toggles) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Refrigerator className="w-5 h-5 text-[#2A444A]" />
              <h2 className="bento-title text-lg">Despensa Hoy (Toca si se acaba)</h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pantryItems.slice(0, 14).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      pantry: (prev.pantry || []).map((x) =>
                        x.id === p.id ? { ...x, inStock: !x.inStock } : x
                      ),
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    p.inStock
                      ? 'bg-[#EAEFE9] border-[#9BB5A8] text-[#1E3B30]'
                      : 'bg-[#F5D8D4] border-[#C98A82] text-[#7D342E] line-through'
                  }`}
                >
                  {p.inStock ? '✓ ' : '🚫 '}
                  {p.shortName}
                  {p.inStock && p.qtyLabel ? ` (${p.qtyLabel})` : ''}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('comidas')}
            className="text-xs font-bold text-[#2A444A] hover:underline text-left cursor-pointer"
          >
            Gestionar toda la despensa y reemplazos →
          </button>
        </div>

        {/* Card 4B: HABIT TRACKER MATRIX (Exact 5x7 checkable dots grid from reference image!) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-[#C5835A]" />
              <h2 className="bento-title text-lg">Habit Tracker</h2>
            </div>

            <div className="grid grid-cols-12 items-center text-[11px] font-bold text-[#6B7476] pb-1 border-b border-[#E5DDD0]">
              <span className="col-span-5">Hábito</span>
              <div className="col-span-7 grid grid-cols-7 text-center">
                {DAY_INITIALS.map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {HABIT_ROWS.map((h) => (
                <div key={h.id} className="grid grid-cols-12 items-center gap-1">
                  <span className="col-span-5 text-xs font-semibold text-[#1E282A] truncate">
                    {h.label}
                  </span>
                  <div className="col-span-7 grid grid-cols-7 justify-items-center">
                    {DAY_INITIALS.map((_, dIdx) => {
                      const active = Boolean(state.habitChecks?.[`${h.id}-${dIdx}`]);
                      return (
                        <button
                          key={dIdx}
                          type="button"
                          onClick={() => toggleHabitCell(h.id, dIdx)}
                          className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition cursor-pointer ${
                            active
                              ? 'bg-[#C58E6B] border-[#8F6042] text-white'
                              : 'bg-white border-[#C4B5A2] hover:border-[#2A444A]'
                          }`}
                        >
                          {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <span className="text-[11px] text-[#6B7476] font-medium">
            Constancia diaria = resultados visibles en cintura y energía.
          </span>
        </div>

        {/* Card 4C: FINANCE TRACKER (modeled on bottom-right FINANCE TRACKER!) */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#2A444A]" />
              <h2 className="bento-title text-lg">Control Financiero</h2>
            </div>

            <div className="grid grid-cols-12 text-[11px] font-bold text-[#6B7476] border-b border-[#E5DDD0] pb-1">
              <span className="col-span-5">Concepto</span>
              <span className="col-span-4 text-right">Monto</span>
              <span className="col-span-3 text-right">Tipo</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-12 items-center">
                <span className="col-span-5 font-semibold text-[#1E282A] truncate">
                  Meta Mensual
                </span>
                <span className="col-span-4 text-right font-bold">
                  {formatCLP(state.monthlyBudget)}
                </span>
                <div className="col-span-3 flex justify-end">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4E6DB] text-[#23533A]">
                    Meta
                  </span>
                </div>
              </div>

              {latestBoleta && (
                <div className="grid grid-cols-12 items-center">
                  <span className="col-span-5 font-semibold text-[#1E282A] truncate">
                    Boleta {latestBoleta.date.slice(5)}
                  </span>
                  <span className="col-span-4 text-right font-bold">
                    {formatCLP(latestBoleta.actualTotal)}
                  </span>
                  <div className="col-span-3 flex justify-end">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F2D4D0] text-[#7D342E]">
                      Compra
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-12 items-center">
                <span className="col-span-5 font-semibold text-[#1E282A] truncate">
                  Ahorro Ofertas
                </span>
                <span className="col-span-4 text-right font-bold">{formatCLP(5590)}</span>
                <div className="col-span-3 flex justify-end">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4E6DB] text-[#23533A]">
                    Ahorro
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 items-center">
                <span className="col-span-5 font-semibold text-[#1E282A] truncate">
                  Lista Frescos
                </span>
                <span className="col-span-4 text-right font-bold">
                  {formatCLP(pendingEstimatedCLP)}
                </span>
                <div className="col-span-3 flex justify-end">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5E4C3] text-[#7A561E]">
                    Próxima
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-xs font-bold text-[#2A444A] hover:underline text-left cursor-pointer"
          >
            Ver las {state.purchaseHistory.length} boletas e historial →
          </button>
        </div>
      </div>
    </div>
  );
}
