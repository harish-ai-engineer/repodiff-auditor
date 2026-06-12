export function enqueueReceipt(plan: string) {
  return { queue: "receipts", plan };
}
