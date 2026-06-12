import { listProducts } from "../services/products";
import { createCheckout } from "../billing/checkout";

export function getProducts() {
  return listProducts();
}

export function checkout(plan: string) {
  return createCheckout(plan);
}
