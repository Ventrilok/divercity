import { searchNames } from "./search-names";

export type PickOption = {
  value: string;
  name: string;
  /** Every name it is found by, such as in the other languages; `name` alone when left out. */
  names?: readonly string[];
  /** The heading it stands under; options of the same group follow one another. */
  group?: string;
};

export type PickOptions = {
  /** Such as « Tous »: offered while nothing is typed. */
  first?: PickOption;
  options: readonly PickOption[];
  /** Such as « not in the list »: always offered, whatever is typed. */
  last?: PickOption;
};

/** What the list offers for the text typed: all of it without any, else what matches, still group by group. */
export function pickOptions({ first, options, last }: PickOptions, typed: string): PickOption[] {
  const end = last ? [last] : [];
  if (typed.trim() === "") return [...(first ? [first] : []), ...options, ...end];
  const groups = [...new Set(options.map(({ group }) => group))];
  const found = searchNames(options, typed, ({ name, names }) => names ?? [name]);
  return [...groups.flatMap((group) => found.filter((option) => option.group === group)), ...end];
}
