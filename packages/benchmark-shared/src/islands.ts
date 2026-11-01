// Islands series: a showcase grid with one interactive zone per card and controlled client work.

export const islandCounts = [1, 6, 24, 48] as const;
// Work units per interactive zone; one unit is a fixed number of integer operations.
export const islandLoads = { none: 0, light: 1_000, heavy: 10_000 } as const;
export type IslandLoad = keyof typeof islandLoads;

// `eager` hydrates every zone on load; `idle` defers it until the browser is idle (lazy hydration,
// only where the framework has it).
export const islandHydrations = ['eager', 'idle'] as const;
export type IslandHydration = (typeof islandHydrations)[number];

export interface IslandVariant {
  slug: string;
  count: (typeof islandCounts)[number];
  load: IslandLoad;
  workUnits: number;
  hydration: IslandHydration;
}

export const islandVariants: IslandVariant[] = islandHydrations.flatMap((hydration) =>
  islandCounts.flatMap((count) =>
    (Object.keys(islandLoads) as IslandLoad[]).map((load) => ({
      slug: hydration === 'eager' ? `${count}-${load}` : `${count}-${load}-${hydration}`,
      count,
      load,
      workUnits: islandLoads[load],
      hydration,
    })),
  ),
);

export function findIslandVariant(
  slug: string,
  supported: readonly IslandHydration[] = ['eager'],
): IslandVariant | undefined {
  return islandVariants.find(
    (variant) => variant.slug === slug && supported.includes(variant.hydration),
  );
}

// Data for the series comes from the showcase without the configured API delay.
export const islandShowcaseQuery = (variant: IslandVariant) =>
  ({ page: 1, pageSize: variant.count, sort: 'price-asc' }) as const;
export const islandApiDelayMs = 0;

let workSink = 0;
/** Deterministic synchronous work; the result is accumulated so that it cannot be optimized away. */
export function runWorkUnits(units: number): number {
  let x = 0x9e3779b9 | 0;
  for (let i = 0; i < units * 1000; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
  }
  workSink = (workSink + x) | 0;
  return x >>> 0;
}

export const FAVORITES_STORAGE_KEY = 'nir3-favorites-v1';

export function parseStoredFavorites(raw: string | null): number[] {
  try {
    const value: unknown = raw === null ? [] : JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is number => Number.isInteger(item) && item > 0)
      : [];
  } catch {
    return [];
  }
}

export function toggleFavorite(favorites: number[], productId: number): number[] {
  return favorites.includes(productId)
    ? favorites.filter((item) => item !== productId)
    : [...favorites, productId].sort((left, right) => left - right);
}
