'use client';

import React, { useMemo, useState } from 'react';
import {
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
  GripVertical,
  Ban,
  CheckCircle2,
  ArrowLeftRight,
  Refrigerator,
  X,
} from 'lucide-react';
import {
  AppState,
  CartItem,
  DayPlan,
  MealItem,
  MealType,
  PantryItem,
  ProteinFamily,
} from '@/types/app';
import { formatCLP, normalizeText } from '@/lib/format';
import ApplianceStation from '@/components/ApplianceStation';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onSwitchTab: (tab: 'super' | 'comidas' | 'catalogo' | 'dashboard') => void;
  onOpenFocusPerson?: (who: 'liz' | 'fabian') => void;
}

type SlotKey = 'desayuno' | 'merienda' | 'almuerzo' | 'cena';

const SLOT_TO_MEALTYPE: Record<SlotKey, MealType> = {
  desayuno: 'Desayuno',
  merienda: 'Merienda',
  almuerzo: 'Almuerzo',
  cena: 'Cena',
};

const PROTEIN_BADGES: Record<ProteinFamily, { label: string; emoji: string; pill: string }> = {
  pollo: { label: 'Pollo', emoji: '🍗', pill: 'bg-orange-50 text-orange-800 border-orange-200' },
  pescado: { label: 'Pescado / Salmón', emoji: '🐟', pill: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  carne: { label: 'Carne Magra', emoji: '🥩', pill: 'bg-rose-50 text-rose-800 border-rose-200' },
  atun: { label: 'Atún', emoji: '🥫', pill: 'bg-sky-50 text-sky-800 border-sky-200' },
  huevo: { label: 'Huevos', emoji: '🥚', pill: 'bg-amber-50 text-amber-900 border-amber-200' },
  lacteo: { label: 'Yogurt / Protein', emoji: '🥣', pill: 'bg-violet-50 text-violet-800 border-violet-200' },
  jamon_pavo: { label: 'Jamón / Pavo', emoji: '🥓', pill: 'bg-pink-50 text-pink-800 border-pink-200' },
  vegetal: { label: 'Vegetal', emoji: '🥗', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

const DEFAULT_PROFILES = {
  liz: {
    name: 'Liz',
    currentWeightKg: 56,
    targetWeightKg: 51,
    goal: 'Bajar a 50–52 kg + reducir abdomen / desinflamar',
    dailyCalories: 1400,
    dailyProteinG: 100,
    portionGuide:
      '120–140g proteína magra + medio plato de verdes/ensalada + 1/4 palta + cero harinas ni azúcares en la cena.',
  },
  fabian: {
    name: 'Fabián',
    currentWeightKg: 78,
    targetWeightKg: 75,
    goal: 'Ganar masa muscular + bajar panza (recomposición)',
    dailyCalories: 2150,
    dailyProteinG: 165,
    portionGuide:
      '200–220g proteína magra + 1 taza arroz/carbohidrato limpio al almuerzo + cena proteica con verduras.',
  },
};

function inferProteinFamily(meal: MealItem): ProteinFamily {
  if (meal.proteinFamily) return meal.proteinFamily;
  const u = normalizeText(meal.name + ' ' + meal.ingredients.join(' '));
  if (u.includes('pollo') || u.includes('pechuga')) return 'pollo';
  if (u.includes('salmon') || u.includes('reineta') || u.includes('merluza')) return 'pescado';
  if (u.includes('tartaro') || u.includes('lomo') || u.includes('carne') || u.includes('churrasco') || u.includes('posta'))
    return 'carne';
  if (u.includes('atun')) return 'atun';
  if (u.includes('jamon') || u.includes('pavo')) return 'jamon_pavo';
  if (u.includes('yogurt') || u.includes('protein')) return 'lacteo';
  return 'huevo';
}

type DragPayload =
  | { kind: 'slot'; fromDayIdx: number; fromSlot: SlotKey; mealName: string }
  | { kind: 'library'; mealName: string; mealType: MealType };

export default function MealPlannerView({
  state,
  onUpdateState,
  onSwitchTab,
  onOpenFocusPerson,
}: Props) {
  const [showNewMealForm, setShowNewMealForm] = useState(false);
  const [newPantryInput, setNewPantryInput] = useState('');
  const [syncSuccessBanner, setSyncSuccessBanner] = useState<string | null>(null);
  const [outOfStockPrompt, setOutOfStockPrompt] = useState<{
    ingredientName: string;
    affectedCount: number;
  } | null>(null);

  // Draggable Tray filter states
  const [trayMealType, setTrayMealType] = useState<MealType>('Almuerzo');
  const [trayProteinFilter, setTrayProteinFilter] = useState<string>('all');
  const [onlyInStockTray, setOnlyInStockTray] = useState(true);
  const [assigningMealMobile, setAssigningMealMobile] = useState<MealItem | null>(null);

  // Drag & Drop state
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Context-Aware Swap Modal state for a specific slot
  const [swapModal, setSwapModal] = useState<{
    dayIdx: number;
    slotKey: SlotKey;
  } | null>(null);

  // Mini "Ya no hay" ingredient popover per slot
  const [openNoHaySlot, setOpenNoHaySlot] = useState<string | null>(null);

  // New Meal Form state
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealType>('Almuerzo');
  const [mealProteinFamily, setMealProteinFamily] = useState<ProteinFamily>('pescado');
  const [mealTag, setMealTag] = useState('Alto en proteína · Abdomen plano');
  const [lizPortionInput, setLizPortionInput] = useState('');
  const [fabianPortionInput, setFabianPortionInput] = useState('');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);

  const profiles = state.nutritionProfiles ?? DEFAULT_PROFILES;
  const pantry: PantryItem[] = state.pantry ?? [];

  // Map of out-of-stock normalized ingredient names
  const outOfStockSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of pantry) {
      if (!item.inStock) {
        set.add(normalizeText(item.name));
        set.add(normalizeText(item.shortName));
      }
    }
    return set;
  }, [pantry]);

  const getMissingIngredients = (meal: MealItem): string[] => {
    return meal.ingredients.filter((ing) => {
      const n = normalizeText(ing);
      for (const out of outOfStockSet) {
        if (out && (n.includes(out) || out.includes(n))) return true;
      }
      return false;
    });
  };

  const isMealAvailableInPantry = (meal: MealItem): boolean => {
    return getMissingIngredients(meal).length === 0;
  };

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

  // Context-Aware Smart Suggestion Engine!
  // Given (dayIdx, slotKey), finds what proteins were eaten nearby & picks available meals that DON'T repeat protein!
  const getRankedAlternativesForSlot = (
    dayIdx: number,
    slotKey: SlotKey,
    planSnapshot: DayPlan[] = state.weeklyPlan,
    customOutOfStock?: Set<string>
  ) => {
    const targetType = SLOT_TO_MEALTYPE[slotKey];
    const pool = mealsByType[targetType] || [];
    const currentText = planSnapshot[dayIdx]?.[slotKey] || '';
    const currentMeal = findMealDetails(currentText);
    const currentFamily = currentMeal ? inferProteinFamily(currentMeal) : null;

    // Nearby meals to avoid repeating protein:
    const neighborNames: string[] = [];
    const sameDay = planSnapshot[dayIdx];
    if (sameDay) {
      if (slotKey !== 'almuerzo' && sameDay.almuerzo) neighborNames.push(sameDay.almuerzo);
      if (slotKey !== 'cena' && sameDay.cena) neighborNames.push(sameDay.cena);
      if (slotKey !== 'desayuno' && sameDay.desayuno) neighborNames.push(sameDay.desayuno);
    }
    if (dayIdx > 0 && planSnapshot[dayIdx - 1]?.[slotKey]) {
      neighborNames.push(planSnapshot[dayIdx - 1][slotKey]);
    }
    if (dayIdx < planSnapshot.length - 1 && planSnapshot[dayIdx + 1]?.[slotKey]) {
      neighborNames.push(planSnapshot[dayIdx + 1][slotKey]);
    }

    const neighborFamilies = new Set<ProteinFamily>();
    for (const nn of neighborNames) {
      const m = findMealDetails(nn);
      if (m) neighborFamilies.add(inferProteinFamily(m));
    }

    const checkMissing = (m: MealItem) => {
      const activeOut = customOutOfStock ?? outOfStockSet;
      return m.ingredients.filter((ing) => {
        const n = normalizeText(ing);
        for (const out of activeOut) {
          if (out && (n.includes(out) || out.includes(n))) return true;
        }
        return false;
      });
    };

    return pool
      .filter((m) => normalizeText(m.name) !== normalizeText(currentText))
      .map((m) => {
        const missing = checkMissing(m);
        const fam = inferProteinFamily(m);
        const available = missing.length === 0;
        const changesCurrentProtein = currentFamily ? fam !== currentFamily : true;
        const avoidsNeighbors = !neighborFamilies.has(fam);

        let score = 0;
        if (available) score += 100;
        if (changesCurrentProtein) score += 40;
        if (avoidsNeighbors) score += 20;

        return {
          meal: m,
          family: fam,
          missing,
          available,
          changesCurrentProtein,
          avoidsNeighbors,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  };

  // 1-Click "Ya comí esto / Cambiar sin repetir en contexto de mi despensa"
  const handleSmartContextRotate = (dayIdx: number, slotKey: SlotKey) => {
    const ranked = getRankedAlternativesForSlot(dayIdx, slotKey);
    const availableOnes = ranked.filter((r) => r.available);
    const candidates = availableOnes.length > 0 ? availableOnes : ranked;
    if (!candidates.length) return;

    // Pick top-tier candidates that change protein, rotating smoothly
    const topScore = candidates[0].score;
    const bestTier = candidates.filter((c) => c.score >= topScore - 20);
    const chosen = bestTier[Math.floor(Math.random() * bestTier.length)] || candidates[0];

    onUpdateState((prev) => ({
      ...prev,
      weeklyPlan: prev.weeklyPlan.map((d, i) =>
        i === dayIdx ? { ...d, [slotKey]: chosen.meal.name } : d
      ),
    }));

    const famInfo = PROTEIN_BADGES[chosen.family];
    setSyncSuccessBanner(
      `🔄 Cambiado en contexto a ${famInfo.emoji} "${chosen.meal.name}" (usando lo disponible en tu despensa).`
    );
  };

  // Toggle Pantry Item InStock / "Ya no hay" + Auto-Add to Shopping Cart + Offer Menu Replacement!
  const handleTogglePantryStock = (pantryItem: PantryItem, forceOut?: boolean) => {
    const nextInStock = forceOut !== undefined ? !forceOut : !pantryItem.inStock;

    // Compute new outOfStock set to see how many planned slots are affected
    const nextOutSet = new Set(outOfStockSet);
    if (!nextInStock) {
      nextOutSet.add(normalizeText(pantryItem.name));
      nextOutSet.add(normalizeText(pantryItem.shortName));
    } else {
      nextOutSet.delete(normalizeText(pantryItem.name));
      nextOutSet.delete(normalizeText(pantryItem.shortName));
    }

    let affectedSlots = 0;
    if (!nextInStock) {
      for (const d of state.weeklyPlan) {
        if (d.completed) continue;
        for (const sk of ['desayuno', 'merienda', 'almuerzo', 'cena'] as SlotKey[]) {
          const m = findMealDetails(d[sk]);
          if (m) {
            const usesIt = m.ingredients.some((ing) => {
              const ni = normalizeText(ing);
              return (
                ni.includes(normalizeText(pantryItem.name)) ||
                normalizeText(pantryItem.name).includes(ni) ||
                ni.includes(normalizeText(pantryItem.shortName))
              );
            });
            if (usesIt) affectedSlots += 1;
          }
        }
      }
    }

    onUpdateState((prev) => {
      const updatedPantry = (prev.pantry || []).map((p) =>
        p.id === pantryItem.id ? { ...p, inStock: nextInStock } : p
      );

      // If marked "Ya no hay" (!nextInStock), automatically add to Shopping List if not already there!
      let nextCart = prev.activeCart;
      if (!nextInStock) {
        const alreadyInCart = prev.activeCart.some(
          (ci) =>
            normalizeText(ci.name).includes(normalizeText(pantryItem.shortName)) ||
            normalizeText(ci.name).includes(normalizeText(pantryItem.name))
        );
        if (!alreadyInCart) {
          const catProd = prev.catalog.find(
            (cp) =>
              normalizeText(cp.name) === normalizeText(pantryItem.name) ||
              normalizeText(cp.name).includes(normalizeText(pantryItem.shortName))
          );
          nextCart = [
            {
              id: `restock-auto-${Date.now()}`,
              productId: catProd?.id || null,
              name: pantryItem.name,
              category: catProd?.category || pantryItem.category || 'Abarrotes y Despensa',
              unit: catProd?.unit || 'unidad',
              plannedQty: 1,
              inHomeQty: 0,
              referencePrice: catProd?.referencePrice || 0,
              actualPrice: null,
              checked: false,
              savePriceToCatalog: true,
              isEstimated: catProd ? catProd.isEstimated : false,
              note: 'Agregado automático al marcar "Ya no hay" en despensa',
            },
            ...prev.activeCart,
          ];
        }
      }

      return {
        ...prev,
        pantry: updatedPantry,
        activeCart: nextCart,
      };
    });

    if (!nextInStock && affectedSlots > 0) {
      setOutOfStockPrompt({
        ingredientName: pantryItem.shortName,
        affectedCount: affectedSlots,
      });
    } else if (!nextInStock) {
      setSyncSuccessBanner(
        `🚫 Marcaste "${pantryItem.shortName}" como "Ya no hay" y se sumó automáticamente a tu Lista de Compra.`
      );
    } else {
      setOutOfStockPrompt(null);
      setSyncSuccessBanner(`✅ "${pantryItem.shortName}" vuelve a estar disponible en tu despensa.`);
    }
  };

  // Mark an ingredient as "Ya no hay" DIRECTLY from a specific meal card & immediately replace that slot!
  const handleMarkIngredientOutFromSlot = (
    dayIdx: number,
    slotKey: SlotKey,
    ingredientName: string
  ) => {
    const nextOutSet = new Set(outOfStockSet);
    nextOutSet.add(normalizeText(ingredientName));

    const ranked = getRankedAlternativesForSlot(dayIdx, slotKey, state.weeklyPlan, nextOutSet);
    const replacement = ranked.find((r) => r.available) || ranked[0];

    onUpdateState((prev) => {
      const existingPantry = prev.pantry || [];
      const matchIdx = existingPantry.findIndex(
        (p) =>
          normalizeText(p.name).includes(normalizeText(ingredientName)) ||
          normalizeText(ingredientName).includes(normalizeText(p.shortName))
      );

      let updatedPantry: PantryItem[];
      if (matchIdx >= 0) {
        updatedPantry = existingPantry.map((p, idx) =>
          idx === matchIdx ? { ...p, inStock: false } : p
        );
      } else {
        updatedPantry = [
          {
            id: `pan-${Date.now()}`,
            name: ingredientName,
            shortName: ingredientName,
            category: 'Verduras',
            inStock: false,
          },
          ...existingPantry,
        ];
      }

      // Also add missing ingredient to shopping cart automatically
      let nextCart = prev.activeCart;
      const inCart = prev.activeCart.some((c) =>
        normalizeText(c.name).includes(normalizeText(ingredientName))
      );
      if (!inCart) {
        const catProd = prev.catalog.find((cp) =>
          normalizeText(cp.name).includes(normalizeText(ingredientName))
        );
        nextCart = [
          {
            id: `nohay-${Date.now()}`,
            productId: catProd?.id || null,
            name: ingredientName,
            category: catProd?.category || 'Abarrotes y Despensa',
            unit: catProd?.unit || 'unidad',
            plannedQty: 1,
            inHomeQty: 0,
            referencePrice: catProd?.referencePrice || 0,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: catProd ? catProd.isEstimated : false,
            note: 'Se acabó ("Ya no hay") · Reponer en Líder Express',
          },
          ...prev.activeCart,
        ];
      }

      const nextWeekly = prev.weeklyPlan.map((d, idx) =>
        idx === dayIdx && replacement
          ? { ...d, [slotKey]: replacement.meal.name }
          : d
      );

      return {
        ...prev,
        pantry: updatedPantry,
        activeCart: nextCart,
        weeklyPlan: nextWeekly,
      };
    });

    setOpenNoHaySlot(null);
    if (replacement) {
      setSyncSuccessBanner(
        `🚫 Marcaste "Ya no hay ${ingredientName}" (enviado a tu Lista del Súper) y cambiamos este plato a "${replacement.meal.name}".`
      );
    }
  };

  // Replace ALL meals in pending days that contain any out-of-stock ingredient!
  const handleReplaceAllOutOfStockMeals = () => {
    let replacedCount = 0;
    onUpdateState((prev) => {
      const runningPlan = prev.weeklyPlan.map((d) => ({ ...d }));

      for (let dIdx = 0; dIdx < runningPlan.length; dIdx++) {
        if (runningPlan[dIdx].completed) continue;
        for (const sk of ['desayuno', 'merienda', 'almuerzo', 'cena'] as SlotKey[]) {
          const m = findMealDetails(runningPlan[dIdx][sk]);
          if (m && !isMealAvailableInPantry(m)) {
            const ranked = getRankedAlternativesForSlot(dIdx, sk, runningPlan);
            const best = ranked.find((r) => r.available);
            if (best) {
              runningPlan[dIdx][sk] = best.meal.name;
              replacedCount += 1;
            }
          }
        }
      }

      return { ...prev, weeklyPlan: runningPlan };
    });

    setOutOfStockPrompt(null);
    setSyncSuccessBanner(
      `✨ Se reemplazaron automáticamente ${replacedCount} comidas usando solo lo que SÍ tienes en tu despensa (alternando salmón, carne, atún y huevos).`
    );
  };

  // Add new custom item to Pantry bar
  const handleAddPantryItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPantryInput.trim();
    if (!clean) return;
    onUpdateState((prev) => ({
      ...prev,
      pantry: [
        {
          id: `pan-${Date.now()}`,
          name: clean,
          shortName: clean,
          category: 'Verduras',
          inStock: true,
        },
        ...(prev.pantry || []),
      ],
    }));
    setNewPantryInput('');
  };

  // Drag & Drop handlers!
  const handleDropOnSlot = (targetDayIdx: number, targetSlot: SlotKey) => {
    setDragOverTarget(null);
    if (!dragPayload) return;

    if (dragPayload.kind === 'library') {
      onUpdateState((prev) => ({
        ...prev,
        weeklyPlan: prev.weeklyPlan.map((d, idx) =>
          idx === targetDayIdx ? { ...d, [targetSlot]: dragPayload.mealName } : d
        ),
      }));
      setSyncSuccessBanner(
        `📌 Soltaste "${dragPayload.mealName}" en ${state.weeklyPlan[targetDayIdx].day} (${targetSlot}).`
      );
    } else if (dragPayload.kind === 'slot') {
      const { fromDayIdx, fromSlot, mealName } = dragPayload;
      if (fromDayIdx === targetDayIdx && fromSlot === targetSlot) return;

      onUpdateState((prev) => {
        const nextPlan = prev.weeklyPlan.map((d) => ({ ...d }));
        const targetOldMeal = nextPlan[targetDayIdx][targetSlot];
        nextPlan[targetDayIdx][targetSlot] = mealName;
        nextPlan[fromDayIdx][fromSlot] = targetOldMeal;
        return { ...prev, weeklyPlan: nextPlan };
      });
      setSyncSuccessBanner(
        `🔀 Intercambiaste comidas entre ${state.weeklyPlan[fromDayIdx].day} y ${state.weeklyPlan[targetDayIdx].day}.`
      );
    }

    setDragPayload(null);
  };

  // Smart Auto-Generator respecting current IN-STOCK Pantry!
  const handleGenerateSmartPlan = (mode: 'pantry' | 'belly' | 'muscle') => {
    const filterAvailable = (list: MealItem[]) => {
      const avail = list.filter((m) => isMealAvailableInPantry(m));
      return avail.length > 0 ? avail : list;
    };

    const des = filterAvailable(mealsByType.Desayuno);
    const mer = filterAvailable(mealsByType.Merienda);
    const alm = filterAvailable(mealsByType.Almuerzo);
    const cen = filterAvailable(mealsByType.Cena);

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const generated: DayPlan[] = [];

    let prevAlmFam: ProteinFamily | null = null;
    let prevCenFam: ProteinFamily | null = null;

    for (let i = 0; i < days.length; i++) {
      const desChoice = des[i % des.length];
      const merChoice = mer[i % mer.length];

      // Pick lunch avoiding yesterday's lunch protein!
      const almCandidates = alm.filter((m) => inferProteinFamily(m) !== prevAlmFam);
      const almPool =
        mode === 'belly'
          ? [...(almCandidates.length ? almCandidates : alm)].sort(
              (a, b) =>
                Number(inferProteinFamily(b) === 'pescado' || inferProteinFamily(b) === 'pollo') -
                Number(inferProteinFamily(a) === 'pescado' || inferProteinFamily(a) === 'pollo')
            )
          : mode === 'muscle'
          ? [...(almCandidates.length ? almCandidates : alm)].sort(
              (a, b) =>
                Number(inferProteinFamily(b) === 'carne' || inferProteinFamily(b) === 'pollo') -
                Number(inferProteinFamily(a) === 'carne' || inferProteinFamily(a) === 'pollo')
            )
          : almCandidates.length
          ? almCandidates
          : alm;

      const almChoice = almPool[i % almPool.length] || alm[0];
      const almFam = inferProteinFamily(almChoice);
      prevAlmFam = almFam;

      // Pick dinner avoiding BOTH today's lunch protein AND yesterday's dinner protein!
      const cenCandidates = cen.filter(
        (m) => inferProteinFamily(m) !== almFam && inferProteinFamily(m) !== prevCenFam
      );
      const cenFallback = cen.filter((m) => inferProteinFamily(m) !== almFam);
      const cenPool = cenCandidates.length ? cenCandidates : cenFallback.length ? cenFallback : cen;
      const cenChoice = cenPool[i % cenPool.length] || cen[0];
      prevCenFam = inferProteinFamily(cenChoice);

      generated.push({
        day: days[i],
        desayuno: desChoice?.name || '',
        merienda: merChoice?.name || '',
        almuerzo: almChoice?.name || '',
        cena: cenChoice?.name || '',
        completed: false,
        notes: `${PROTEIN_BADGES[almFam].emoji} Almuerzo ${PROTEIN_BADGES[almFam].label} · ${
          PROTEIN_BADGES[prevCenFam].emoji
        } Cena ${PROTEIN_BADGES[prevCenFam].label}`,
      });
    }

    onUpdateState((prev) => ({
      ...prev,
      weeklyPlan: generated,
    }));

    setSyncSuccessBanner(
      '✨ Menú semanal generado respetando tu despensa actual (excluyendo lo marcado "Ya no hay") y sin repetir proteínas seguidas.'
    );
  };

  // Filtered Tray dishes for dragging onto calendar
  const trayDishes = useMemo(() => {
    return (mealsByType[trayMealType] || []).filter((m) => {
      if (onlyInStockTray && !isMealAvailableInPantry(m)) return false;
      if (trayProteinFilter !== 'all' && inferProteinFamily(m) !== trayProteinFilter) return false;
      return true;
    });
  }, [mealsByType, trayMealType, onlyInStockTray, trayProteinFilter, outOfStockSet]);

  const ingredientMatches = useMemo(() => {
    const q = normalizeText(ingredientSearch);
    if (!q) return state.catalog.filter((c) => c.isFavorite).slice(0, 10);
    return state.catalog.filter((c) => normalizeText(c.name).includes(q)).slice(0, 10);
  }, [ingredientSearch, state.catalog]);

  const handleCreateMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    const newMeal: MealItem = {
      id: `meal-${Date.now()}`,
      name: mealName.trim(),
      type: mealType,
      proteinFamily: mealProteinFamily,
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

  const handleSendWeekIngredientsToCart = () => {
    const counts = new Map<string, number>();
    for (const day of state.weeklyPlan) {
      for (const sk of ['desayuno', 'merienda', 'almuerzo', 'cena'] as SlotKey[]) {
        const m = findMealDetails(day[sk]);
        if (m) {
          for (const ing of m.ingredients) {
            counts.set(ing, (counts.get(ing) || 0) + 1);
          }
        }
      }
    }

    let addedCount = 0;
    onUpdateState((prev) => {
      const nextCart = [...prev.activeCart];
      for (const [ingName, uses] of counts.entries()) {
        // Check if it's currently in stock in pantry
        const pantryObj = (prev.pantry || []).find(
          (p) =>
            normalizeText(p.name) === normalizeText(ingName) ||
            normalizeText(ingName).includes(normalizeText(p.shortName))
        );
        // Add if missing from cart AND either not in stock or not in pantry
        const existsInCart = nextCart.some(
          (ci) =>
            normalizeText(ci.name).includes(normalizeText(ingName)) ||
            normalizeText(ingName).includes(normalizeText(ci.name))
        );
        if (!existsInCart && (!pantryObj || !pantryObj.inStock)) {
          addedCount += 1;
          const prod = prev.catalog.find((c) => normalizeText(c.name) === normalizeText(ingName));
          nextCart.unshift({
            id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: prod?.id || null,
            name: ingName,
            category: prod?.category || 'Verduras',
            unit: prod?.unit || 'unidad',
            plannedQty: uses >= 4 ? 2 : 1,
            inHomeQty: 0,
            referencePrice: prod?.referencePrice || 0,
            actualPrice: null,
            checked: false,
            savePriceToCatalog: true,
            isEstimated: prod ? prod.isEstimated : true,
            note: `Falta para tu plan semanal (${uses} comidas)`,
          });
        }
      }
      return { ...prev, activeCart: nextCart };
    });

    setSyncSuccessBanner(
      addedCount > 0
        ? `🛒 Se enviaron ${addedCount} ingredientes faltantes ("Ya no hay") a tu Lista del Súper.`
        : '✅ ¡Tienes todos los ingredientes de tu menú en casa o ya anotados en tu Lista del Súper!'
    );
  };

  const completedDays = state.weeklyPlan.filter((d) => d.completed).length;
  const lizKgToLose = Math.max(
    0,
    Number((profiles.liz.currentWeightKg - profiles.liz.targetWeightKg).toFixed(1))
  );
  const outCount = pantry.filter((p) => !p.inStock).length;

  return (
    <div className="space-y-5 pb-24 lg:pb-10">
      {/* 1. Header + Dual Goals (Liz & Fabián) */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#2C463F]/10 text-[#2C463F] text-xs font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#C69749]" />
              Planificador Contextual · Arrastra, rota o marca &ldquo;Ya no hay&rdquo;
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1F2D28] font-semibold">
              Menú Saludable Inteligente (Liz &amp; Fabián)
            </h1>
            <p className="text-sm text-[#5F6B64]">
              Si ya comiste pollo o se acabó algo, el menú te sugiere salmón, carne magra o atún según lo que queda en tu despensa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewMealForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#2C463F] text-[#2C463F] hover:bg-[#2C463F]/5 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear plato
            </button>
            <button
              type="button"
              onClick={handleSendWeekIngredientsToCart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-xs sm:text-sm font-semibold shadow-xs cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Enviar faltantes a Mi Lista
            </button>
          </div>
        </div>

        {/* TWO BIG HERO FOCUS BUTTONS (Web, Android & iOS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onOpenFocusPerson?.('liz')}
            className="w-full min-h-[58px] rounded-2xl bg-[#5D3340] hover:bg-[#4B2833] text-white px-5 py-3.5 shadow-sm flex items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="text-left">
              <div className="text-[11px] uppercase tracking-wider text-rose-200 font-bold">
                Pantalla Grande Individual
              </div>
              <div className="font-serif text-lg sm:text-xl font-bold">
                🌸 Ver en Grande: Lo de Liz
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-bold shrink-0">
              Abrir →
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenFocusPerson?.('fabian')}
            className="w-full min-h-[58px] rounded-2xl bg-[#223B34] hover:bg-[#192D27] text-white px-5 py-3.5 shadow-sm flex items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="text-left">
              <div className="text-[11px] uppercase tracking-wider text-[#E5B96E] font-bold">
                Pantalla Grande Individual
              </div>
              <div className="font-serif text-lg sm:text-xl font-bold">
                💪 Ver en Grande: Lo Mío (Fabián)
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-[#E5B96E] text-[#1F2D28] text-xs font-bold shrink-0">
              Abrir →
            </span>
          </button>
        </div>

        {/* Compact Dual Goal Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#FAF5F0] border border-[#E6D6C8] p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-serif font-bold text-sm text-[#1F2D28]">
                🌸 Liz · Meta 50–52 kg + Bajar Abdomen (-{lizKgToLose} kg)
              </div>
              <div className="text-xs text-[#6E7871]">
                ~{profiles.liz.dailyCalories} kcal · {profiles.liz.dailyProteinG}g prot · Cero harinas de noche
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-[#EADFD4]">
              <Scale className="w-3.5 h-3.5 text-rose-700" />
              <input
                type="number"
                step="0.1"
                value={profiles.liz.currentWeightKg}
                onChange={(e) =>
                  updateWeightGoal('liz', 'currentWeightKg', parseFloat(e.target.value) || 56)
                }
                className="w-12 text-center font-bold bg-[#F7F3EB] rounded"
              />
              <span>→</span>
              <input
                type="number"
                step="0.5"
                value={profiles.liz.targetWeightKg}
                onChange={(e) =>
                  updateWeightGoal('liz', 'targetWeightKg', parseFloat(e.target.value) || 51)
                }
                className="w-12 text-center font-bold text-[#2C463F] bg-[#EEF5F1] rounded"
              />
              <span>kg</span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F1F6F3] border border-[#C6DDD0] p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-serif font-bold text-sm text-[#1F2D28]">
                💪 Fabián · Ganar Músculo + Bajar Panza
              </div>
              <div className="text-xs text-[#5F6B64]">
                ~{profiles.fabian.dailyCalories} kcal · {profiles.fabian.dailyProteinG}g prot · Doble proteína limpia
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-[#D4E4DB]">
              <Scale className="w-3.5 h-3.5 text-[#2C463F]" />
              <input
                type="number"
                step="0.1"
                value={profiles.fabian.currentWeightKg}
                onChange={(e) =>
                  updateWeightGoal('fabian', 'currentWeightKg', parseFloat(e.target.value) || 78)
                }
                className="w-12 text-center font-bold bg-[#F7F3EB] rounded"
              />
              <span>→</span>
              <input
                type="number"
                step="0.5"
                value={profiles.fabian.targetWeightKg}
                onChange={(e) =>
                  updateWeightGoal('fabian', 'targetWeightKg', parseFloat(e.target.value) || 75)
                }
                className="w-12 text-center font-bold text-[#2C463F] bg-[#EEF5F1] rounded"
              />
              <span>kg</span>
            </div>
          </div>
        </div>

        {/* Auto-Generator Bar */}
        <div className="rounded-2xl bg-[#2C463F] text-white p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="text-xs text-[#D5E6DF]">
            <strong className="text-[#E5B96E] uppercase tracking-wider mr-2">
              Auto-Armar 7 Días:
            </strong>
            Usa solo lo que hay en casa hoy y nunca repite la misma proteína seguida:
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('pantry')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5B96E] hover:bg-[#d9ab5c] text-[#1F2D28] text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Armar según Despensa Actual
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('belly')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              Modo Baja Panza
            </button>
            <button
              type="button"
              onClick={() => handleGenerateSmartPlan('muscle')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <Dumbbell className="w-3.5 h-3.5 text-emerald-300" />
              Modo Más Músculo
            </button>
          </div>
        </div>

        {/* Feedback Banners */}
        {outOfStockPrompt && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950">
            <div>
              🚫 Marcaste <strong>&ldquo;{outOfStockPrompt.ingredientName}&rdquo;</strong> como{' '}
              <strong>Ya no hay</strong> (ya se anotó en tu Lista de Compra). Hay{' '}
              <strong>{outOfStockPrompt.affectedCount} comidas</strong> en tu semana que lo usaban.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplaceAllOutOfStockMeals}
                className="px-3.5 py-1.5 rounded-lg bg-[#2C463F] text-white text-xs font-bold cursor-pointer"
              >
                ✨ Reemplazarlas por Salmón / Carne / Atún disponible
              </button>
              <button
                type="button"
                onClick={() => setOutOfStockPrompt(null)}
                className="text-xs text-amber-800 hover:underline"
              >
                Dejar así
              </button>
            </div>
          </div>
        )}

        {syncSuccessBanner && (
          <div className="rounded-xl bg-[#EAF4EE] border border-[#9EC5B2] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1D4636]">
            <span>{syncSuccessBanner}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSwitchTab('super')}
                className="px-2.5 py-1 rounded-lg bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
              >
                Ver Lista del Súper →
              </button>
              <button
                type="button"
                onClick={() => setSyncSuccessBanner(null)}
                className="text-[#1D4636]/70 hover:text-[#1D4636]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Create New Meal Form */}
        {showNewMealForm && (
          <form
            onSubmit={handleCreateMeal}
            className="rounded-2xl bg-[#F4EFE4] border border-[#D8CEB8] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-base text-[#1F2D28]">
                Agregar nueva opción saludable al banco arrastrable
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
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Plato</label>
                <input
                  type="text"
                  required
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="Ej. Posta rosada al jugo con brócoli y ensalada"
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
                  <option value="Merienda">🍎 Colación</option>
                  <option value="Almuerzo">☀️ Almuerzo</option>
                  <option value="Cena">🌙 Cena (&lt; 20:00)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5750] mb-1">Proteína principal</label>
                <select
                  value={mealProteinFamily}
                  onChange={(e) => setMealProteinFamily(e.target.value as ProteinFamily)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-sm"
                >
                  {Object.entries(PROTEIN_BADGES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.emoji} {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={lizPortionInput}
                onChange={(e) => setLizPortionInput(e.target.value)}
                placeholder="🌸 Porción Liz (ej. 130g + ensalada verde sin arroz)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-xs"
              />
              <input
                type="text"
                value={fabianPortionInput}
                onChange={(e) => setFabianPortionInput(e.target.value)}
                placeholder="💪 Porción Fabián (ej. 220g + 1 taza arroz + palta)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8CEB8] text-xs"
              />
            </div>
            <div>
              <input
                type="text"
                value={ingredientSearch}
                onChange={(e) => setIngredientSearch(e.target.value)}
                placeholder="Buscar ingredientes para vincular..."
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
                Guardar plato
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 2. LIVE PANTRY BAR: "¿Qué hay en casa y qué YA NO HAY?" */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1F2D28] flex items-center gap-2">
              <Refrigerator className="w-5 h-5 text-[#2C463F]" />
              Mi Despensa y Refrigerador en Vivo (Toca algo cuando &ldquo;Ya no hay&rdquo;)
            </h2>
            <p className="text-xs text-[#5F6B64]">
              Al marcar un ingrediente como <strong>🚫 Ya no hay</strong>, el planificador deja de sugerirlo, te ofrece reemplazarlo por otra proteína que sí tengas y lo anota en tu Lista de Compra.
            </p>
          </div>
          <form onSubmit={handleAddPantryItem} className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={newPantryInput}
              onChange={(e) => setNewPantryInput(e.target.value)}
              placeholder="+ Sumar a despensa..."
              className="px-3 py-1.5 rounded-xl bg-[#F7F3EB] border border-[#DDD4C3] text-xs w-40"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#2C463F] text-white text-xs font-semibold cursor-pointer"
            >
              OK
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {pantry.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTogglePantryStock(item)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                item.inStock
                  ? 'bg-[#EEF5F1] text-[#1D4636] border-[#9EC5B2] hover:bg-[#dfeee6]'
                  : 'bg-rose-50 text-rose-800 border-rose-300 line-through decoration-rose-500/70'
              }`}
            >
              {item.inStock ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              ) : (
                <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              )}
              <span>{item.shortName}</span>
              {item.inStock && item.qtyLabel && (
                <span className="px-1.5 py-0.2 rounded bg-[#2C463F]/12 text-[10px] font-extrabold text-[#1D4636]">
                  {item.qtyLabel}
                </span>
              )}
              {!item.inStock && (
                <span className="no-underline inline-block ml-0.5 px-1.5 py-0.2 rounded bg-rose-200/80 text-[10px] font-bold text-rose-900">
                  YA NO HAY
                </span>
              )}
            </button>
          ))}
        </div>

        {outCount > 0 && (
          <div className="flex items-center justify-between pt-1 text-xs text-rose-800">
            <span>
              Tienes <strong>{outCount} ingrediente(s)</strong> agotados (&ldquo;Ya no hay&rdquo;).
            </span>
            <button
              type="button"
              onClick={handleReplaceAllOutOfStockMeals}
              className="font-bold text-[#2C463F] hover:underline cursor-pointer"
            >
              ✨ Ajustar toda la semana a lo que sí queda en casa →
            </button>
          </div>
        )}
      </div>

      {/* 2B. MINI BLENDER & CHOPPER STATION */}
      <ApplianceStation
        state={state}
        onUpdateState={onUpdateState}
        onStartDragRecipe={(title, targetSlot) =>
          setDragPayload({ kind: 'library', mealName: title, mealType: targetSlot })
        }
        onEndDragRecipe={() => {
          setDragPayload(null);
          setDragOverTarget(null);
        }}
        onAssignToDay={(title, targetSlot, dayIdx) => {
          const sk: SlotKey =
            targetSlot === 'Desayuno'
              ? 'desayuno'
              : targetSlot === 'Merienda'
              ? 'merienda'
              : targetSlot === 'Almuerzo'
              ? 'almuerzo'
              : 'cena';
          updateDaySlot(dayIdx, sk, title);
          setSyncSuccessBanner(
            `📌 Asignado "${title}" a ${state.weeklyPlan[dayIdx].day} (${targetSlot}).`
          );
        }}
        onNotify={(msg) => setSyncSuccessBanner(msg)}
      />

      {/* 3. DRAGGABLE HEALTHY OPTIONS TRAY ("Arrastra cualquier opción a un día") */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1F2D28] flex items-center gap-2">
              <GripVertical className="w-5 h-5 text-[#C69749]" />
              Banco de Opciones Saludables (Arrástralas directo a cualquier día abajo)
            </h2>
            <p className="text-xs text-[#5F6B64]">
              ¿Ya comiste pollo y prefieres salmón o carne? Filtra por proteína y arrastra la tarjeta hacia el día que quieras (o toca &ldquo;Poner en día&rdquo;).
            </p>
          </div>

          {/* Meal Type Tabs + In-Stock filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#F2EDE2] p-1 gap-1">
              {(
                [
                  { t: 'Desayuno', icon: <Coffee className="w-3.5 h-3.5" />, label: 'Desayunos' },
                  { t: 'Merienda', icon: <Apple className="w-3.5 h-3.5" />, label: 'Colaciones' },
                  { t: 'Almuerzo', icon: <Sun className="w-3.5 h-3.5" />, label: 'Almuerzos' },
                  { t: 'Cena', icon: <Moon className="w-3.5 h-3.5" />, label: 'Cenas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.t}
                  type="button"
                  onClick={() => {
                    setTrayMealType(tab.t);
                    setTrayProteinFilter('all');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    trayMealType === tab.t
                      ? 'bg-[#2C463F] text-white'
                      : 'text-[#5F6B64] hover:text-[#1F2D28]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C463F] cursor-pointer bg-[#EEF5F1] px-3 py-1.5 rounded-xl border border-[#B7D7C5]">
              <input
                type="checkbox"
                checked={onlyInStockTray}
                onChange={(e) => setOnlyInStockTray(e.target.checked)}
                className="accent-[#2C463F]"
              />
              Solo lo que hay en casa
            </label>
          </div>
        </div>

        {/* Protein Quick-Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'all', label: 'Todas las proteínas' },
            { id: 'pescado', label: '🐟 Salmón / Pescado' },
            { id: 'carne', label: '🥩 Carne Magra (Tártaro / Lomo)' },
            { id: 'pollo', label: '🍗 Pollo' },
            { id: 'atun', label: '🥫 Atún' },
            { id: 'huevo', label: '🥚 Huevos' },
            { id: 'lacteo', label: '🥣 Yogurt / Protein' },
            { id: 'jamon_pavo', label: '🥓 Jamón / Pavo' },
          ].map((pf) => (
            <button
              key={pf.id}
              type="button"
              onClick={() => setTrayProteinFilter(pf.id)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                trayProteinFilter === pf.id
                  ? 'bg-[#2C463F] text-white border-[#2C463F]'
                  : 'bg-white text-[#4A5750] border-[#E6DFD1] hover:border-[#2C463F]/40'
              }`}
            >
              {pf.label}
            </button>
          ))}
        </div>

        {/* Horizontal / Grid Draggable Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {trayDishes.map((meal) => {
            const fam = inferProteinFamily(meal);
            const badge = PROTEIN_BADGES[fam];
            const missing = getMissingIngredients(meal);

            return (
              <div
                key={meal.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'copyMove';
                  setDragPayload({ kind: 'library', mealName: meal.name, mealType: meal.type });
                }}
                onDragEnd={() => {
                  setDragPayload(null);
                  setDragOverTarget(null);
                }}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-2 cursor-grab active:cursor-grabbing transition shadow-2xs ${
                  missing.length > 0
                    ? 'bg-stone-100/80 border-stone-300 opacity-75'
                    : 'bg-[#FAF7F0] border-[#DED5C3] hover:border-[#2C463F] hover:bg-white'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.pill}`}>
                      {badge.emoji} {badge.label}
                    </span>
                    <span className="text-[10px] font-semibold text-[#78837C] inline-flex items-center gap-0.5">
                      <GripVertical className="w-3 h-3" /> Arrastrar
                    </span>
                  </div>
                  <div className="font-semibold text-xs text-[#1F2D28] leading-snug">
                    {meal.name}
                  </div>
                  {meal.proteinLevel && (
                    <div className="text-[10px] text-[#2C463F] font-medium">
                      Prot: {meal.proteinLevel}
                    </div>
                  )}
                  {missing.length > 0 && (
                    <div className="text-[10px] font-bold text-rose-700">
                      🚫 Falta: {missing.join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-[#EAE2D3]">
                  <button
                    type="button"
                    onClick={() => setAssigningMealMobile(meal)}
                    className="text-[11px] font-bold text-[#2C463F] hover:underline cursor-pointer"
                  >
                    📌 Poner en un día...
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        meals: prev.meals.filter((x) => x.id !== meal.id),
                      }))
                    }
                    className="text-[#A8B0AA] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile / 1-Tap Day Assigner Bar */}
        {assigningMealMobile && (
          <div className="rounded-xl bg-[#2C463F] text-white p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs">
              ¿En qué día quieres poner <strong>&ldquo;{assigningMealMobile.name}&rdquo;</strong> ({assigningMealMobile.type})?
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {state.weeklyPlan.map((d, dIdx) => {
                const slotKey: SlotKey =
                  assigningMealMobile.type === 'Desayuno'
                    ? 'desayuno'
                    : assigningMealMobile.type === 'Merienda'
                    ? 'merienda'
                    : assigningMealMobile.type === 'Almuerzo'
                    ? 'almuerzo'
                    : 'cena';
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => {
                      updateDaySlot(dIdx, slotKey, assigningMealMobile.name);
                      setSyncSuccessBanner(
                        `📌 Asignado a ${d.day} (${assigningMealMobile.type}).`
                      );
                      setAssigningMealMobile(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#E5B96E] text-[#1F2D28] text-xs font-bold cursor-pointer"
                  >
                    {d.day.slice(0, 3)}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAssigningMealMobile(null)}
                className="px-2 py-1 text-xs text-white/80"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. WEEKLY CALENDAR WITH DRAG & DROP + "YA COMÍ / ROTAR" + "YA NO HAY" */}
      <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1F2D28]">
              Calendario Semanal Interactivo (Arrastra entre días o cambia según tu despensa)
            </h2>
            <p className="text-xs text-[#5F6B64]">
              • <strong>Arrastra (⠿)</strong> cualquier plato para intercambiarlo de día · • Toca <strong>🔄 Otro sin repetir</strong> si ya comiste esa proteína · • Toca <strong>🚫 Ya no hay</strong> si se acabó el ingrediente.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-[#F2EDE2] text-xs font-bold text-[#2C463F]">
            Cumplidos: {completedDays} / 7 días
          </div>
        </div>

        <div className="space-y-4">
          {state.weeklyPlan.map((dayObj, dayIdx) => (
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
                    onClick={() => updateDaySlot(dayIdx, 'completed', !dayObj.completed)}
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
                  onChange={(e) => updateDaySlot(dayIdx, 'notes', e.target.value)}
                  placeholder="Nota del día..."
                  className="text-xs bg-white/90 border border-[#E2DAC9] rounded-lg px-2.5 py-1 text-[#4A5750] w-full sm:w-72"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {(
                  [
                    { key: 'desayuno', label: '☕ Desayuno' },
                    { key: 'merienda', label: '🍎 Colación' },
                    { key: 'almuerzo', label: '☀️ Almuerzo' },
                    { key: 'cena', label: '🌙 Cena (< 20:00)' },
                  ] as const
                ).map((slot) => {
                  const slotId = `${dayIdx}-${slot.key}`;
                  const mealDetail = findMealDetails(dayObj[slot.key]);
                  const fam = mealDetail ? inferProteinFamily(mealDetail) : null;
                  const famBadge = fam ? PROTEIN_BADGES[fam] : null;
                  const missingIngs = mealDetail ? getMissingIngredients(mealDetail) : [];
                  const isDropTarget = dragOverTarget === slotId;
                  const isNoHayOpen = openNoHaySlot === slotId;

                  return (
                    <div
                      key={slot.key}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        setDragPayload({
                          kind: 'slot',
                          fromDayIdx: dayIdx,
                          fromSlot: slot.key,
                          mealName: dayObj[slot.key],
                        });
                      }}
                      onDragEnd={() => {
                        setDragPayload(null);
                        setDragOverTarget(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverTarget !== slotId) setDragOverTarget(slotId);
                      }}
                      onDragLeave={() => {
                        if (dragOverTarget === slotId) setDragOverTarget(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnSlot(dayIdx, slot.key);
                      }}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 transition ${
                        isDropTarget
                          ? 'bg-[#E3F2EA] border-2 border-dashed border-[#2C463F] scale-[1.01]'
                          : missingIngs.length > 0
                          ? 'bg-rose-50/60 border-rose-300'
                          : 'bg-white border-[#E6DFD1] hover:border-[#B9B09F]'
                      }`}
                    >
                      <div className="space-y-2">
                        {/* Slot Top Header + Drag Grip + Protein Pill */}
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2C463F] inline-flex items-center gap-1 cursor-grab">
                            <GripVertical className="w-3.5 h-3.5 text-[#9AA29C]" />
                            {slot.label}
                          </span>
                          {famBadge && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${famBadge.pill}`}
                            >
                              {famBadge.emoji} {famBadge.label}
                            </span>
                          )}
                        </div>

                        {/* Current Dish Title */}
                        <div className="font-semibold text-xs sm:text-sm text-[#1F2D28] leading-snug">
                          {dayObj[slot.key] || 'Arrastra o elige un plato...'}
                        </div>

                        {/* Missing Pantry Warning if any */}
                        {missingIngs.length > 0 && (
                          <div className="rounded-lg bg-rose-100/90 border border-rose-200 px-2 py-1 text-[11px] text-rose-900 flex items-center justify-between gap-1">
                            <span>🚫 Ya no hay: {missingIngs.join(', ')}</span>
                            <button
                              type="button"
                              onClick={() => handleSmartContextRotate(dayIdx, slot.key)}
                              className="font-bold underline shrink-0 cursor-pointer"
                            >
                              Cambiar
                            </button>
                          </div>
                        )}

                        {/* Smart Context Action Buttons */}
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleSmartContextRotate(dayIdx, slot.key)}
                            title="Elegir otra proteína disponible que no hayas comido recién"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EEF5F1] hover:bg-[#2C463F] hover:text-white text-[#1D4636] text-[11px] font-semibold transition cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Ya comí / Variar
                          </button>

                          <button
                            type="button"
                            onClick={() => setSwapModal({ dayIdx, slotKey: slot.key })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F4EFE4] hover:bg-[#E6DEC8] text-[#3C4A43] text-[11px] font-semibold transition cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Opciones
                          </button>

                          {mealDetail && mealDetail.ingredients.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setOpenNoHaySlot(isNoHayOpen ? null : slotId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold transition cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              Ya no hay
                            </button>
                          )}
                        </div>

                        {/* Inline "Which ingredient ran out?" quick selector */}
                        {isNoHayOpen && mealDetail && (
                          <div className="rounded-lg bg-rose-50 border border-rose-200 p-2 space-y-1.5">
                            <div className="text-[10px] font-bold text-rose-900">
                              ¿Qué se acabó en casa? (Lo reemplazo por otra proteína disponible):
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {mealDetail.ingredients.map((ing) => (
                                <button
                                  key={ing}
                                  type="button"
                                  onClick={() =>
                                    handleMarkIngredientOutFromSlot(dayIdx, slot.key, ing)
                                  }
                                  className="px-2 py-0.5 rounded bg-white hover:bg-rose-700 hover:text-white border border-rose-300 text-[10px] font-semibold text-rose-900 transition cursor-pointer"
                                >
                                  🚫 {ing}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Portions for Liz & Fabián */}
                      {mealDetail && (mealDetail.lizPortion || mealDetail.fabianPortion) && (
                        <div className="border-t border-[#EFEAE0] pt-2 space-y-1 text-[11px] leading-snug">
                          {mealDetail.lizPortion && (
                            <div className="text-[#6E3B46] bg-rose-50/60 rounded px-2 py-1">
                              <strong>🌸 Liz:</strong> {mealDetail.lizPortion}
                            </div>
                          )}
                          {mealDetail.fabianPortion && (
                            <div className="text-[#1F4438] bg-emerald-50/60 rounded px-2 py-1">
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

      {/* 5. CONTEXT-AWARE SWAP MODAL ("Cambiar plato según despensa y lo que ya comí") */}
      {swapModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#ECE5D8] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#C69749]">
                  Cambio Inteligente en Contexto · {state.weeklyPlan[swapModal.dayIdx]?.day} (
                  {SLOT_TO_MEALTYPE[swapModal.slotKey]})
                </span>
                <h3 className="font-serif text-xl font-bold text-[#1F2D28]">
                  Elige por qué opción saludable cambiar
                </h3>
                <p className="text-xs text-[#5F6B64]">
                  Ordenadas priorizando proteínas distintas a lo que ya comiste y lo que SÍ hay hoy en tu despensa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapModal(null)}
                className="p-1.5 rounded-lg bg-[#F2EDE2] text-[#4A5750] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {getRankedAlternativesForSlot(swapModal.dayIdx, swapModal.slotKey).map((opt) => {
                const badge = PROTEIN_BADGES[opt.family];
                return (
                  <div
                    key={opt.meal.id}
                    className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      opt.available
                        ? 'bg-[#FAF7F0] border-[#DED5C3] hover:border-[#2C463F]'
                        : 'bg-stone-100 border-stone-200 opacity-65'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.pill}`}
                        >
                          {badge.emoji} {badge.label}
                        </span>
                        {opt.available && opt.changesCurrentProtein && opt.avoidsNeighbors && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                            ⭐ Ideal para variar (En casa + no repite)
                          </span>
                        )}
                        {opt.available && (!opt.changesCurrentProtein || !opt.avoidsNeighbors) && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EEF5F1] text-[#2C463F]">
                            ✅ Disponible en despensa
                          </span>
                        )}
                        {!opt.available && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                            🚫 Ya no hay: {opt.missing.join(', ')}
                          </span>
                        )}
                      </div>

                      <div className="font-semibold text-sm text-[#1F2D28]">{opt.meal.name}</div>
                      <div className="text-[11px] text-[#5F6B64]">
                        {opt.meal.lizPortion && <span>🌸 Liz: {opt.meal.lizPortion} · </span>}
                        {opt.meal.fabianPortion && <span>💪 Fabián: {opt.meal.fabianPortion}</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateDaySlot(swapModal.dayIdx, swapModal.slotKey, opt.meal.name);
                        setSwapModal(null);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#2C463F] hover:bg-[#213630] text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Elegir este
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
