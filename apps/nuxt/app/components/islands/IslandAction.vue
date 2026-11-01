<script setup lang="ts">
import {
  FAVORITES_STORAGE_KEY,
  parseStoredFavorites,
  runWorkUnits,
  toggleFavorite,
} from '@nir3/benchmark-shared/islands';

// One interactive zone of the islands series. The controlled work runs once while the zone
// renders in the browser, so it is part of hydration, never of SSR.
const { productId, workUnits } = defineProps<{ productId: number; workUnits: number }>();
if (import.meta.client) runWorkUnits(workUnits);
const favorites = ref<number[] | null>(null);
const active = computed(() => favorites.value?.includes(productId) ?? false);

onMounted(() => {
  favorites.value = parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY));
  performance.mark('nir3:island-ready', { detail: productId });
});
function toggle() {
  const next = toggleFavorite(
    parseStoredFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY)),
    productId,
  );
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  favorites.value = next;
}
</script>

<template>
  <button
    type="button"
    class="island-action"
    data-testid="island-action"
    :data-ready="favorites !== null"
    :aria-pressed="active"
    :disabled="favorites === null"
    @click="toggle"
  >
    {{ active ? 'В избранном' : 'В избранное' }}
  </button>
</template>
