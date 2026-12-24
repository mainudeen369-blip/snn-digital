import type { Order, StoreConfig } from "./schema";

/** What the admin screen had loaded before its edits. */
export type AdminSaveBase = {
  orders: Order[];
  stock: Record<string, number>;
};

/**
 * Customers keep ordering while the admin page is open, so only the admin's
 * actual edits are applied on top of the latest data.
 */
export function mergeAdminSave(
  current: StoreConfig,
  incoming: StoreConfig,
  base?: AdminSaveBase,
): StoreConfig {
  if (!base) return { ...incoming, orders: current.orders };

  const loaded = new Map(base.orders.map((order) => [order.id, JSON.stringify(order)]));
  const edited = new Map(incoming.orders.map((order) => [order.id, order]));
  const existing = new Set(current.orders.map((order) => order.id));

  const added = incoming.orders.filter(
    (order) => !loaded.has(order.id) && !existing.has(order.id),
  );
  const kept = current.orders
    .filter((order) => !(loaded.has(order.id) && !edited.has(order.id)))
    .map((order) => {
      const next = edited.get(order.id);
      const before = loaded.get(order.id);
      if (!next || !before) return order;
      // Compare after the same schema round trip so key order cannot differ.
      return JSON.stringify(next) === before ? order : next;
    });

  const liveStock = new Map(current.products.map((product) => [product.id, product.stock]));
  const products = incoming.products.map((product) => {
    const live = liveStock.get(product.id);
    const untouched = base.stock[product.id] === product.stock;
    return live !== undefined && untouched ? { ...product, stock: live } : product;
  });

  return { ...incoming, products, orders: [...added, ...kept] };
}
