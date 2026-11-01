<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from '$app/env';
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
  // renders in the browser, so it is part of hydration, never of SSR.
  let { productId, workUnits }: Props = $props();
  // svelte-ignore state_referenced_locally
  if (browser) runWorkUnits(workUnits);
  let favorites = $state<number[] | null>(null);
  const active = $derived(favorites?.includes(productId) ?? false);

  onMount(() => {
    favorites = parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY));
    performance.mark('nir3:island-ready', { detail: productId });
  });
  function toggle() {
    const next = toggleFavorite(
      parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY)),
      productId,
    );
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    favorites = next;
  }
</script>

<button
  type="button"
  class="island-action"
  data-testid="island-action"
  data-ready={favorites !== null}
  aria-pressed={active}
  disabled={favorites === null}
  onclick={toggle}
>
  {active ? 'В избранном' : 'В избранное'}
</button>
