'use client';

import React, { useMemo, useState } from 'react';
import {
  Utensils,
  Plus,
  ShoppingCart,
  Check,
  Sparkles,
  Coffee,
  Sun,
  Moon,
  Apple,
  Trash2,
  Flame,
  Dumbbell,
  RefreshCw,
  Scale,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { AppState, CartItem, DayPlan, MealItem, MealType } from '@/types/app';
import { formatCLP, normalizeText } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onSwitchTab: (tab: 'super' | 'comidas' | 'catalogo' | 'dashboard') => void;
}

const MEAL_TYPES: { type: MealType; label: string; icon: React.ReactNode; subtitle: string }[] = [
  { type: 'Desayuno', label: 'Desayunos Saciantes', icon: <Coffee className="w-4 h-4" />, subtitle: 'Proteína + grasas sanas · Sin picos de azúcar' },
  { type: 'Merienda', label: 'Meriendas / Colaciones', icon: <Apple className="w-4 h-4" />, subtitle: 'Control de ansiedad y síntesis muscular' },
  { type: 'Almuerzo', label: 'Almuerzos Recomposición', icon: <Sun className="w-4 h-4" />, subtitle: 'Misma base · Carbohidrato ajustado por meta' },
  { type: 'Cena', label: 'Cenas Abdomen Plano', icon: <Moon className="w-4 h-4" />, subtitle: 'Antes de las 20:00 · Cero harinas nocturnas' },
];

const DEFAULT_PROFILES = {
  liz: {
    name: 'Liz',
    currentWeightKg: 56,
    targetWeightKg: 51,
    goal: 'Bajar a 50–52 kg + reducir abdomen / desinflamar',
    dailyCalories: 1400,
    dailyProteinG: 100,
    portionGuide:
      '120–140g proteína magra + medio plato abundante de verdes/ensalada + 1/4 palta + cero harinas ni azúcares en la cena.',
  },
  fabian: {
    name: 'Fabián',
    currentWeightKg: 78,
    targetWeightKg: 75,
    goal: 'Ganar masa muscular + bajar panza (recomposición)',
    dailyCalories: 2150,
    dailyProteinG: 165,
    portionGuide:
      '200–220g proteína magra + 1 taza de arroz/carbohidrato limpio al almuerzo + cena proteica con verduras (sin pan ni bebidas azucaradas).',
  },
};

export default function MealPlannerView({ state, onUpdateState, onSwitchTab }: Props) {
  const [showNewMealForm, setShowNewMealForm] = useState(false);
  const [showPantryGuide, setShowPantryGuide] = useState(true);
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealType>('Almuerzo');
  const [mealTag, setMealTag] = useState('Alto en proteína · Abdomen plano');
  const [lizPortionInput, setLizPortionInput] = useState('');
  const [fabianPortionInput, setFabianPortionInput] = useState('');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [syncSuccessBanner, setSyncSuccessBanner] = useState<string | null>(null);

  const profiles = state.nutritionProfiles ?? DEFAULT_PROFILES;

  const mealsByType = useMemo(() => {
    const grouped: Record<MealType, MealItem[]> = {
      Desayuno: [],
      Merienda: [],
      Almuerzo: [],
      Cena: [],
    };
    for (const m of state.meals) {
      grouped[m.type]?.push(m);
    }
    return grouped;
  }, [state.meals]);

  const findMealDetails = (name: string): MealItem | undefined => {
    return state.meals.find((m) => normalizeText(m.name) === normalizeText(name));
  };

  // Smart Automatic Weekly Plan Generator!
  const handleGenerateSmartPlan = (mode: 'pantry' | 'belly' | 'muscle') => {
    const des = mealsByType.Desayuno;
    const mer = mealsByType.Merienda;
    const alm = mealsByType.Almuerzo;
    const cen = mealsByType.Cena;
    if (!des.length || !alm.length || !cen.length) return;

    const pick = (arr: MealItem[], idx: number) => arr[idx % arr.length]?.name || '';

    // Filter/prioritize according to chosen mode
    const desPool =
      mode === 'belly'
        ? [...des].filter((m) => !normalizeText(m.name).includes('tostada')).concat(des)
        : mode === 'muscle'
        ? [...des].reverse()
        : des;

    const almPool =
      mode === 'belly'
        ? [...alm].sort((a, b) =>
            Number(normalizeText(b.name).includes('salmon') || normalizeText(b.name).includes('pechuga')) -
            Number(normalizeText(a.name).includes('salmon') || normalizeText(a.name).includes('pechuga'))
          )
        : mode === 'muscle'
        ? [...alm].sort((a, b) =>
            Number(normalizeText(b.name).includes('tartaro') || normalizeText(b.name).includes('lomo')) -
            Number(normalizeText(a.name).includes('tartaro') || normalizeText(a.name).includes('lomo'))
          )
        : alm;

    const cenPool = mode === 'muscle' ? [...cen].reverse() : cen;
    const merPool = mer.length ? mer : [{ name: 'Yogurt griego + arándanos' } as MealItem];

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const modeNotes: Record<'pantry' | 'belly' | 'muscle', string[]> = {
      pantry: [
        'Usando compra 29 Nov · Cena < 20:00',
        'Hidratación: 2L agua mineral',
        'Día Omega-3 antiinflamatorio',
        'Retirar grasa visible al corte rojo',
        'Cero harinas nocturnas',
        'Sábado 80/20: 1 gusto medido al almuerzo',
        'Cocer huevos duros para la semana',
      ],
      belly: [
        'Déficit limpio · Cero pan en la tarde/noche',
        'Infusión Chai Masala tras la cena',
        'Salmón/Atún: baja inflamación abdominal',
        'Cero ultraprocesados ni bebidas con azúcar',
        'Verduras + proteína magra primero en el plato',
        'Caminata post-almuerzo 20 min',
        'Cena temprana 19:30 para amanecer desinflamados',
      ],
      muscle: [
        'Fabián: carbohidrato limpio post-entreno · Liz: base verde',
        'Meta proteína alta en las 4 comidas',
        'Tártaro/Pechuga: máxima proteína por caloría',
        'Leche Protein post-ejercicio (Fabián)',
        'Dormir 7–8h para recuperar músculo y quemar grasa',
        'Día activo + proteína sostenida',
        'Preparación de proteínas de la semana',
      ],
    };

    const generated: DayPlan[] = days.map((dayName, i) => ({
      day: dayName,
      desayuno: pick(desPool, i),
      merienda: pick(merPool, i),
      almuerzo: pick(almPool, i),
      cena: pick(cenPool, i),
      completed: false,
      notes: modeNotes[mode][i],
    }));

    onUpdateState((prev) => ({
      ...prev,
      weeklyPlan: generated,
    }));

    const labels = {
      pantry: 'Plan Semanal generado con los productos reales de tu Boleta del 29 Nov',
      belly: 'Plan "Abdomen Plano & Meta 50–52 kg" aplicado a los 7 días',
      muscle: 'Plan "Músculo Limpio & Recomposición" aplicado a los 7 días',
    };
    setSyncSuccessBanner(`✨ ${labels[mode]} (con porciones separadas para Liz y Fabián en cada plato).`);
  };

  // Rotate a single meal slot with 1 click
  const rotateSingleSlot = (
    dayIdx: number,
    slotKey: 'desayuno' | 'merienda' | 'almuerzo' | 'cena',
    pool: MealItem[]
  ) => {
    if (!pool.length) return;
    onUpdateState((prev) => {
      const currentName = prev.weeklyPlan[dayIdx][slotKey];
      const currIdx = pool.findIndex((m) => m.name === currentName);
      const nextMeal = pool[(currIdx + 1) % pool.length];
      return {
        ...prev,
        weeklyPlan: prev.weeklyPlan.map((d, idx) =>
          idx === dayIdx ? { ...d, [slotKey]: nextMeal.name } : d
        ),
      };
    });
  };

  const ingredientMatches = useMemo(() => {
    const q = normalizeText(ingredientSearch);
    if (!q) return state.catalog.filter((c) => c.isFavorite).slice(0, 10);
    return state.catalog.filter((c) => normalizeText(c.name).includes(q)).slice(0, 10);
  }, [ingredientSearch, state.catalog]);

  const plannedIngredientsSummary = useMemo(() => {
    const counts = new Map<string, number>();
    const allSlotNames: string[] = [];
    for (const day of state.weeklyPlan) {
      if (day.desayuno) allSlotNames.push(day.desayuno);
      if (day.merienda) allSlotNames.push(day.merienda);
      if (day.almuerzo) allSlotNames.push(day.almuerzo);
      if (day.cena) allSlotNames.push(day.cena);
    }

    for (const slotText of allSlotNames) {
      const matchedMeal = state.meals.find(
        (m) => normalizeText(m.name) === normalizeText(slotText)
      );
      if (matchedMeal) {
        for (const ing of matchedMeal.ingredients) {
          counts.set(ing, (counts.get(ing) || 0) + 1);
        }
      }
    }

    return Array.from(counts.entries()).map(([ingName, uses]) => {
      const catProd = state.catalog.find(
        (p) => normalizeText(p.name) === normalizeText(ingName)
      );
      return {
        name: ingName,
        uses,
        product: catProd || null,
      };
    });
  }, [state.weeklyPlan, state.meals, state.catalog]);

  const handleSendWeekIngredientsToCart = () => {
    let addedCount = 0;
    onUpdateState((prev) => {
      const nextCart = [...prev.activeCart];
      for (const item of plannedIngredientsSummary) {
        const exists = nextCart.some(
          (ci) => normalizeText(ci.name).includes(normalizeText(item.name)) || normalizeText(item.name).includes(normalizeText(ci.name))
        );
        if (!exists) {
          addedCount += 1;
          const prod = item.product;
          const suggestedQty = item.uses >= 5 ? 2 : 1;
          const newCartItem: CartItem = {
            id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: prod?.id || null,
            name: item.name,
            category: prod?.category || 'Verduras',
            unit: prod?.unit || 'unidad',
            plannedQty: suggestedQty,
            inHomeQty: 0,
            referencePrice: prod?.referencePrice || 0,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: prod ? prod.isEstimated : true,
            note: `Para el plan saludable (${item.uses} comidas)`,
          };
          nextCart.unshift(newCartItem);
        }
      }
      return { ...prev, activeCart: nextCart };
    });

    setSyncSuccessBanner(
      addedCount > 0
        ? `¡Se agregaron ${addedCount} ingredientes faltantes a tu Lista del Súper!`
        : '¡Todos los ingredientes del plan ya están en tu Lista o en tu despensa del 29 Nov!'
    );
  };

  const handleCreateMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    const newMeal: MealItem = {
      id: `meal-${Date.now()}`,
      name: mealName.trim(),
      type: mealType,
      caloriesOrTag: mealTag.trim() || 'Saludable',
      forWho: 'Ambos',
      lizPortion: lizPortionInput.trim() || 'Porción ligera alta en proteína y vegetales',
      fabianPortion: fabianPortionInput.trim() || 'Doble porción proteica + carbohidrato limpio medido',
      bellyFriendly: true,
      ingredients: selectedIngredients,
    };
    onUpdateState((prev) => ({
      ...prev,
      meals: [newMeal, ...prev.meals],
    }));
    setMealName('');
    setLizPortionInput('');
    setFabianPortionInput('');
    setSelectedIngredients([]);
    setShowNewMealForm(false);
  };

  const updateDaySlot = (
    dayIndex: number,
    field: 'desayuno' | 'merienda' | 'almuerzo' | 'cena' | 'notes' | 'completed',
    value: string | boolean
  ) => {
    onUpdateState((prev) => ({
      ...prev,
      weeklyPlan: prev.weeklyPlan.map((d, idx) =>
        idx === dayIndex ? { ...d, [field]: value } : d
      ),
    }));
  };

  const updateWeightGoal = (
    who: 'liz' | 'fabian',
    field: 'currentWeightKg' | 'targetWeightKg',
    val: number
  ) => {
    onUpdateState((prev) => {
      const currProfiles = prev.nutritionProfiles ?? DEFAULT_PROFILES;
      return {
        ...prev,
        nutritionProfiles: {
          ...currProfiles,
          [who]: {
            ...currProfiles[who],
            [field]: val,
          },
        },
      };
    });
  };

  const addSingleMealIngredientsToCart = (meal: MealItem) => {
    let added = 0;
    onUpdateState((prev) => {
      const nextCart = [...prev.activeCart];
      for (const ingName of meal.ingredients) {
        const exists = nextCart.some((c) => normalizeText(c.name) === normalizeText(ingName));
        if (!exists) {
          added += 1;
          const prod = prev.catalog.find((p) => normalizeText(p.name) === normalizeText(ingName));
          nextCart.unshift({
            id: `meal-ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: prod?.id || null,
            name: ingName,
            category: prod?.category || 'Verduras',
            unit: prod?.unit || 'unidad',
            plannedQty: 1,
            inHomeQty: 0,
            referencePrice: prod?.referencePrice || 0,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: prod ? prod.isEstimated : true,
            note: `Para: ${meal.name}`,
          });
        }
      }
      return { ...prev, activeCart: nextCart };
    });
    setSyncSuccessBanner(
      added > 0
        ? `Se sumaron ${added} ingredientes de "${meal.name}" a tu lista.`
        : `Los ingredientes de "${meal.name}" ya están en tu lista.`
    );
  };

  const completedDays = state.weeklyPlan.filter((d) => d.completed).length;
  const lizKgToLose = Math.max(0, Number((profiles.liz.currentWeightKg - profiles.liz.targetWeightKg).toFixed(1)));

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Dual Body-Composition & Smart Plan Generator Hero */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#2C463F]/10 text-[#2C463F] text-xs font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#C69749]" />
              Nutrición Inteligente · Misma comida, porciones a medida
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1F2D28] font-semibold">
              Plan Saludable: Bajar Panza, Meta 50–52 kg y Ganar Músculo
            </h1>
            <p className="text-sm text-[#5F6B64]">
              Cocinan un solo plato limpio para los dos, ajustando las cantidades exactas para el objetivo de Liz y de Fabián.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewMealForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#2C463F] text-[#2C463F] hover:bg-[#2C463F]/5 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar plato
            </button>
            <button
              type="button"
              onClick={handleSendWeekIngredientsToCart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-xs sm:text-sm font-semibold shadow-xs cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Pasar faltantes a Mi Lista
            </button>
          </div>
        </div>

        {/* Dual Personal Goal Cards: Liz & Fabián */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Liz Card */}
          <div className="rounded-2xl bg-[#FAF5F0] border border-[#E6D6C8] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-sm">
                  🌸
                </span>
                <div>
                  <h3 className="font-serif font-bold text-base text-[#1F2D28]">
                    Plan de Liz · Déficit Limpio y Abdomen Plano
                  </h3>
                  <p className="text-xs text-[#6E7871]">
                    ~{profiles.liz.dailyCalories} kcal/día · <strong>{profiles.liz.dailyProteinG}g proteína</strong> · Cero hinchazón
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-900/10 text-rose-900 text-xs font-bold">
                Meta: -{lizKgToLose} kg
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-white/80 rounded-xl p-2.5 border border-[#EADFD4] text-xs">
              <div className="flex items-center justify-between px-1">
                <span className="text-[#5F6B64] flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5" /> Peso hoy:
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    value={profiles.liz.currentWeightKg}
                    onChange={(e) =>
                      updateWeightGoal('liz', 'currentWeightKg', parseFloat(e.target.value) || 56)
                    }
                    className="w-14 text-right font-bold text-[#1F2D28] bg-[#F7F3EB] rounded px-1.5 py-0.5"
                  />
                  <span className="font-semibold">kg</span>
                </div>
              </div>
              <div className="flex items-center justify-between px-1 border-l border-[#EADFD4]">
                <span className="text-[#5F6B64]">Meta ideal:</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.5"
                    value={profiles.liz.targetWeightKg}
                    onChange={(e) =>
                      updateWeightGoal('liz', 'targetWeightKg', parseFloat(e.target.value) || 51)
                    }
                    className="w-14 text-right font-bold text-[#2C463F] bg-[#EEF5F1] rounded px-1.5 py-0.5"
                  />
                  <span className="font-semibold">kg</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#4A5750] leading-relaxed">
              <strong>Clave en su plato:</strong> {profiles.liz.portionGuide}
            </p>
          </div>

          {/* Fabián Card */}
          <div className="rounded-2xl bg-[#F1F6F3] border border-[#C6DDD0] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#2C463F] text-white flex items-center justify-center font-bold text-sm">
                  💪
                </span>
                <div>
                  <h3 className="font-serif font-bold text-base text-[#1F2D28]">
                    Plan de Fabián · Más Músculo y Menos Panza
                  </h3>
                  <p className="text-xs text-[#5F6B64]">
                    ~{profiles.fabian.dailyCalories} kcal/día · <strong>{profiles.fabian.dailyProteinG}g proteína</strong> · Recomposición
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#2C463F]/15 text-[#2C463F] text-xs font-bold">
                Alta Proteína
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-white/80 rounded-xl p-2.5 border border-[#D4E4DB] text-xs">
              <div className="flex items-center justify-between px-1">
                <span className="text-[#5F6B64] flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5" /> Peso hoy:
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    value={profiles.fabian.currentWeightKg}
                    onChange={(e) =>
                      updateWeightGoal('fabian', 'currentWeightKg', parseFloat(e.target.value) || 78)
                    }
                    className="w-14 text-right font-bold text-[#1F2D28] bg-[#F7F3EB] rounded px-1.5 py-0.5"
                  />
                  <span className="font-semibold">kg</span>
                </div>
              </div>
              <div className="flex items-center justify-between px-1 border-l border-[#D4E4DB]">
                <span className="text-[#5F6B64]">Meta cintura/peso:</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.5"
                    value={profiles.fabian.targetWeightKg}
                    onChange={(e) =>
                      updateWeightGoal('fabian', 'targetWeightKg', parseFloat(e.target.value) || 75)
                    }
                    className="w-14 text-right font-bold text-[#2C463F] bg-[#EEF5F1] rounded px-1.5 py-0.5"
                  />
                  <span className="font-semibold">kg</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#3C4A43] leading-relaxed">
              <strong>Clave en su plato:</strong> {profiles.fabian.portionGuide}
            </p>
          </div>
        </div>

        {/* 3 Smart Auto-Generator Buttons */}
        <div className="rounded-2xl bg-[#2C463F] text-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#E5B96E] font-bold">
              Generador Automático de Menú Semanal (7 Días)
            </div>
            <p className="text-xs text-[#D5E6DF] mt-0.5">
              Toca un modo para armar automáticamente desayunos, meriendas, almuerzos y cenas para ambos:
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('pantry')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5B96E] hover:bg-[#d9ab5c] text-[#1F2D28] text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Con Compra Boleta 29 Nov
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('belly')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              Modo Baja Panza Rápido
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('muscle')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <Dumbbell className="w-3.5 h-3.5 text-emerald-300" />
              Modo Máxima Proteína
            </button>
          </div>
        </div>

        {syncSuccessBanner && (
          <div className="rounded-xl bg-[#EAF4EE] border border-[#9EC5B2] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#1D4636]">
            <span>{syncSuccessBanner}</span>
            <button
              type="button"
              onClick={() => onSwitchTab('super')}
              className="px-3 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
            >
              Ir a Lista del Súper →
            </button>
          </div>
        )}

        {/* New Meal Form */}
        {showNewMealForm && (
          <form
            onSubmit={handleCreateMeal}
            className="rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-lg text-[#1F2D28]">
                Agregar nueva comida saludable
              </h3>
              <button
                type="button"
                onClick={() => setShowNewMealForm(false)}
                className="text-xs text-[#5F6B64]"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Nombre del plato</label>
                <input
                  type="text"
                  required
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="Ej. Reineta a la plancha con brócoli y palta"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Horario</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                >
                  <option value="Desayuno">☕ Desayuno</option>
                  <option value="Merienda">🍎 Merienda / Colación</option>
                  <option value="Almuerzo">☀️ Almuerzo</option>
                  <option value="Cena">🌙 Cena (&lt; 20:00)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">
                  🌸 Porción sugerida Liz (50–52 kg)
                </label>
                <input
                  type="text"
                  value={lizPortionInput}
                  onChange={(e) => setLizPortionInput(e.target.value)}
                  placeholder="Ej. 130g filete + ensalada grande sin arroz"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">
                  💪 Porción sugerida Fabián (Músculo + menos panza)
                </label>
                <input
                  type="text"
                  value={fabianPortionInput}
                  onChange={(e) => setFabianPortionInput(e.target.value)}
                  placeholder="Ej. 220g filete + 3/4 taza arroz + palta"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4A5750] mb-1">
                Ingredientes del catálogo ({selectedIngredients.length})
              </label>
              <input
                type="text"
                value={ingredientSearch}
                onChange={(e) => setIngredientSearch(e.target.value)}
                placeholder="Buscar ingrediente (ej. pechuga, tártaro, salmón, palta)..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-xs"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {ingredientMatches.map((prod) => {
                  const clean = prod.name.replace(' (Boleta Líder)', '');
                  const active = selectedIngredients.includes(clean);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() =>
                        setSelectedIngredients((prev) =>
                          active ? prev.filter((x) => x !== clean) : [...prev, clean]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#2C463F] text-white border-[#2C463F]'
                          : 'bg-white text-[#4A5750] border-[#D8CEB8]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {clean}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
              >
                Guardar plato saludable
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Nutritional Traffic Light of Today's Receipt (29 Nov) */}
      {state.pantryHighlights29Nov && (
        <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1F2D28] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2C463F]" />
                Análisis Nutricional de su Boleta del 29 Nov ($234.821)
              </h2>
              <p className="text-xs text-[#5F6B64]">
                Cómo usar exactamente lo que ya tienen hoy en casa para bajar abdomen sin perder músculo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPantryGuide((v) => !v)}
              className="text-xs font-semibold text-[#2C463F] hover:underline cursor-pointer"
            >
              {showPantryGuide ? 'Ocultar guía' : 'Ver guía'}
            </button>
          </div>

          {showPantryGuide && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl bg-[#EEF5F1] border border-[#B7D7C5] p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-[#1D4B38]">
                  🟢 Base Diaria (Quema-grasa + Músculo)
                </div>
                <ul className="text-xs text-[#2B463B] space-y-1">
                  {state.pantryHighlights29Nov.cleanProteins.map((x) => (
                    <li key={x}>• {x}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#F4F7EE] border border-[#CDDFB8] p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-[#2E5423]">
                  🥗 Fibra, Vitaminas y Grasas Buenas (Hoy en casa)
                </div>
                <ul className="text-xs text-[#344E2C] space-y-1">
                  {state.pantryHighlights29Nov.veggiesAndHealthyFats.map((x) => (
                    <li key={x}>• {x}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#FDF6EA] border border-[#EED3A4] p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-[#8E5B15] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Ojo para Bajar Panza (Regla 80/20)
                </div>
                <ul className="text-xs text-[#6B4A1B] space-y-1">
                  {state.pantryHighlights29Nov.limitForBellyLoss.map((x) => (
                    <li key={x}>• {x}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Weekly Calendar Grid with Liz & Fabián Specific Portions */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1F2D28]">
              Tu Semana Día por Día (Toca 🔄 en cualquier comida para rotar otra idea sana)
            </h2>
            <p className="text-xs text-[#5F6B64]">
              Cada bloque te indica la porción exacta de Liz (déficit 50–52 kg) y de Fabián (ganancia muscular sin panza).
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-[#F2EDE2] text-xs font-bold text-[#2C463F]">
            Cumplidos: {completedDays} / 7 días
          </div>
        </div>

        <div className="space-y-3.5">
          {state.weeklyPlan.map((dayObj, idx) => (
            <div
              key={dayObj.day}
              className={`rounded-2xl border p-4 transition ${
                dayObj.completed
                  ? 'bg-[#EEF5F1] border-[#9EC5B2]'
                  : 'bg-[#FAF7F0] border-[#E6DFD1]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateDaySlot(idx, 'completed', !dayObj.completed)}
                    className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 cursor-pointer ${
                      dayObj.completed
                        ? 'bg-[#2C463F] border-[#2C463F] text-white'
                        : 'bg-white border-[#B9B09F]'
                    }`}
                  >
                    {dayObj.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </button>
                  <span className="font-serif text-lg font-bold text-[#1F2D28]">{dayObj.day}</span>
                </div>
                <input
                  type="text"
                  value={dayObj.notes}
                  onChange={(e) => updateDaySlot(idx, 'notes', e.target.value)}
                  placeholder="Nota del día..."
                  className="text-xs bg-white/90 border border-[#E2DAC9] rounded-lg px-2.5 py-1 text-[#4A5750] w-full sm:w-72"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {(
                  [
                    { key: 'desayuno', label: '☕ Desayuno', list: mealsByType.Desayuno },
                    { key: 'merienda', label: '🍎 Colación', list: mealsByType.Merienda },
                    { key: 'almuerzo', label: '☀️ Almuerzo', list: mealsByType.Almuerzo },
                    { key: 'cena', label: '🌙 Cena (< 20:00)', list: mealsByType.Cena },
                  ] as const
                ).map((slot) => {
                  const mealDetail = findMealDetails(dayObj[slot.key]);

                  return (
                    <div
                      key={slot.key}
                      className="bg-white rounded-xl border border-[#E6DFD1] p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-[#2C463F]">
                            {slot.label}
                          </label>
                          <button
                            type="button"
                            title="Cambiar por otra opción saludable"
                            onClick={() => rotateSingleSlot(idx, slot.key, slot.list)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2C463F] hover:bg-[#2C463F]/10 px-1.5 py-0.5 rounded cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Rotar
                          </button>
                        </div>

                        <select
                          value={
                            slot.list.some((m) => m.name === dayObj[slot.key])
                              ? dayObj[slot.key]
                              : '__custom__'
                          }
                          onChange={(e) => {
                            if (e.target.value !== '__custom__') {
                              updateDaySlot(idx, slot.key, e.target.value);
                            }
                          }}
                          className="w-full text-xs font-semibold text-[#1F2D28] bg-[#F7F3EB] border border-[#E2DAC9] rounded-lg px-2 py-1.5"
                        >
                          <option value="__custom__">-- Elegir opción saludable --</option>
                          {slot.list.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={dayObj[slot.key]}
                          onChange={(e) => updateDaySlot(idx, slot.key, e.target.value)}
                          placeholder="O escribe plato personalizado..."
                          className="w-full text-xs text-[#3C4A43] px-1.5 py-0.5 rounded border border-transparent focus:border-[#2C463F] focus:bg-[#FAF7F0] focus:outline-none"
                        />
                      </div>

                      {mealDetail && (mealDetail.lizPortion || mealDetail.fabianPortion) && (
                        <div className="border-t border-[#EFEAE0] pt-2 space-y-1 text-[11px] leading-snug">
                          {mealDetail.lizPortion && (
                            <div className="text-[#6E3B46] bg-rose-50/70 rounded px-2 py-1">
                              <strong>🌸 Liz:</strong> {mealDetail.lizPortion}
                            </div>
                          )}
                          {mealDetail.fabianPortion && (
                            <div className="text-[#1F4438] bg-emerald-50/70 rounded px-2 py-1">
                              <strong>💪 Fabián:</strong> {mealDetail.fabianPortion}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Healthy Meals Library Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {MEAL_TYPES.map((group) => (
          <div
            key={group.type}
            className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#2C463F]/10 text-[#2C463F] flex items-center justify-center">
                  {group.icon}
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[#1F2D28]">{group.label}</h3>
                  <p className="text-xs text-[#6E7871]">{group.subtitle}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#5F6B64]">
                {mealsByType[group.type].length} platos
              </span>
            </div>

            <div className="space-y-2.5">
              {mealsByType[group.type].map((meal) => {
                const estMealCost = meal.ingredients.reduce((sum, ing) => {
                  const p = state.catalog.find((c) => normalizeText(c.name) === normalizeText(ing));
                  return sum + (p?.referencePrice || 0);
                }, 0);

                return (
                  <div
                    key={meal.id}
                    className="rounded-xl bg-[#FAF7F0] border border-[#E6DFD1] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#1F2D28]">{meal.name}</div>
                        <div className="text-[11px] text-[#5F6B64] mt-0.5">
                          {meal.caloriesOrTag}
                          {meal.proteinLevel && (
                            <span className="ml-1 font-semibold text-[#2C463F]">
                              · Prot: {meal.proteinLevel}
                            </span>
                          )}
                          {estMealCost > 0 && (
                            <span className="ml-1 text-[#6E7871]">
                              · Base ref: {formatCLP(estMealCost)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => addSingleMealIngredientsToCart(meal)}
                          className="px-2.5 py-1 rounded-lg bg-[#2C463F] text-white text-[11px] font-semibold hover:bg-[#213630] cursor-pointer"
                        >
                          + Súper
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState((prev) => ({
                              ...prev,
                              meals: prev.meals.filter((x) => x.id !== meal.id),
                            }))
                          }
                          className="p-1 text-[#9AA29C] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(meal.lizPortion || meal.fabianPortion) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                        {meal.lizPortion && (
                          <div className="bg-white border border-[#E6DFD1] rounded-lg px-2.5 py-1.5 text-[#5A353E]">
                            <strong>🌸 Liz:</strong> {meal.lizPortion}
                          </div>
                        )}
                        {meal.fabianPortion && (
                          <div className="bg-white border border-[#E6DFD1] rounded-lg px-2.5 py-1.5 text-[#1F4438]">
                            <strong>💪 Fabián:</strong> {meal.fabianPortion}
                          </div>
                        )}
                      </div>
                    )}

                    {meal.ingredients.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {meal.ingredients.map((ing) => (
                          <span
                            key={ing}
                            className="px-2 py-0.5 rounded-md bg-white border border-[#E2DAC9] text-[11px] text-[#4A5750]"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
