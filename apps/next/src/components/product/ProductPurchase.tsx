'use client';

import { useEffect, useReducer, useState } from 'react';
import type { ProductDetail } from '@nir3/benchmark-shared/api/types';
import {
  CART_STORAGE_KEY,
  cartReducer,
  clampCartToStock,
  parseStoredCart,
} from '@nir3/benchmark-shared/cart';
import { formatRubles } from '@nir3/benchmark-shared/money';

type Variant = ProductDetail['variants'][number];
interface Props {
  variants: Variant[];
  productType: ProductDetail['showcase']['productType'];
}

export default function ProductPurchase({ variants, productType }: Props) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id ?? '');
  const [cart, dispatch] = useReducer(cartReducer, []);
  const [mounted, setMounted] = useState(false);
  const variant = variants.find((item) => item.id === selectedId) ?? variants[0];

  useEffect(() => {
    const stock = new Map(variants.map((item) => [item.id, item.stock]));
    dispatch({
      type: 'replace',
      items: clampCartToStock(parseStoredCart(localStorage.getItem(CART_STORAGE_KEY)), stock),
    });
    setMounted(true);
  }, []);
  useEffect(() => {
    if (mounted) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart, mounted]);
  if (!variant) return null;

  const storedQuantity = cart.find((item) => item.variantId === variant.id)?.quantity ?? 0;
  const quantity = Math.min(storedQuantity, variant.stock);
  const setQuantity = (next: number) =>
    dispatch({ type: 'set', variantId: variant.id, quantity: next, stock: variant.stock });
  const selectVariant = (item: Variant) => {
    setSelectedId(item.id);
    window.dispatchEvent(new CustomEvent('nir3:variant-image', { detail: item.image }));
  };
  const unit = productType === 'piece' ? '/ шт' : '/ л';

  return (
    <section
      className="purchase-panel"
      data-testid="purchase-island"
      data-ready={mounted}
      aria-label="Покупка товара"
    >
      <p className="purchase-panel__price" data-testid="variant-price">
        {formatRubles(variant.price.amountMinor)} <span>{unit}</span>
      </p>
      <p className="purchase-panel__sku">
        Артикул: <strong data-testid="variant-sku">{variant.sku}</strong>
      </p>
      <p className="purchase-panel__stock" data-testid="variant-stock">
        {variant.stock > 0 ? `В наличии: ${variant.stock}` : 'Нет в наличии'}
      </p>
      <fieldset className="purchase-panel__variants">
        <legend>
          Объём: <strong>{variant.label}</strong>
        </legend>
        <div>
          {variants.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === variant.id ? 'is-active' : ''}
              aria-pressed={item.id === variant.id}
              onClick={() => selectVariant(item)}
              data-testid="variant-option"
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="purchase-panel__actions">
        {quantity === 0 ? (
          <button
            type="button"
            className="purchase-panel__add"
            disabled={variant.stock === 0}
            onClick={() => setQuantity(1)}
          >
            {variant.stock === 0 ? 'Нет в наличии' : 'Добавить в корзину'}
          </button>
        ) : (
          <div className="purchase-panel__counter" aria-label="Количество товара">
            <button
              type="button"
              aria-label="Уменьшить количество"
              onClick={() => setQuantity(quantity - 1)}
            >
              −
            </button>
            <output aria-live="polite" data-testid="cart-quantity">
              {quantity}
            </output>
            <button
              type="button"
              aria-label="Увеличить количество"
              disabled={quantity >= variant.stock}
              onClick={() => setQuantity(quantity + 1)}
            >
              +
            </button>
          </div>
        )}
      </div>
      <p className="purchase-panel__local-note">Корзина хранится только в этом браузере</p>
    </section>
  );
}
