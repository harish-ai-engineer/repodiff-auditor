import { listProducts } from "../services/products";

export function getProducts() {
  return listProducts();
}
