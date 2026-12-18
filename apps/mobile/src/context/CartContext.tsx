import React, { createContext, useContext, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import type { Product } from '../types';

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: CartEntry[];
  totalCount: number;
  subtotal: number;
  referralDiscount: number;
  appliedReferral: string;
  totalAmount: number;
  addToCart: (product: Product, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  applyReferralCode: (code: string) => boolean;
  clearCart: () => void;
  getUnitPrice: (product: Product) => number;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  totalCount: 0,
  subtotal: 0,
  referralDiscount: 0,
  appliedReferral: '',
  totalAmount: 0,
  addToCart: () => {},
  updateQty: () => {},
  removeFromCart: () => {},
  applyReferralCode: () => false,
  clearCart: () => {},
  getUnitPrice: (p) => p.price,
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isApprovedDealer } = useAuth();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [appliedReferral, setAppliedReferral] = useState('');

  const getUnitPrice = (product: Product) =>
    isApprovedDealer ? product.wholesalePrice : product.price;

  const addToCart = (product: Product, qty?: number) => {
    const initialQty = qty ?? (isApprovedDealer ? product.minBulkQty : 1);
    setItems((prev) => {
      const existing = prev.find((e) => e.product.id === product.id);
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id
            ? { ...e, quantity: e.quantity + (qty ?? 1) }
            : e
        );
      }
      return [...prev, { product, quantity: initialQty }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    setItems((prev) =>
      prev
        .map((e) => {
          if (e.product.id !== productId) return e;
          const minQty = isApprovedDealer ? e.product.minBulkQty : 1;
          if (qty < minQty && qty > 0 && isApprovedDealer) {
            return { ...e, quantity: minQty };
          }
          return { ...e, quantity: qty };
        })
        .filter((e) => e.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((e) => e.product.id !== productId));
  };

  const applyReferralCode = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length >= 5) {
      setAppliedReferral(trimmed);
      return true;
    }
    return false;
  };

  const clearCart = () => {
    setItems([]);
    setAppliedReferral('');
  };

  const totalCount = useMemo(
    () => items.reduce((sum, e) => sum + e.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, e) => sum + getUnitPrice(e.product) * e.quantity, 0),
    [items, isApprovedDealer]
  );

  const referralDiscount = appliedReferral && subtotal > 500 ? 250 : 0;
  const totalAmount = Math.max(0, subtotal - referralDiscount);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        referralDiscount,
        appliedReferral,
        totalAmount,
        addToCart,
        updateQty,
        removeFromCart,
        applyReferralCode,
        clearCart,
        getUnitPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
