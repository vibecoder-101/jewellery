// An adapter can deliver a refund before its receipt or fulfilment change.
// Persist it and apply it once both prerequisites exist, in the same transaction.
export function reconcile(order) {
  if (!order.pendingEvents?.length) return;
  order.payments ??= [];
  for (const type of ['received', 'deposit', 'refund']) {
    const event = order.pendingEvents.find((e) => e.type === type);
    if (!event) continue;
    if (
      type !== 'received' &&
      (!order.payments.some((e) => e.type === 'received') ||
        order.status !== (type === 'deposit' ? 'completed' : 'cancelled'))
    )
      continue;
    order.payments.push({
      ...event,
      method: 'adapter',
      recordedAt: new Date().toISOString(),
    });
    order.pendingEvents = order.pendingEvents.filter((e) => e !== event);
  }
}
