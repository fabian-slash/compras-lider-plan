export function formatCLP(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '$0';
  }
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export const CATEGORY_META: Record<string, { emoji: string; badgeBg: string; badgeText: string }> = {
  'Aguas': { emoji: '💧', badgeBg: 'bg-sky-50 border-sky-200', badgeText: 'text-sky-800' },
  'Bebidas': { emoji: '🥤', badgeBg: 'bg-indigo-50 border-indigo-200', badgeText: 'text-indigo-800' },
  'Verduras': { emoji: '🥦', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-800' },
  'Ensaladas': { emoji: '🥗', badgeBg: 'bg-lime-50 border-lime-200', badgeText: 'text-lime-800' },
  'Frutas': { emoji: '🍌', badgeBg: 'bg-amber-50 border-amber-200', badgeText: 'text-amber-800' },
  'Carnes Rojas': { emoji: '🥩', badgeBg: 'bg-rose-50 border-rose-200', badgeText: 'text-rose-800' },
  'Pollo y Pavo': { emoji: '🍗', badgeBg: 'bg-orange-50 border-orange-200', badgeText: 'text-orange-800' },
  'Cerdo': { emoji: '🥓', badgeBg: 'bg-pink-50 border-pink-200', badgeText: 'text-pink-800' },
  'Pescados y Mariscos': { emoji: '🐟', badgeBg: 'bg-cyan-50 border-cyan-200', badgeText: 'text-cyan-800' },
  'Huevos y Lácteos': { emoji: '🥚', badgeBg: 'bg-yellow-50 border-yellow-200', badgeText: 'text-yellow-900' },
  'Panadería y Cereales': { emoji: '🌾', badgeBg: 'bg-amber-50/80 border-amber-200', badgeText: 'text-amber-900' },
  'Abarrotes y Despensa': { emoji: '🫙', badgeBg: 'bg-stone-100 border-stone-200', badgeText: 'text-stone-800' },
  'Snacks y Dulces': { emoji: '🍫', badgeBg: 'bg-purple-50 border-purple-200', badgeText: 'text-purple-800' },
  'Cocina y Limpieza': { emoji: '🧽', badgeBg: 'bg-teal-50 border-teal-200', badgeText: 'text-teal-800' },
  'Baño y Cuidado Personal': { emoji: '🧴', badgeBg: 'bg-violet-50 border-violet-200', badgeText: 'text-violet-800' },
  'Mascotas y Otros': { emoji: '🐾', badgeBg: 'bg-neutral-100 border-neutral-200', badgeText: 'text-neutral-700' },
};

export function getCategoryMeta(category: string) {
  return (
    CATEGORY_META[category] ?? {
      emoji: '📦',
      badgeBg: 'bg-stone-100 border-stone-200',
      badgeText: 'text-stone-800',
    }
  );
}

export const UNITS = [
  'unidad',
  'kg',
  'bandeja',
  'litro',
  'paquete',
  'bolsa',
  'botella',
  'lata',
  'malla',
  'atado',
  'frasco',
  'caja',
];
