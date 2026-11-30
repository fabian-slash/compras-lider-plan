export type MealType = 'Desayuno' | 'Merienda' | 'Almuerzo' | 'Cena';

export type ProteinFamily =
  | 'pollo'
  | 'pescado'
  | 'carne'
  | 'atun'
  | 'huevo'
  | 'lacteo'
  | 'jamon_pavo'
  | 'vegetal';

export interface PantryItem {
  id: string;
  name: string;
  shortName: string;
  category: string;
  proteinFamily?: ProteinFamily;
  inStock: boolean;
  qtyLabel?: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  receiptCode?: string;
  category: string;
  unit: string;
  referencePrice: number;
  lastPrice: number;
  minPrice: number;
  maxPrice: number;
  timesBought: number;
  lastBoughtDate: string | null;
  isEstimated: boolean;
  isFavorite: boolean;
  notes: string;
}

export interface CartItem {
  id: string;
  productId: string | null;
  name: string;
  category: string;
  unit: string;
  plannedQty: number;
  inHomeQty: number;
  referencePrice: number;
  actualPrice: number | null;
  checked: boolean;
  savePriceToCatalog?: boolean;
  isEstimated: boolean;
  note: string;
}

export interface MealItem {
  id: string;
  name: string;
  type: MealType;
  proteinFamily?: ProteinFamily;
  caloriesOrTag: string;
  forWho: 'Ambos' | 'Fabián' | 'Liz';
  lizPortion?: string;
  fabianPortion?: string;
  proteinLevel?: string;
  bellyFriendly?: boolean;
  usesTodayPantry?: boolean;
  ingredients: string[];
}

export interface DayPlan {
  day: string;
  desayuno: string;
  merienda: string;
  almuerzo: string;
  cena: string;
  completed: boolean;
  notes: string;
}

export interface PurchaseLineItem {
  name: string;
  category?: string;
  qty: number;
  unit?: string;
  unitPrice: number;
  total: number;
}

export interface PurchaseRecord {
  id: string;
  date: string;
  store: string;
  receiptNumber?: string;
  buyer: string;
  itemCount: number;
  estimatedTotal: number;
  actualTotal: number;
  notes: string;
  items: PurchaseLineItem[];
}

export interface ActiveTripMeta {
  title: string;
  store: string;
  daysCovered: number;
  peopleCount: number;
  date: string;
}

export interface PersonNutritionProfile {
  name: string;
  currentWeightKg: number;
  targetWeightKg: number;
  goal: string;
  dailyCalories: number;
  dailyProteinG: number;
  portionGuide: string;
}

export interface PantryHighlights {
  cleanProteins: string[];
  veggiesAndHealthyFats: string[];
  moderateCarbs: string[];
  limitForBellyLoss: string[];
}

export interface ApplianceRecipe {
  id: string;
  title: string;
  appliance: 'licuadora' | 'picadora';
  category: 'Jugo Funcional' | 'Salsa Fit' | 'Bowl / Picado';
  targetSlot: MealType;
  takesLemon: boolean;
  lemonExplanation: string;
  miniMachineTip: string;
  ingredients: string[];
  steps: string[];
  lizTip: string;
  fabianTip: string;
}

export interface AppState {
  version: number;
  updatedAt?: string;
  householdName: string;
  defaultStore: string;
  monthlyBudget: number;
  activeTripMeta: ActiveTripMeta;
  nutritionProfiles?: {
    liz: PersonNutritionProfile;
    fabian: PersonNutritionProfile;
  };
  pantryHighlights29Nov?: PantryHighlights;
  pantry?: PantryItem[];
  applianceRecipes?: ApplianceRecipe[];
  personalChecks?: Record<string, boolean>;
  waterGlasses?: Record<string, number>;
  quickNotes?: string;
  habitChecks?: Record<string, boolean>;
  categories: string[];
  catalog: CatalogProduct[];
  activeCart: CartItem[];
  meals: MealItem[];
  weeklyPlan: DayPlan[];
  purchaseHistory: PurchaseRecord[];
}
