export const CATEGORIES = [
  { id: "general", label: "General", emoji: "💬", color: "var(--color-cat-general)" },
  { id: "academic", label: "Academic", emoji: "📚", color: "var(--color-cat-academic)" },
  { id: "promotions", label: "Promotions", emoji: "📣", color: "var(--color-cat-promotions)" },
] as const;

export type CategoryId = typeof CATEGORIES[number]["id"];

export function categoryMeta(id: string) {
  return CATEGORIES.find(c => c.id === id) ?? CATEGORIES[0];
}
