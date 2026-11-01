<script setup lang="ts">
import type { ProductDetail } from '@nir3/benchmark-shared/api/types';
import {
  CART_STORAGE_KEY,
  cartReducer,
  clampCartToStock,
  parseStoredCart,
  type CartAction,
  type CartItem,
} from '@nir3/benchmark-shared/cart';
import { formatRubles } from '@nir3/benchmark-shared/money';

type Variant = ProductDetail['variants'][number];

// Nuxt remounts the page for every product, so the initial variants are final.
const { variants, productType } = defineProps<{
  variants: Variant[];
  productType: ProductDetail['showcase']['productType'];
}>();
const selectedId = ref(variants[0]?.id ?? '');
const cart = shallowRef<CartItem[]>([]);
const mounted = ref(false);
const variant = computed(
  () => variants.find((item) => item.id === selectedId.value) ?? variants[0],
);
const dispatch = (action: CartAction) => (cart.value = cartReducer(cart.value, action));

onMounted(() => {
  const stock = new Map(variants.map((item) => [item.id, item.stock]));
  dispatch({
    type: 'replace',
    items: clampCartToStock(parseStoredCart(localStorage.getItem(CART_STORAGE_KEY)), stock),
  });
  mounted.value = true;
});
watch([cart, mounted], () => {
  if (mounted.value) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart.value));
});

const quantity = computed(() => {
  const current = variant.value;
  if (!current) return 0;
  const stored = cart.value.find((item) => item.variantId === current.id)?.quantity ?? 0;
  return Math.min(stored, current.stock);
});
const setQuantity = (current: Variant, next: number) =>
  dispatch({ type: 'set', variantId: current.id, quantity: next, stock: current.stock });
function selectVariant(item: Variant) {
  selectedId.value = item.id;
  window.dispatchEvent(new CustomEvent('nir3:variant-image', { detail: item.image }));
}
const unit = computed(() => (productType === 'piece' ? '/ шт' : '/ л'));
</script>

<template>
  <section
    v-if="variant"
    class="purchase-panel"
    data-testid="purchase-island"
    :data-ready="mounted"
    aria-label="Покупка товара"
  >
    <p class="purchase-panel__price" data-testid="variant-price">
      {{ formatRubles(variant.price.amountMinor) }} <span>{{ unit }}</span>
    </p>
    <p class="purchase-panel__sku">
      Артикул: <strong data-testid="variant-sku">{{ variant.sku }}</strong>
    </p>
    <p class="purchase-panel__stock" data-testid="variant-stock">
      {{ variant.stock > 0 ? `В наличии: ${variant.stock}` : 'Нет в наличии' }}
    </p>
    <fieldset class="purchase-panel__variants">
      <legend>
        Объём: <strong>{{ variant.label }}</strong>
      </legend>
      <div>
        <button
          v-for="item in variants"
          :key="item.id"
          type="button"
          :class="item.id === variant.id ? 'is-active' : ''"
          :aria-pressed="item.id === variant.id"
          data-testid="variant-option"
          @click="selectVariant(item)"
        >
          {{ item.label }}
        </button>
      </div>
    </fieldset>
    <div class="purchase-panel__actions">
      <button
        v-if="quantity === 0"
        type="button"
        class="purchase-panel__add"
        :disabled="variant.stock === 0"
        @click="setQuantity(variant, 1)"
      >
        {{ variant.stock === 0 ? 'Нет в наличии' : 'Добавить в корзину' }}
      </button>
      <div v-else class="purchase-panel__counter" aria-label="Количество товара">
        <button
          type="button"
          aria-label="Уменьшить количество"
          @click="setQuantity(variant, quantity - 1)"
        >
          −
        </button>
        <output aria-live="polite" data-testid="cart-quantity">{{ quantity }}</output>
        <button
          type="button"
          aria-label="Увеличить количество"
          :disabled="quantity >= variant.stock"
          @click="setQuantity(variant, quantity + 1)"
        >
          +
        </button>
      </div>
    </div>
    <p class="purchase-panel__local-note">Корзина хранится только в этом браузере</p>
  </section>
</template>
