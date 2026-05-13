export const CATEGORIES = [
  { id: "general", label: "General", emoji: "💬", color: "var(--color-cat-general)" },
  { id: "academic", label: "Academic", emoji: "📚", color: "var(--color-cat-academic)" },
  { id: "sharing", label: "Sharing", emoji: "📣", color: "var(--color-cat-promotions)" },
] as const;

export type CategoryId = typeof CATEGORIES[number]["id"];

export function categoryMeta(id: string) {
  // Backward compat: old "promotions" maps to sharing
  const lookup = id === "promotions" ? "sharing" : id;
  return CATEGORIES.find(c => c.id === lookup) ?? CATEGORIES[0];
}
