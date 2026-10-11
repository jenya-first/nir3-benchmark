export const CART_STORAGE_KEY = 'nir3-cart-v1';

export interface CartItem {
  variantId: string;
  quantity: number;
}
export type CartAction =
  | { type: 'replace'; items: CartItem[] }
  | { type: 'set'; variantId: string; quantity: number; stock: number };

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  if (action.type === 'replace') return sanitizeCart(action.items);
  const quantity = Math.max(
    0,
    Math.min(Math.trunc(action.quantity), Math.max(0, Math.trunc(action.stock))),
  );
  const remaining = state.filter((item) => item.variantId !== action.variantId);
  return quantity === 0 ? remaining : [...remaining, { variantId: action.variantId, quantity }];
}

export function parseStoredCart(value: string | null): CartItem[] {
  if (value === null) return [];
  try {
    return sanitizeCart(JSON.parse(value));
  } catch {
    return [];
  }
}

export function clampCartToStock(
  items: CartItem[],
  stockByVariant: ReadonlyMap<string, number>,
): CartItem[] {
  return sanitizeCart(items).flatMap((item) => {
    const stock = stockByVariant.get(item.variantId);
    if (stock === undefined) return [item];
    const quantity = Math.min(item.quantity, Math.max(0, Math.trunc(stock)));
    return quantity > 0 ? [{ variantId: item.variantId, quantity }] : [];
  });
}

function sanitizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const result: CartItem[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const { variantId, quantity } = item as Partial<CartItem>;
    if (
      typeof variantId !== 'string' ||
      variantId.length === 0 ||
      !Number.isInteger(quantity) ||
      Number(quantity) <= 0
    )
      continue;
    const existing = result.find((entry) => entry.variantId === variantId);
    if (existing) existing.quantity = Number(quantity);
    else result.push({ variantId, quantity: Number(quantity) });
  }
  return result;
}
