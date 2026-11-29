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
} from 'lucide-react';
import { AppState, CartItem, MealItem, MealType } from '@/types/app';
import { formatCLP, normalizeText } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onSwitchTab: (tab: 'super' | 'comidas' | 'catalogo' | 'dashboard') => void;
}

const MEAL_TYPES: { type: MealType; label: string; icon: React.ReactNode; subtitle: string }[] = [
  { type: 'Desayuno', label: 'Desayunos', icon: <Coffee className="w-4 h-4" />, subtitle: '6:00 AM · Proteína y energía' },
  { type: 'Merienda', label: 'Meriendas / Colaciones', icon: <Apple className="w-4 h-4" />, subtitle: 'Media mañana o tarde' },
  { type: 'Almuerzo', label: 'Almuerzos', icon: <Sun className="w-4 h-4" />, subtitle: 'Platos caseros balanceados' },
  { type: 'Cena', label: 'Cenas Saludables', icon: <Moon className="w-4 h-4" />, subtitle: 'Livianas antes de las 20:00' },
];

export default function MealPlannerView({ state, onUpdateState, onSwitchTab }: Props) {
  const [showNewMealForm, setShowNewMealForm] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealType>('Almuerzo');
  const [mealTag, setMealTag] = useState('Saludable · Alto en proteína');
  const [mealForWho, setMealForWho] = useState<'Ambos' | 'Fabián' | 'Liz'>('Ambos');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [syncSuccessBanner, setSyncSuccessBanner] = useState<string | null>(null);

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

  // Ingredient suggestions from catalog
  const ingredientMatches = useMemo(() => {
    const q = normalizeText(ingredientSearch);
    if (!q) return state.catalog.filter((c) => c.isFavorite).slice(0, 10);
    return state.catalog
      .filter((c) => normalizeText(c.name).includes(q))
      .slice(0, 10);
  }, [ingredientSearch, state.catalog]);

  // Aggregate ingredients needed for current Weekly Plan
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
          (ci) => normalizeText(ci.name) === normalizeText(item.name)
        );
        if (!exists) {
          addedCount += 1;
          const prod = item.product;
          const suggestedQty = item.uses >= 5 ? 2 : 1;
          const newCartItem: CartItem = {
            id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: prod?.id || null,
            name: item.name,
            category: prod?.category || 'Abarrotes y Despensa',
            unit: prod?.unit || 'unidad',
            plannedQty: suggestedQty,
            inHomeQty: 0,
            referencePrice: prod?.referencePrice || 0,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: prod ? prod.isEstimated : true,
            note: `Para el plan semanal (${item.uses} comidas)`,
          };
          nextCart.unshift(newCartItem);
        }
      }
      return { ...prev, activeCart: nextCart };
    });

    setSyncSuccessBanner(
      addedCount > 0
        ? `¡Se agregaron ${addedCount} ingredientes faltantes a tu Lista del Súper! (Los que ya estaban en tu lista se mantuvieron).`
        : '¡Todos los ingredientes de tu semana saludable ya están incluidos en tu Lista del Súper!'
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
      forWho: mealForWho,
      ingredients: selectedIngredients,
    };
    onUpdateState((prev) => ({
      ...prev,
      meals: [newMeal, ...prev.meals],
    }));
    setMealName('');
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
        ? `Se sumaron ${added} ingredientes de "${meal.name}" a tu lista de compras.`
        : `Los ingredientes de "${meal.name}" ya están en tu lista de compras.`
    );
  };

  const completedDays = state.weeklyPlan.filter((d) => d.completed).length;

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header Card */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#2C463F]/10 text-[#2C463F] text-xs font-semibold mb-1">
              <Utensils className="w-3.5 h-3.5" />
              Alimentación Saludable · {state.householdName}
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1F2D28] font-semibold">
              Planificador de Desayunos, Almuerzos, Meriendas y Cenas
            </h1>
            <p className="text-sm text-[#5F6B64]">
              Elige qué comerán en la semana y envía todos los ingredientes directo a tu lista para el Líder Express.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowNewMealForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2C463F] text-[#2C463F] hover:bg-[#2C463F]/5 text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva idea saludable
            </button>

            <button
              type="button"
              onClick={handleSendWeekIngredientsToCart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-sm font-semibold shadow-xs cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Enviar ingredientes a Mi Lista ({plannedIngredientsSummary.length})
            </button>
          </div>
        </div>

        {syncSuccessBanner && (
          <div className="mt-4 rounded-xl bg-[#EAF4EE] border border-[#9EC5B2] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#1D4636]">
            <span>{syncSuccessBanner}</span>
            <button
              type="button"
              onClick={() => onSwitchTab('super')}
              className="px-3 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
            >
              Ver en Lista del Súper →
            </button>
          </div>
        )}

        {/* New Healthy Meal Form */}
        {showNewMealForm && (
          <form
            onSubmit={handleCreateMeal}
            className="mt-4 rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-lg text-[#1F2D28] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C69749]" />
                Agregar nueva comida saludable al recetario
              </h3>
              <button
                type="button"
                onClick={() => setShowNewMealForm(false)}
                className="text-xs text-[#5F6B64]"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Plato / Preparación</label>
                <input
                  type="text"
                  required
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="Ej. Salmón al horno con espárragos y ensalada"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Momento del día</label>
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
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">¿Para quién?</label>
                <select
                  value={mealForWho}
                  onChange={(e) => setMealForWho(e.target.value as 'Ambos' | 'Fabián' | 'Liz')}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                >
                  <option value="Ambos">Fabián y Liz</option>
                  <option value="Fabián">Fabián</option>
                  <option value="Liz">Liz</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Etiqueta nutricional</label>
                <input
                  type="text"
                  value={mealTag}
                  onChange={(e) => setMealTag(e.target.value)}
                  placeholder="Ej. Alto en proteína · Bajo en carbohidratos"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">
                  Vincular ingredientes del catálogo ({selectedIngredients.length})
                </label>
                <input
                  type="text"
                  value={ingredientSearch}
                  onChange={(e) => setIngredientSearch(e.target.value)}
                  placeholder="Buscar ingrediente (ej. salmón, brócoli, huevo)..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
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
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C463F] text-white text-sm font-semibold cursor-pointer"
              >
                Guardar en mi recetario saludable
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Weekly Calendar Grid */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1F2D28]">
              Plan Semanal Saludable (Lunes a Domingo)
            </h2>
            <p className="text-xs text-[#5F6B64]">
              Reglas de oro de ustedes: Huevos duros, alcachofa y queso como base saciante · Cenas antes de las 20:00.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-[#F2EDE2] text-xs font-bold text-[#2C463F]">
            Días cumplidos: {completedDays} / 7
          </div>
        </div>

        <div className="space-y-3">
          {state.weeklyPlan.map((dayObj, idx) => (
            <div
              key={dayObj.day}
              className={`rounded-2xl border p-4 transition ${
                dayObj.completed
                  ? 'bg-[#EEF5F1] border-[#9EC5B2]'
                  : 'bg-[#FAF7F0] border-[#E6DFD1]'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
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
                  className="text-xs bg-white/80 border border-[#E2DAC9] rounded-lg px-2.5 py-1 text-[#4A5750] w-48 sm:w-64"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {(
                  [
                    { key: 'desayuno', label: '☕ Desayuno (6:00)', list: mealsByType.Desayuno },
                    { key: 'merienda', label: '🍎 Merienda / Colación', list: mealsByType.Merienda },
                    { key: 'almuerzo', label: '☀️ Almuerzo', list: mealsByType.Almuerzo },
                    { key: 'cena', label: '🌙 Cena (< 20:00)', list: mealsByType.Cena },
                  ] as const
                ).map((slot) => (
                  <div key={slot.key} className="bg-white rounded-xl border border-[#E6DFD1] p-2.5 space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C463F]">
                      {slot.label}
                    </label>
                    <select
                      value={
                        slot.list.some((m) => m.name === dayObj[slot.key]) ? dayObj[slot.key] : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          updateDaySlot(idx, slot.key, e.target.value);
                        }
                      }}
                      className="w-full text-xs font-medium text-[#1F2D28] bg-[#F7F3EB] border border-[#E2DAC9] rounded-lg px-2 py-1.5"
                    >
                      <option value="__custom__">-- Elegir del recetario --</option>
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
                      placeholder="O escribe libremente..."
                      className="w-full text-xs text-[#3C4A43] px-2 py-1 rounded border border-transparent focus:border-[#2C463F] focus:bg-[#FAF7F0] focus:outline-none"
                    />
                  </div>
                ))}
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
                {mealsByType[group.type].length} opciones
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
                    className="rounded-xl bg-[#FAF7F0] border border-[#E6DFD1] p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#1F2D28]">{meal.name}</div>
                        <div className="text-[11px] text-[#5F6B64] mt-0.5">
                          {meal.caloriesOrTag} · <strong>{meal.forWho}</strong>
                          {estMealCost > 0 && (
                            <span className="ml-1 text-[#2C463F]">
                              · Canasta base ref: {formatCLP(estMealCost)}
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
                          + Ingredientes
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
