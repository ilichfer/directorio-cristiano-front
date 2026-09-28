/**
 * Un color por rubro — paleta fija validada contra daltonismo/contraste
 * (ver .specify/memory/constitution.md, principio III). El orden es el
 * mismo en que aparecen los rubros en el directorio; no se cicla.
 */
const CATEGORY_ORDER = [
  "Servicios Profesionales",
  "Construcción y Hogar",
  "Educación y Mentoría",
  "Salud y Bienestar",
  "Alimentos y Repostería",
  "Tecnología y Diseño",
  "Artesanías y Confección",
];

const CATEGORY_COLOR_VARS = [
  "--color-cat-1",
  "--color-cat-2",
  "--color-cat-3",
  "--color-cat-4",
  "--color-cat-5",
  "--color-cat-6",
  "--color-cat-7",
];

function fallbackIndex(category: string): number {
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) % CATEGORY_COLOR_VARS.length;
  }
  return Math.abs(hash);
}

export function categoryColorVar(category: string): string {
  const idx = CATEGORY_ORDER.indexOf(category);
  const varName = CATEGORY_COLOR_VARS[idx >= 0 ? idx : fallbackIndex(category)];
  return `var(${varName})`;
}
