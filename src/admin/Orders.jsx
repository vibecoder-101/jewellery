import { useState } from 'react';
import {
  Copy,
  Download,
  ShoppingBag,
  ArrowRight,
  Truck,
  Users,
} from 'lucide-react';
import { settlement } from '../data/settlement';
import {
  formatMoney,
  getRentalWindow,
  today,
  cardPhoto,
} from '../data/catalog';
import OrderPayment from '../components/OrderPayment';
import {
  contactKey,
  placed,
  matches,
  totals,
  exportCsv,
  dayLabel,
} from './operations';

const stages = {
  arranging: 'Arranging delivery',
  pickup: 'Ready for pickup',
  shipped: 'Shipped',
  delivered: 'Delivered',
};
function Fulfillment({ order, busy, run }) {
  const f = order.fulfillment;
  const [stage, select] = useState(f?.stage || 'arranging');
  return (
    <details className="ops-delivery">
      <summary>
        <Truck size={15} />
        {f ? stages[f.stage] : 'Delivery & private notes'}
        {f?.tracking && ' · ' + f.tracking}
      </summary>
      <form
        className="ops-tools"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (
            await run('fulfillment', {
              id: order.id,
              stage,
              ...Object.fromEntries(new FormData(form)),
            })
          )
            form.closest('details').open = false;
        }}
      >
        <label>
          Delivery status
          <select value={stage} onChange={(e) => select(e.target.value)}>
            {Object.entries(stages).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {['shipped', 'delivered'].includes(stage) && (
          <label>
            Tracking number
            <input name="tracking" defaultValue={f?.tracking} maxLength={120} />
          </label>
        )}
        <label>
          Private note
          <input
            name="note"
            defaultValue={f?.note}
            maxLength={800}
            placeholder="For the shop team only"
          />
        </label>
        <button
          className="adm-btn"
          disabled={busy || order.status === 'cancelled'}
        >
          Save delivery
        </button>
      </form>
    </details>
  );
}

export function Customers({ store, openOrders }) {
  const [q, search] = useState('');
  const { settings, orders } = store;
  const contacts = new Map();
  for (const order of orders) {
    const key = contactKey(order);
    if (!contacts.has(key)) contacts.set(key, []);
    contacts.get(key).push(order);
  }
  const groups = Array.from(contacts.values()).filter((group) =>
    group.some((o) => matches(q, o.customer, o.contact, o.id)),
  );
  return (
    <section className="adm-card">
      <div className="ops-tools">
        <input
          type="search"
          aria-label="Search customers"
          placeholder="Name, contact or order reference"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <span>{groups.length} customers with orders</span>
      </div>
      {groups.map((group) => {
        const [o] = group;
        return (
          <button
            key={contactKey(o)}
            className="ops-row ops-customer"
            onClick={() => openOrders({ customer: contactKey(o) })}
          >
            <i>{o.customer[0]}</i>
            <span>
              <b>{o.customer}</b>
              <small>{o.contact}</small>
            </span>
            <span>
              {group.length} {group.length === 1 ? 'order' : 'orders'}
              <small>
                Last ·{' '}
                {dayLabel(placed(o, settings.timeZone), {
                  dateStyle: 'medium',
                })}
              </small>
            </span>
            <span>
              {totals(
                group,
                (s, order) =>
                  s.paid && order.status !== 'cancelled' ? s.fees : 0,
                settings.currency,
              )}
              <small>Paid fees & sales</small>
            </span>
            <ArrowRight size={16} />
          </button>
        );
      })}
      {!groups.length && (
        <div className="adm-empty">
          <Users size={25} />
          <h3>
            {orders.length ? 'No matching customers' : 'No customers yet'}
          </h3>
          <p>Customer histories appear here after the first order.</p>
        </div>
      )}
    </section>
  );
}

const filters = {
  all: 'All payments',
  unpaid: 'Unpaid',
  paid: 'Paid',
  held: 'Deposit held',
  refund: 'Refund or deposit due',
  refunded: 'Refunded',
  returned: 'Deposit returned',
};
const moneyFilter = {
  unpaid: (s) => s.action === 'received',
  paid: (s) => s.paid && !s.refunded,
  held: (s) => s.held > 0,
  refund: (s) => ['refund', 'deposit'].includes(s.action),
  refunded: (s) => s.refunded,
  returned: (s) => s.label === 'Deposit returned',
};
const actions = [
  ['confirmed', 'Confirm'],
  ['completed', 'Complete'],
  ['cancelled', 'Cancel order'],
];
export default function Orders({
  store,
  initial,
  payments,
  busy,
  run,
  setStatus,
}) {
  const { orders, settings, products } = store;
  const [q, search] = useState(initial.q || '');
  const [status, filter] = useState(initial.status || 'all');
  const [balance, setBalance] = useState(initial.balance || 'all');
  const [type, choose] = useState(initial.type || 'all');
  const [customer, select] = useState(initial.customer);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [channel, setChannel] = useState('');
  const now = today(settings.timeZone);
  const scope = orders.filter((o) => {
    const when = placed(o, settings.timeZone);
    if (
      (from && when < from) ||
      (to && when > to) ||
      (customer && customer !== contactKey(o))
    )
      return false;
    if (channel && !o.payments?.some((e) => e.channel === channel))
      return false;
    if (type === 'overdue') {
      if (
        !['pending', 'confirmed'].includes(o.status) ||
        !o.items.some(
          (l) =>
            l.mode === 'rent' &&
            getRentalWindow(l.date, l.days).returnDate < now,
        )
      )
        return false;
    } else if (type !== 'all' && !o.items.some((l) => l.mode === type))
      return false;
    if (balance !== 'all' && !moneyFilter[balance](settlement(o))) return false;
    return matches(
      q,
      o.id,
      o.customer,
      o.contact,
      o.paymentPreference,
      ...o.items.flatMap((l) => l.names),
      o.fulfillment?.tracking,
      ...(o.payments || []).flatMap((e) => [
        e.reference,
        e.paymentId,
        e.channel,
      ]),
    );
  });
  const list = scope.filter((o) => status === 'all' || o.status === status);
  const total = (fn) => totals(list, fn, settings.currency);
  function clear() {
    filter('all');
    setBalance('all');
    search('');
    choose('all');
    select('');
    setFrom('');
    setTo('');
    setChannel('');
  }
  function download() {
    exportCsv(payments ? 'payment-summary' : 'orders', [
      [
        'Order',
        'Order date',
        'Status',
        'Customer',
        'Products',
        'Currency',
        'Fees',
        'Deposit',
        'Total',
        'Payment status',
        'Preference',
        'Recorded transactions',
        'Delivery',
        'Tracking',
      ],
      ...list.map((o) => {
        const s = settlement(o);
        return [
          o.id,
          placed(o, settings.timeZone),
          o.status,
          o.customer,
          o.items.flatMap((l) => l.names).join(' + '),
          s.currency,
          s.fees / 100,
          s.deposit / 100,
          s.total / 100,
          s.label,
          o.paymentPreference,
          (o.payments || [])
            .map((e) =>
              [
                e.type,
                e.amount / 100,
                e.channel || e.method,
                e.reference || e.paymentId,
                e.recordedAt,
              ].join(' '),
            )
            .join(' | '),
          o.fulfillment?.stage,
          o.fulfillment?.tracking,
        ];
      }),
    ]);
  }
  return (
    <>
      <section className="adm-card">
        <div className="ops-tools">
          <input
            type="search"
            aria-label="Search orders"
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder="Customer, piece or reference"
          />
          <select
            aria-label="Payment filter"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
          >
            {Object.entries(filters).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Order type"
            value={type}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="all">All types</option>
            <option value="rent">Rentals</option>
            <option value="buy">Sales</option>
            <option value="overdue">Overdue returns</option>
          </select>
          <button
            className="adm-btn"
            disabled={!list.length}
            onClick={download}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button className="ops-link" onClick={clear}>
            Reset
          </button>
          {customer && (
            <button className="adm-btn" onClick={() => select('')}>
              {orders.find((o) => contactKey(o) === customer)?.customer} ×
            </button>
          )}
        </div>
        {payments && (
          <div className="ops-tools">
            <label>
              Ordered from
              <input
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={to}
                min={from}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <select
              aria-label="Recorded method"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
            >
              <option value="">All recorded methods</option>
              {['PayPal', 'PhonePe', 'Cash', 'Bank transfer', 'Other'].map(
                (m) => (
                  <option key={m}>{m}</option>
                ),
              )}
            </select>
          </div>
        )}
        {!payments && (
          <div className="ops-tools">
            <div className="adm-pills" aria-label="Order status filter">
              {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(
                (s) => (
                  <button
                    key={s}
                    className="adm-pill"
                    aria-pressed={status === s}
                    onClick={() => filter(s)}
                  >
                    {s[0].toUpperCase() + s.slice(1)} (
                    {scope.filter((o) => s === 'all' || o.status === s).length})
                  </button>
                ),
              )}
            </div>
          </div>
        )}
        <div className="ops-tools ops-info">
          {payments
            ? 'Record only payments and refunds already made outside the website. Preferences are customer requests.'
            : 'Pending orders reserve stock. Complete rentals only after all pieces are returned.'}
        </div>
      </section>
      {payments && (
        <section className="ops-stats ops-money">
          {[
            [
              'Paid sales & fees',
              total((s, o) =>
                s.paid && o.status !== 'cancelled' ? s.fees : 0,
              ),
            ],
            ['Unpaid', total((s) => (s.action === 'received' ? s.total : 0))],
            ['Deposits held', total((s) => s.held)],
            ['Due back', total((s) => (moneyFilter.refund(s) ? s.amount : 0))],
          ].map(([title, n]) => (
            <div key={title}>
              <span>{title}</span>
              <strong>{n}</strong>
            </div>
          ))}
        </section>
      )}
      {!list.length && (
        <div className="adm-empty adm-card">
          <ShoppingBag size={24} />
          <h3>{orders.length ? 'No matching orders' : 'No orders yet'}</h3>
          {orders.length > 0 && (
            <button className="ops-link" onClick={clear}>
              Show all orders
            </button>
          )}
        </div>
      )}
      {list.map((o) => {
        const s = settlement(o);
        const format = (value) => formatMoney(value, s.currency);
        return (
          <article key={o.id} className="adm-card adm-order">
            <div className="adm-order-head">
              <div>
                <span className={'adm-badge is-' + o.status}>{o.status}</span>
                <h3>{o.customer}</h3>
                <div className="adm-order-sub">
                  <span>{o.contact}</span>
                  <span>
                    {dayLabel(placed(o, settings.timeZone), {
                      dateStyle: 'medium',
                    })}
                  </span>
                  <button
                    className="adm-sku ops-link"
                    title="Copy order reference"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(o.id);
                        setStatus('Copied order reference.');
                      } catch {
                        setStatus(o.id);
                      }
                    }}
                  >
                    {o.id.slice(0, 8)}… <Copy size={12} />
                  </button>
                  {o.paymentPreference && (
                    <span>Prefers {o.paymentPreference}</span>
                  )}
                </div>
              </div>
              <div className="adm-order-total">
                Total <strong>{format(s.total / 100)}</strong>
              </div>
            </div>
            {!payments && (
              <div className="adm-order-lines">
                {o.items.map((line, i) => {
                  const p = products.find((p) => p.id === line.id);
                  return (
                    <div className="adm-order-line" key={i}>
                      <div className="ops-piece">
                        {p && (
                          <img
                            src={cardPhoto(
                              line.set ? p.setPhotos?.[0] || p.image : p.image,
                            )}
                            alt=""
                          />
                        )}
                        <span>
                          {line.names.join(' + ')}
                          <small>
                            {line.mode === 'buy'
                              ? 'Sale'
                              : dayLabel(line.date, { dateStyle: 'medium' }) +
                                ' · Return ' +
                                dayLabel(
                                  getRentalWindow(line.date, line.days)
                                    .returnDate,
                                  { dateStyle: 'medium' },
                                )}
                          </small>
                        </span>
                      </div>
                      <span>
                        {format(line.fee)}
                        {line.deposit > 0 &&
                          ' + deposit ' + format(line.deposit)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <OrderPayment
              key={s.action || 'history'}
              order={o}
              busy={busy}
              onRecord={run}
              timeZone={settings.timeZone}
            />
            {!payments && (
              <>
                <Fulfillment order={o} busy={busy} run={run} />
                {['pending', 'confirmed'].includes(o.status) && (
                  <div className="adm-order-actions">
                    {actions
                      .filter(([value]) => value !== o.status)
                      .map(([value, label]) => (
                        <button
                          key={value}
                          disabled={busy}
                          className={
                            'adm-btn ' +
                            (value === 'cancelled'
                              ? 'adm-btn-danger'
                              : value === 'confirmed'
                                ? 'adm-btn-primary'
                                : '')
                          }
                          onClick={() => {
                            if (
                              confirm(
                                label +
                                  ' for ' +
                                  o.customer +
                                  '?' +
                                  (value === 'cancelled' && s.paid
                                    ? ' The customer will still need a refund.'
                                    : ''),
                              )
                            )
                              run('status', { id: o.id, status: value });
                          }}
                        >
                          {label}
                        </button>
                      ))}
                  </div>
                )}
              </>
            )}
          </article>
        );
      })}
    </>
  );
}
