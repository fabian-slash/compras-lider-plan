'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
  Droplets,
  CalendarDays,
  Maximize2,
  Scale,
  Coffee,
  Apple,
  Sun,
  Moon,
} from 'lucide-react';
import { AppState, MealItem, MealType } from '@/types/app';
import { normalizeText } from '@/lib/format';

export type PersonKey = 'liz' | 'fabian';
type SlotKey = 'desayuno' | 'merienda' | 'almuerzo' | 'cena';

interface Props {
  person: PersonKey;
  state: AppState;
  onClose: () => void;
  onSwitchPerson: (who: PersonKey) => void;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const SLOT_META: {
  key: SlotKey;
  mealType: MealType;
  label: string;
  timeHint: string;
  icon: React.ReactNode;
}[] = [
  {
    key: 'desayuno',
    mealType: 'Desayuno',
    label: 'Desayuno',
    timeHint: 'Mañana · Energía y saciedad',
    icon: <Coffee className="w-5 h-5" />,
  },
  {
    key: 'merienda',
    mealType: 'Merienda',
    label: 'Colación / Merienda',
    timeHint: 'Media mañana o media tarde',
    icon: <Apple className="w-5 h-5" />,
  },
  {
    key: 'almuerzo',
    mealType: 'Almuerzo',
    label: 'Almuerzo Principal',
    timeHint: 'Mediodía · Proteína limpia',
    icon: <Sun className="w-5 h-5" />,
  },
  {
    key: 'cena',
    mealType: 'Cena',
    label: 'Cena Liviana',
    timeHint: 'Antes de las 20:00 · Cero hinchazón',
    icon: <Moon className="w-5 h-5" />,
  },
];

function getSmartDefaultDayIndex(): number {
  // JS getDay(): 0 = Sunday, 1 = Monday ... 6 = Saturday
  // On Sunday afternoon/evening, people usually inspect tomorrow (Monday = index 0); otherwise current weekday
  const jsDay = new Date().getDay();
  if (jsDay === 0) return 0; // Lunes (mañana) cuando es domingo en la tarde
  return jsDay - 1;
}

export default function PersonalFocusModal({
  person,
  state,
  onClose,
  onSwitchPerson,
  onUpdateState,
}: Props) {
  const [dayIdx, setDayIdx] = useState<number>(getSmartDefaultDayIndex);
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const touchStartX = useRef<number | null>(null);

  // Lock background scroll on iOS, Android & Web while full-screen view is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (viewMode === 'day' && e.key === 'ArrowRight') {
        setDayIdx((d) => (d + 1) % state.weeklyPlan.length);
      }
      if (viewMode === 'day' && e.key === 'ArrowLeft') {
        setDayIdx((d) => (d - 1 + state.weeklyPlan.length) % state.weeklyPlan.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, state.weeklyPlan.length, viewMode]);

  const isLiz = person === 'liz';
  const profile = isLiz
    ? state.nutritionProfiles?.liz ?? {
        name: 'Liz',
        currentWeightKg: 56,
        targetWeightKg: 51,
        goal: 'Bajar a 50–52 kg + reducir abdomen',
        dailyCalories: 1400,
        dailyProteinG: 100,
        portionGuide:
          '120–140g proteína magra + medio plato verde + cero harinas en la noche.',
      }
    : state.nutritionProfiles?.fabian ?? {
        name: 'Fabián',
        currentWeightKg: 78,
        targetWeightKg: 75,
        goal: 'Ganar masa muscular + bajar panza',
        dailyCalories: 2150,
        dailyProteinG: 165,
        portionGuide:
          '200–230g proteína magra + carbohidrato limpio al almuerzo + cena proteica.',
      };

  const findMeal = (name: string): MealItem | undefined =>
    state.meals.find((m) => normalizeText(m.name) === normalizeText(name));

  const getPortionText = (meal: MealItem | undefined): string => {
    if (!meal) {
      return isLiz
        ? 'Porción ligera alta en proteína + abundante ensalada verde (sin harinas de noche).'
        : 'Doble porción proteica + carbohidrato limpio medido de día.';
    }
    if (isLiz) {
      return (
        meal.lizPortion ||
        '130g proteína magra + abundante ensalada verde + grasas sanas medidas.'
      );
    }
    return (
      meal.fabianPortion ||
      '220g proteína magra + porción de carbohidrato limpio + ensalada.'
    );
  };

  const currentDay = state.weeklyPlan[dayIdx] || state.weeklyPlan[0];
  const waterKey = `${person}-${currentDay.day}`;
  const waterCount = state.waterGlasses?.[waterKey] ?? 0;

  const toggleMealDone = (dayName: string, slotKey: SlotKey) => {
    const checkKey = `${person}-${dayName}-${slotKey}`;
    onUpdateState((prev) => ({
      ...prev,
      personalChecks: {
        ...(prev.personalChecks || {}),
        [checkKey]: !prev.personalChecks?.[checkKey],
      },
    }));
  };

  const setWaterGlasses = (count: number) => {
    onUpdateState((prev) => ({
      ...prev,
      waterGlasses: {
        ...(prev.waterGlasses || {}),
        [waterKey]: count,
      },
    }));
  };

  // Rotate meal in place using available pantry items
  const rotateSlotQuick = (targetDayIdx: number, slotKey: SlotKey, mealType: MealType) => {
    const outSet = new Set(
      (state.pantry || [])
        .filter((p) => !p.inStock)
        .flatMap((p) => [normalizeText(p.name), normalizeText(p.shortName)])
    );
    const pool = state.meals.filter((m) => {
      if (m.type !== mealType) return false;
      const missing = m.ingredients.some((ing) => {
        const ni = normalizeText(ing);
        for (const out of outSet) {
          if (out && (ni.includes(out) || out.includes(ni))) return true;
        }
        return false;
      });
      return !missing;
    });

    const list = pool.length > 0 ? pool : state.meals.filter((m) => m.type === mealType);
    if (!list.length) return;

    onUpdateState((prev) => {
      const currName = prev.weeklyPlan[targetDayIdx][slotKey];
      const idx = list.findIndex((m) => normalizeText(m.name) === normalizeText(currName));
      const next = list[(idx + 1) % list.length];
      return {
        ...prev,
        weeklyPlan: prev.weeklyPlan.map((d, i) =>
          i === targetDayIdx ? { ...d, [slotKey]: next.name } : d
        ),
      };
    });
  };

  // Swipe left/right on Android & iOS touchscreens
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || viewMode !== 'day') return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 60) {
      if (delta < 0) {
        setDayIdx((d) => (d + 1) % state.weeklyPlan.length);
      } else {
        setDayIdx((d) => (d - 1 + state.weeklyPlan.length) % state.weeklyPlan.length);
      }
    }
    touchStartX.current = null;
  };

  const completedMealsToday = SLOT_META.filter(
    (s) => state.personalChecks?.[`${person}-${currentDay.day}-${s.key}`]
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F3EB] text-[#1F2D28] flex flex-col overflow-hidden overscroll-contain"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar (Safe-area aware for iPhone Dynamic Island / Notch & Android status bar) */}
      <header
        className={`shrink-0 px-4 sm:px-6 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5 shadow-sm text-white transition-colors ${
          isLiz ? 'bg-[#5D3340]' : 'bg-[#223B34]'
        }`}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Switcher between Liz & Fabián */}
          <div className="inline-flex rounded-2xl bg-black/25 p-1 gap-1">
            <button
              type="button"
              onClick={() => onSwitchPerson('liz')}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                isLiz ? 'bg-white text-[#5D3340] shadow-xs' : 'text-white/80 hover:text-white'
              }`}
            >
              🌸 Plan de Liz
            </button>
            <button
              type="button"
              onClick={() => onSwitchPerson('fabian')}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                !isLiz ? 'bg-white text-[#223B34] shadow-xs' : 'text-white/80 hover:text-white'
              }`}
            >
              💪 Mi Plan (Fabián)
            </button>
          </div>

          {/* Day vs Full Week + Close */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'day' ? 'week' : 'day')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {viewMode === 'day' ? (
                <>
                  <CalendarDays className="w-4 h-4" />
                  Ver 7 días
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  Ver por día
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista en grande"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#1F2D28] text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
              Cerrar
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Main Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Personal Goal & Weight Summary Banner */}
          <div
            className={`rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              isLiz
                ? 'bg-[#FFF9FA] border-[#E8CED5]'
                : 'bg-[#F4FAF7] border-[#C5DED1]'
            }`}
          >
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#786268]">
                {isLiz
                  ? '🌸 Enfoque Personal de Liz · Déficit Saludable y Abdomen Plano'
                  : '💪 Enfoque Personal de Fabián · Ganar Músculo y Bajar Panza'}
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2D28]">
                {profile.goal}
              </h1>
              <p className="text-sm sm:text-base text-[#4A5750]">
                Meta diaria: <strong>~{profile.dailyCalories} kcal</strong> ·{' '}
                <strong>{profile.dailyProteinG} g de proteína</strong>
              </p>
            </div>

            {/* Big Weight Pill + Meals Done Counter */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="rounded-2xl bg-white border border-[#E2DAC9] px-4 py-3 flex items-center gap-2.5">
                <Scale className={`w-5 h-5 ${isLiz ? 'text-[#7B3B4C]' : 'text-[#2C463F]'}`} />
                <div>
                  <div className="text-[11px] font-bold uppercase text-[#6E7871]">Peso → Meta</div>
                  <div className="text-lg font-extrabold text-[#1F2D28]">
                    {profile.currentWeightKg} kg →{' '}
                    <span className={isLiz ? 'text-[#7B3B4C]' : 'text-[#2C463F]'}>
                      {profile.targetWeightKg} kg
                    </span>
                  </div>
                </div>
              </div>

              {viewMode === 'day' && (
                <div className="rounded-2xl bg-white border border-[#E2DAC9] px-4 py-3">
                  <div className="text-[11px] font-bold uppercase text-[#6E7871]">
                    Comidas hoy
                  </div>
                  <div className="text-lg font-extrabold text-[#2C463F]">
                    {completedMealsToday} / 4 listas
                  </div>
                </div>
              )}
            </div>
          </div>

          {viewMode === 'day' ? (
            <>
              {/* Day Selector Bar (Large Touch Pills + Prev/Next Arrows + Swipeable on iOS/Android) */}
              <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-3 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDayIdx((d) => (d - 1 + state.weeklyPlan.length) % state.weeklyPlan.length)
                    }
                    className="p-2.5 rounded-xl bg-[#F2EDE2] hover:bg-[#E5DEC9] text-[#1F2D28] cursor-pointer"
                    aria-label="Día anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <div className="text-center">
                    <div className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2D28]">
                      {currentDay.day}
                      {dayIdx === 0 && (
                        <span className="ml-2 text-xs font-sans font-bold px-2.5 py-1 rounded-full bg-[#E5B96E]/30 text-[#6B4A14] align-middle">
                          Mañana
                        </span>
                      )}
                    </div>
                    {currentDay.notes && (
                      <p className="text-xs sm:text-sm text-[#5F6B64] mt-0.5">{currentDay.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDayIdx((d) => (d + 1) % state.weeklyPlan.length)}
                    className="p-2.5 rounded-xl bg-[#F2EDE2] hover:bg-[#E5DEC9] text-[#1F2D28] cursor-pointer"
                    aria-label="Día siguiente"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* 7 Day Quick Buttons */}
                <div className="grid grid-cols-7 gap-1.5">
                  {state.weeklyPlan.map((d, idx) => {
                    const active = idx === dayIdx;
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => setDayIdx(idx)}
                        className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                          active
                            ? isLiz
                              ? 'bg-[#5D3340] text-white shadow-xs'
                              : 'bg-[#223B34] text-white shadow-xs'
                            : 'bg-[#F4EFE4] text-[#4A5750] hover:bg-[#E8E0CF]'
                        }`}
                      >
                        {d.day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 GIANT PERSONAL MEAL CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SLOT_META.map((slot) => {
                  const dishName = currentDay[slot.key];
                  const mealObj = findMeal(dishName);
                  const portionText = getPortionText(mealObj);
                  const isDone = Boolean(
                    state.personalChecks?.[`${person}-${currentDay.day}-${slot.key}`]
                  );

                  return (
                    <div
                      key={slot.key}
                      className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col justify-between gap-4 transition ${
                        isDone
                          ? 'bg-[#EAF4EE] border-[#7AB397]'
                          : 'bg-[#FFFCF7] border-[#E4DDD0]'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Card Top Row */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                                isLiz
                                  ? 'bg-[#5D3340]/10 text-[#5D3340]'
                                  : 'bg-[#223B34]/10 text-[#223B34]'
                              }`}
                            >
                              {slot.icon}
                            </div>
                            <div>
                              <div className="text-sm font-extrabold uppercase tracking-wider text-[#2C463F]">
                                {slot.label}
                              </div>
                              <div className="text-xs text-[#6E7871]">{slot.timeHint}</div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => rotateSlotQuick(dayIdx, slot.key, slot.mealType)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2EDE2] hover:bg-[#E5DEC9] text-xs font-bold text-[#3C4A43] cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Otra opción
                          </button>
                        </div>

                        {/* Dish Name in Large Editorial Serif */}
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1F2D28] leading-snug">
                          {dishName || 'Sin plato asignado'}
                        </h2>

                        {/* LARGE PERSONAL PORTION BOX */}
                        <div
                          className={`rounded-2xl p-4 border ${
                            isLiz
                              ? 'bg-[#FDF4F6] border-[#EBCAD3] text-[#4B232F]'
                              : 'bg-[#EDF6F1] border-[#C1DFCF] text-[#17382C]'
                          }`}
                        >
                          <div className="text-xs font-extrabold uppercase tracking-wider mb-1 opacity-80">
                            {isLiz ? '🌸 Tu porción exacta (Liz):' : '💪 Tu porción exacta (Fabián):'}
                          </div>
                          <p className="text-base sm:text-lg font-semibold leading-relaxed">
                            {portionText}
                          </p>
                        </div>

                        {mealObj?.proteinLevel && (
                          <div className="text-xs font-semibold text-[#5F6B64]">
                            Proteína aportada: <strong>{mealObj.proteinLevel}</strong>
                          </div>
                        )}
                      </div>

                      {/* Giant Thumb-Friendly Check Button for iOS / Android / Web */}
                      <button
                        type="button"
                        onClick={() => toggleMealDone(currentDay.day, slot.key)}
                        className={`w-full min-h-[50px] rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition cursor-pointer ${
                          isDone
                            ? 'bg-[#2C463F] text-white'
                            : isLiz
                            ? 'bg-[#5D3340] hover:bg-[#4a2732] text-white'
                            : 'bg-[#223B34] hover:bg-[#192c27] text-white'
                        }`}
                      >
                        <Check className="w-5 h-5 stroke-[2.5]" />
                        {isDone ? '¡Comida cumplida! ✓' : 'Marcar como comida lista'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Daily Hydration Bar (8 Glasses) */}
              <div className="rounded-3xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-serif text-lg font-bold text-[#1F2D28] flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-sky-600" />
                    Hidratación de {profile.name} hoy ({waterCount} / 8 vasos · 2 Litros)
                  </div>
                  <p className="text-xs sm:text-sm text-[#5F6B64]">
                    Clave para desinflamar el abdomen y oxidar grasa durante el día.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                    const filled = n <= waterCount;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setWaterGlasses(filled && waterCount === n ? n - 1 : n)}
                        className={`w-10 h-10 rounded-xl font-bold text-sm border transition cursor-pointer ${
                          filled
                            ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                            : 'bg-[#F4EFE4] text-[#5F6B64] border-[#DFD7C7]'
                        }`}
                      >
                        💧
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* FULL 7-DAY LARGE VIEW FOR THIS PERSON */
            <div className="space-y-4">
              {state.weeklyPlan.map((d, idx) => (
                <div
                  key={d.day}
                  className="rounded-3xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-2.5">
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#1F2D28]">
                      {d.day}
                      {idx === 0 && (
                        <span className="ml-2 text-xs font-sans font-bold px-2.5 py-0.5 rounded-full bg-[#E5B96E]/30 text-[#6B4A14]">
                          Mañana
                        </span>
                      )}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setDayIdx(idx);
                        setViewMode('day');
                      }}
                      className="text-xs sm:text-sm font-bold text-[#2C463F] hover:underline cursor-pointer"
                    >
                      Abrir día en grande →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SLOT_META.map((slot) => {
                      const m = findMeal(d[slot.key]);
                      return (
                        <div
                          key={slot.key}
                          className="rounded-2xl bg-[#FAF7F0] border border-[#E6DFD1] p-3.5 space-y-1.5"
                        >
                          <div className="text-xs font-extrabold uppercase tracking-wider text-[#2C463F]">
                            {slot.label}
                          </div>
                          <div className="font-bold text-base text-[#1F2D28]">{d[slot.key]}</div>
                          <div
                            className={`text-sm font-medium rounded-xl px-3 py-2 ${
                              isLiz
                                ? 'bg-rose-50/90 text-[#4B232F]'
                                : 'bg-emerald-50/90 text-[#17382C]'
                            }`}
                          >
                            {getPortionText(m)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
