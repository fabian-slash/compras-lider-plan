'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Plus,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { AppState, ApplianceRecipe, MealType } from '@/types/app';
import { normalizeText } from '@/lib/format';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onStartDragRecipe: (title: string, targetSlot: MealType) => void;
  onEndDragRecipe: () => void;
  onAssignToDay: (title: string, targetSlot: MealType, dayIdx: number) => void;
  onNotify: (msg: string) => void;
}

export default function ApplianceStation({
  state,
  onUpdateState,
  onStartDragRecipe,
  onEndDragRecipe,
  onAssignToDay,
  onNotify,
}: Props) {
  const [filterAppliance, setFilterAppliance] = useState<'all' | 'licuadora' | 'picadora'>('all');
  const [expandedId, setExpandedId] = useState<string | null>('app-jugo-betarraga');
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Quick create custom blender/chopper recipe
  const [newTitle, setNewTitle] = useState('');
  const [newAppliance, setNewAppliance] = useState<'licuadora' | 'picadora'>('licuadora');
  const [newSlot, setNewSlot] = useState<MealType>('Desayuno');
  const [newTakesLemon, setNewTakesLemon] = useState(true);
  const [newLemonNote, setNewLemonNote] = useState('');
  const [newTip, setNewTip] = useState('');

  const recipes = state.applianceRecipes ?? [];
  const pantry = state.pantry ?? [];

  const isIngredientOutOfStock = (ingName: string): boolean => {
    const n = normalizeText(ingName);
    return pantry.some(
      (p) =>
        !p.inStock &&
        (n.includes(normalizeText(p.shortName)) || normalizeText(p.name).includes(n))
    );
  };

  const filtered = recipes.filter((r) =>
    filterAppliance === 'all' ? true : r.appliance === filterAppliance
  );

  const handleAddRecipeIngredientsToCart = (recipe: ApplianceRecipe) => {
    let added = 0;
    onUpdateState((prev) => {
      const nextCart = [...prev.activeCart];
      for (const ingName of recipe.ingredients) {
        const exists = nextCart.some(
          (ci) =>
            normalizeText(ci.name).includes(normalizeText(ingName)) ||
            normalizeText(ingName).includes(normalizeText(ci.name))
        );
        if (!exists) {
          added += 1;
          const prod = prev.catalog.find((c) => normalizeText(c.name) === normalizeText(ingName));
          nextCart.unshift({
            id: `app-ing-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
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
            note: `Para ${recipe.appliance === 'licuadora' ? 'Mini Licuadora' : 'Picadora'}: ${recipe.title}`,
          });
        }
      }
      return { ...prev, activeCart: nextCart };
    });

    onNotify(
      added > 0
        ? `🛒 Se agregaron ${added} ingredientes de "${recipe.title}" a tu Lista del Súper.`
        : `✅ Todos los ingredientes de "${recipe.title}" ya están en tu Lista del Súper.`
    );
  };

  const handleCreateRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: ApplianceRecipe = {
      id: `app-custom-${Date.now()}`,
      title: newTitle.trim(),
      appliance: newAppliance,
      category: newAppliance === 'licuadora' ? 'Jugo Funcional' : 'Bowl / Picado',
      targetSlot: newSlot,
      takesLemon: newTakesLemon,
      lemonExplanation:
        newLemonNote.trim() ||
        (newTakesLemon
          ? '🍋 Sí lleva limón sutil para potenciar absorción de nutrientes y frescura.'
          : '🚫 No requiere limón.'),
      miniMachineTip:
        newTip.trim() ||
        (newAppliance === 'licuadora'
          ? 'Pon primero el líquido abajo y corta en cubos chicos.'
          : 'Usa pulsos cortos de 1–2 segundos para no hacer puré.'),
      ingredients: [],
      steps: ['Preparar ingredientes limpios en trozos pequeños y procesar.'],
      lizTip: 'Porción ligera sin azúcar añadida.',
      fabianTip: 'Acompañar con fuente de proteína.',
    };

    onUpdateState((prev) => ({
      ...prev,
      applianceRecipes: [item, ...(prev.applianceRecipes || [])],
    }));
    setNewTitle('');
    setNewLemonNote('');
    setNewTip('');
    setShowCreate(false);
    onNotify(`✨ Receta "${item.title}" guardada en tu estación.`);
  };

  return (
    <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF5F1] text-[#2C463F] text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#C69749]" />
            Tus Máquinas en Casa · Jugos Verdes, Salsas Caseras &amp; Picados Fit
          </div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1F2D28]">
            🥤 Mini Licuadora &amp; 🔪 Máquina Picadora (¿Cuándo lleva limón y cómo hacerlos?)
          </h2>
          <p className="text-xs text-[#5F6B64]">
            Proporciones exactas para vaso pequeño y pulsos de picadora. Puedes <strong>arrastrar cualquiera (⠿) directo a un día de tu semana</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#F2EDE2] p-1 gap-1">
            {[
              { id: 'all', label: `Todas (${recipes.length})` },
              {
                id: 'licuadora',
                label: `🥤 Mini Licuadora (${recipes.filter((r) => r.appliance === 'licuadora').length})`,
              },
              {
                id: 'picadora',
                label: `🔪 Picadora (${recipes.filter((r) => r.appliance === 'picadora').length})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterAppliance(t.id as 'all' | 'licuadora' | 'picadora')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterAppliance === t.id
                    ? 'bg-[#2C463F] text-white'
                    : 'text-[#5F6B64] hover:text-[#1F2D28]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#2C463F] text-[#2C463F] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva idea
          </button>
        </div>
      </div>

      {/* Quick Create Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateRecipe}
          className="rounded-xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4A5750] mb-1">
              Nombre del jugo / salsa / tutti frutti
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej. Jugo apio, manzana verde y espinaca con limón"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CEB8] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4A5750] mb-1">Máquina</label>
            <select
              value={newAppliance}
              onChange={(e) => setNewAppliance(e.target.value as 'licuadora' | 'picadora')}
              className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#D8CEB8] text-xs"
            >
              <option value="licuadora">🥤 Mini Licuadora</option>
              <option value="picadora">🔪 Máquina Picadora</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4A5750] mb-1">Horario ideal</label>
            <select
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value as MealType)}
              className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#D8CEB8] text-xs"
            >
              <option value="Desayuno">Desayuno</option>
              <option value="Merienda">Colación / Merienda</option>
              <option value="Almuerzo">Almuerzo</option>
              <option value="Cena">Cena</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <input
              type="text"
              value={newLemonNote}
              onChange={(e) => setNewLemonNote(e.target.value)}
              placeholder="Nota sobre el limón (opcional)..."
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CEB8] text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2C463F]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newTakesLemon}
                onChange={(e) => setNewTakesLemon(e.target.checked)}
                className="accent-[#2C463F]"
              />
              🍋 Sí lleva limón
            </label>
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-lg bg-[#2C463F] text-white text-xs font-bold cursor-pointer"
          >
            Guardar receta
          </button>
        </form>
      )}

      {/* Recipe Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((rec) => {
          const isOpen = expandedId === rec.id;
          const isAssigning = assigningId === rec.id;
          const missing = rec.ingredients.filter((i) => isIngredientOutOfStock(i));

          return (
            <div
              key={rec.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'copyMove';
                onStartDragRecipe(rec.title, rec.targetSlot);
              }}
              onDragEnd={onEndDragRecipe}
              className="rounded-2xl bg-[#FAF7F0] border border-[#E2DAC9] hover:border-[#2C463F] p-4 flex flex-col justify-between gap-3 transition cursor-grab active:cursor-grabbing"
            >
              <div className="space-y-2">
                {/* Top Badges */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        rec.appliance === 'licuadora'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {rec.appliance === 'licuadora' ? '🥤 Mini Licuadora' : '🔪 Picadora'} ·{' '}
                      {rec.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rec.takesLemon
                          ? 'bg-lime-100 text-lime-900 border border-lime-300'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {rec.takesLemon ? '🍋 SÍ lleva limón' : '🚫 Sin limón'}
                    </span>
                  </div>

                  <span className="text-[10px] text-[#78837C] font-semibold inline-flex items-center gap-0.5">
                    <GripVertical className="w-3 h-3" /> {rec.targetSlot}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-serif font-bold text-base text-[#1F2D28] leading-snug">
                  {rec.title}
                </h3>

                {/* Lemon Verdict Box */}
                <div
                  className={`rounded-xl p-2.5 text-xs leading-relaxed border ${
                    rec.takesLemon
                      ? 'bg-[#F3F9EC] border-[#CBE3B3] text-[#284718]'
                      : 'bg-white border-[#E6DFD1] text-[#4A5750]'
                  }`}
                >
                  {rec.lemonExplanation}
                </div>

                {/* Small Machine Practical Tip */}
                <div className="rounded-xl bg-white border border-[#E6DFD1] p-2.5 text-xs text-[#3C4A43]">
                  <strong className="text-[#2C463F]">
                    ⚡ Truco {rec.appliance === 'licuadora' ? 'vaso pequeño' : 'picadora'}:
                  </strong>{' '}
                  {rec.miniMachineTip}
                </div>

                {/* Ingredients Chips with Live Stock Status */}
                {rec.ingredients.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {rec.ingredients.map((ing) => {
                      const out = isIngredientOutOfStock(ing);
                      return (
                        <span
                          key={ing}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border ${
                            out
                              ? 'bg-rose-50 text-rose-800 border-rose-200 line-through'
                              : 'bg-white text-[#3C4A43] border-[#DFD7C7]'
                          }`}
                        >
                          {out ? (
                            <Ban className="w-2.5 h-2.5 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" />
                          )}
                          {ing}
                        </span>
                      );
                    })}
                  </div>
                )}

                {missing.length > 0 && (
                  <div className="text-[11px] font-bold text-rose-700">
                    Falta en casa: {missing.join(', ')}
                  </div>
                )}

                {/* Expandable Step-by-Step + Liz & Fabián Portions */}
                {isOpen && (
                  <div className="pt-2 border-t border-[#E6DFD1] space-y-2 text-xs">
                    <ol className="list-decimal list-inside space-y-1 text-[#3C4A43]">
                      {rec.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                    <div className="space-y-1 pt-1">
                      <div className="bg-rose-50/80 border border-rose-200/70 rounded-lg px-2.5 py-1.5 text-[#5A353E]">
                        <strong>🌸 Liz (50–52 kg):</strong> {rec.lizTip}
                      </div>
                      <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-lg px-2.5 py-1.5 text-[#1F4438]">
                        <strong>💪 Fabián (Músculo):</strong> {rec.fabianTip}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="pt-2 border-t border-[#E6DFD1] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : rec.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5750] hover:text-[#1F2D28] cursor-pointer"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" /> Menos detalle
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" /> Ver paso a paso y porciones
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAssigningId(isAssigning ? null : rec.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#2C463F] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      📌 Al menú
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddRecipeIngredientsToCart(rec)}
                      title="Enviar ingredientes a Mi Lista de Compra"
                      className="p-1.5 rounded-lg border border-[#2C463F]/30 text-[#2C463F] hover:bg-[#2C463F]/10 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isAssigning && (
                  <div className="rounded-lg bg-[#2C463F] text-white p-2 flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold">
                      Poner en {rec.targetSlot} del día:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {state.weeklyPlan.map((d, dIdx) => (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => {
                            onAssignToDay(rec.title, rec.targetSlot, dIdx);
                            setAssigningId(null);
                          }}
                          className="px-2 py-0.5 rounded bg-[#E5B96E] text-[#1F2D28] text-[10px] font-bold cursor-pointer"
                        >
                          {d.day.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
