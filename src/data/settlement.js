// Convert each quoted line once so the checkout and both stores agree in minor units.
export function orderAmounts(items) {
  const fees = items.reduce((sum, item) => sum + Math.round(item.fee * 100), 0);
  const deposit = items.reduce(
    (sum, item) => sum + Math.round(item.deposit * 100),
    0,
  );
  return {
    currency: items[0]?.currency ?? 'DKK',
    fees,
    deposit,
    total: fees + deposit,
  };
}

export function settlement(order) {
  const amounts = orderAmounts(order.items);
  const events = order.payments || [];
  const paid = events.some((e) => e.type === 'received');
  const cancelled = order.status === 'cancelled';
  const returned = events.some((e) => e.type === 'deposit');
  const refunded = events.some((e) => e.type === 'refund');
  const held = paid && !returned && !refunded ? amounts.deposit : 0;
  let action = null;
  let label = 'Unpaid';
  if (cancelled) {
    label = refunded ? 'Refunded' : paid ? 'Refund due' : 'No payment recorded';
    if (paid && !refunded) action = 'refund';
  } else if (!paid) action = 'received';
  else if (returned) label = 'Deposit returned';
  else if (held && order.status === 'completed') {
    label = 'Deposit due back';
    action = 'deposit';
  } else label = held ? 'Paid · Deposit held' : 'Paid';
  return {
    ...amounts,
    held,
    action,
    label,
    paid,
    refunded,
    amount: action === 'deposit' ? held : action ? amounts.total : 0,
  };
}
