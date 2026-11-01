'use client';

import { useEffect, useState } from 'react';
import {
  FAVORITES_STORAGE_KEY,
  parseStoredFavorites,
  runWorkUnits,
  toggleFavorite,
} from '@nir3/benchmark-shared/islands';

interface Props {
  productId: number;
  workUnits: number;
}

// One interactive zone of the islands series. The controlled work runs once while the zone
// renders in the browser, so it is part of hydration or client rendering, never of SSR.
export default function IslandAction({ productId, workUnits }: Props) {
  useState(() => (typeof window === 'undefined' ? 0 : runWorkUnits(workUnits)));
  const [favorites, setFavorites] = useState<number[] | null>(null);
  useEffect(() => {
    setFavorites(parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY)));
    performance.mark('nir3:island-ready', { detail: productId });
  }, []);
  const active = favorites?.includes(productId) ?? false;
  const toggle = () => {
    const stored = parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY));
    const next = toggleFavorite(stored, productId);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    setFavorites(next);
  };
  return (
    <button
      type="button"
      className="island-action"
      data-testid="island-action"
      data-ready={favorites !== null}
      aria-pressed={active}
      disabled={favorites === null}
      onClick={toggle}
    >
      {active ? 'В избранном' : 'В избранное'}
    </button>
  );
}
