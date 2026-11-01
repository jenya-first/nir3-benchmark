<script lang="ts">
  import { onMount } from 'svelte';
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
  interface Props {
    variants: Variant[];
    productType: ProductDetail['showcase']['productType'];
  }

  // The page remounts the panel for every product, so the initial variants are final.
  let { variants, productType }: Props = $props();
  // svelte-ignore state_referenced_locally
  let selectedId = $state(variants[0]?.id ?? '');
  let cart = $state.raw<CartItem[]>([]);
  let mounted = $state(false);
  const variant = $derived(variants.find((item) => item.id === selectedId) ?? variants[0]);
  const dispatch = (action: CartAction) => (cart = cartReducer(cart, action));

  onMount(() => {
    const stock = new Map(variants.map((item) => [item.id, item.stock]));
    dispatch({
      type: 'replace',
      items: clampCartToStock(parseStoredCart(localStorage.getItem(CART_STORAGE_KEY)), stock),
    });
    mounted = true;
  });
  $effect(() => {
    if (mounted) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  });

  const quantity = $derived(
    variant
      ? Math.min(cart.find((item) => item.variantId === variant.id)?.quantity ?? 0, variant.stock)
      : 0,
  );
  const setQuantity = (current: Variant, next: number) =>
    dispatch({ type: 'set', variantId: current.id, quantity: next, stock: current.stock });
  const selectVariant = (item: Variant) => {
    selectedId = item.id;
    window.dispatchEvent(new CustomEvent('nir3:variant-image', { detail: item.image }));
  };
  const unit = $derived(productType === 'piece' ? '/ шт' : '/ л');
</script>

{#if variant}
  <section
    class="purchase-panel"
    data-testid="purchase-island"
    data-ready={mounted}
    aria-label="Покупка товара"
  >
    <p class="purchase-panel__price" data-testid="variant-price">
      {formatRubles(variant.price.amountMinor)} <span>{unit}</span>
    </p>
    <p class="purchase-panel__sku">
      Артикул: <strong data-testid="variant-sku">{variant.sku}</strong>
    </p>
    <p class="purchase-panel__stock" data-testid="variant-stock">
      {variant.stock > 0 ? `В наличии: ${variant.stock}` : 'Нет в наличии'}
    </p>
    <fieldset class="purchase-panel__variants">
      <legend>Объём: <strong>{variant.label}</strong></legend>
      <div>
        {#each variants as item (item.id)}
          <button
            type="button"
            class={item.id === variant.id ? 'is-active' : ''}
            aria-pressed={item.id === variant.id}
            onclick={() => selectVariant(item)}
            data-testid="variant-option"
          >
            {item.label}
          </button>
        {/each}
      </div>
    </fieldset>
    <div class="purchase-panel__actions">
      {#if quantity === 0}
        <button
          type="button"
          class="purchase-panel__add"
          disabled={variant.stock === 0}
          onclick={() => setQuantity(variant, 1)}
        >
          {variant.stock === 0 ? 'Нет в наличии' : 'Добавить в корзину'}
        </button>
      {:else}
        <div class="purchase-panel__counter" aria-label="Количество товара">
          <button
            type="button"
            aria-label="Уменьшить количество"
            onclick={() => setQuantity(variant, quantity - 1)}
          >
            −
          </button>
          <output aria-live="polite" data-testid="cart-quantity">{quantity}</output>
          <button
            type="button"
            aria-label="Увеличить количество"
            disabled={quantity >= variant.stock}
            onclick={() => setQuantity(variant, quantity + 1)}
          >
            +
          </button>
        </div>
      {/if}
    </div>
    <p class="purchase-panel__local-note">Корзина хранится только в этом браузере</p>
  </section>
{/if}
