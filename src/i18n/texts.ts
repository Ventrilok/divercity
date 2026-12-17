/**
 * The shape of the French texts with their words left open, for another language to fill: fr.ts is `as const`,
 * so its own type would only accept the French words. Same keys, same function parameters.
 */
export type Texts<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : T extends readonly unknown[]
      ? T
      : { readonly [K in keyof T]: Texts<T[K]> };
