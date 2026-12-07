"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { calculateShipping } from "@/lib/format";

export type CartKind = "blindbox" | "used";

export interface CartEntry {
  key: string;
  kind: CartKind;
  id: string; // skuId for blindbox, productId for used
  productId: string;
  title: string;
  variantLabel?: string;
  priceMinor: number;
  quantity: number;
  maxStock: number;
  image: string;
}

interface CartContextValue {
  items: CartEntry[];
  drawerOpen: boolean;
  announcement: string;
  totalCount: number;
  subtotal: number;
  shippingMinor: number;
  grandTotal: number;
  hasMixedKinds: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (entry: Omit<CartEntry, "key" | "quantity">, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearKind: (kind?: CartKind) => void;
}

const STORAGE_KEY = "h2h_personal_cart_v1";
const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartEntry[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addItem = useCallback(
    (entry: Omit<CartEntry, "key" | "quantity">, quantity = 1) => {
      const key = `${entry.kind}:${entry.id}`;
      setItems((prev) => {
        const existing = prev.find((item) => item.key === key);
        const cap = Math.max(1, entry.maxStock);
        const next = existing
          ? prev.map((item) =>
              item.key === key
                ? { ...item, quantity: Math.min(cap, item.quantity + quantity) }
                : item
            )
          : [...prev, { ...entry, key, quantity: Math.min(cap, quantity) }];
        const count = next.reduce((acc, row) => acc + row.quantity, 0);
        setAnnouncement(`Đã thêm ${entry.title}. Giỏ hàng hiện có ${count} sản phẩm.`);
        return next;
      });
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((item) => item.key !== key)
          : prev.map((item) =>
              item.key === key
                ? { ...item, quantity: Math.min(Math.max(1, item.maxStock), quantity) }
                : item
            );
      const count = next.reduce((acc, row) => acc + row.quantity, 0);
      setAnnouncement(`Giỏ hàng hiện có ${count} sản phẩm.`);
      return next;
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.key !== key);
      const count = next.reduce((acc, row) => acc + row.quantity, 0);
      setAnnouncement(`Đã xóa sản phẩm. Giỏ hàng còn ${count} sản phẩm.`);
      return next;
    });
  }, []);

  const clearKind = useCallback((kind?: CartKind) => {
    setItems((prev) => (kind ? prev.filter((item) => item.kind !== kind) : []));
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );
  const blindboxSubtotal = useMemo(
    () =>
      items
        .filter((item) => item.kind === "blindbox")
        .reduce((sum, item) => sum + item.priceMinor * item.quantity, 0),
    [items]
  );
  const usedSubtotal = useMemo(
    () =>
      items
        .filter((item) => item.kind === "used")
        .reduce((sum, item) => sum + item.priceMinor * item.quantity, 0),
    [items]
  );
  const subtotal = blindboxSubtotal + usedSubtotal;
  const hasMixedKinds = blindboxSubtotal > 0 && usedSubtotal > 0;
  const shippingMinor = useMemo(
    () => calculateShipping(blindboxSubtotal) + calculateShipping(usedSubtotal),
    [blindboxSubtotal, usedSubtotal]
  );
  const grandTotal = subtotal + shippingMinor;

  const value = useMemo(
    () => ({
      items,
      drawerOpen,
      announcement,
      totalCount,
      subtotal,
      shippingMinor,
      grandTotal,
      hasMixedKinds,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearKind,
    }),
    [
      items,
      drawerOpen,
      announcement,
      totalCount,
      subtotal,
      shippingMinor,
      grandTotal,
      hasMixedKinds,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearKind,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </CartContext.Provider>
  );
}
