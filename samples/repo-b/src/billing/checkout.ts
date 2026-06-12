import { enqueueReceipt } from "../queues/receipts";

export function createCheckout(plan: string) {
  enqueueReceipt(plan);
  return { plan, status: "pending" };
}
