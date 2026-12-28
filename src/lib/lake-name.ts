/** A water body's name in each language: only the French one is always known. */
export type LakeNames = { fr: string; de: string | null; en: string | null };

/** Every name it is found by, whatever the language shown. */
export const allNames = (names: LakeNames) => Object.values(names).flatMap((name) => name ?? []);

/** The water bodies, each with its name in the language, or its French one where that is missing. */
export function namedIn<T extends { names: LakeNames }>(
  lakes: readonly T[],
  language: keyof LakeNames,
) {
  return lakes.map((lake) => ({ ...lake, name: lake.names[language] ?? lake.names.fr }));
}
