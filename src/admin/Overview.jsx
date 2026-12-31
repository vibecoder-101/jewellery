import { useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Clock,
  Wallet,
  Undo2,
  Gem,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { settlement } from '../data/settlement';
import { today, cardPhoto, addDays, zones } from '../data/catalog';
import { dayLabel, schedule, listings, totals } from './operations';

export default function Overview({ store, go, openOrders, openProducts }) {
  const { products, orders, settings } = store;
  const now = today(settings.timeZone);
  const [offset, shift] = useState(0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, i + offset));
  const rentals = schedule(orders);
  const due = orders.filter((o) =>
    ['deposit', 'refund'].includes(settlement(o).action),
  );
  const unpaid = orders.filter((o) => settlement(o).action === 'received');
  const upcoming = rentals
    .flatMap((r) => [
      { date: r.start, label: 'Start', ...r },
      { date: r.end, label: 'Return', ...r },
    ])
    .filter((r) => r.date >= days[0] && r.date <= days[6])
    .sort((a, b) => a.date.localeCompare(b.date));
  const overdue = rentals.filter((r) => r.end < now);
  const categories = settings.categories
    .map((c) => ({ ...c, items: listings(products, c.id) }))
    .filter((c) => c.items.length)
    .sort((a, b) => b.items.length - a.items.length);
  const stats = [
    [
      Clock,
      'Pending orders',
      orders.filter((o) => o.status === 'pending').length,
      'Review orders',
      () => openOrders({ status: 'pending' }),
    ],
    [
      CalendarDays,
      'Active rentals',
      rentals.filter((r) => r.start <= now && r.end >= now).length,
      'View calendar',
      () => go('Availability'),
    ],
    [
      Wallet,
      'Awaiting payment',
      unpaid.length,
      'Unpaid orders',
      () => openOrders({ balance: 'unpaid' }, true),
    ],
    [
      Undo2,
      'Refunds due',
      due.length,
      'Includes deposits',
      () => openOrders({ balance: 'refund' }, true),
    ],
  ];
  return (
    <>
      <section className="ops-stats" aria-label="Today at a glance">
        {stats.map(([Icon, title, n, caption, onClick]) => (
          <button key={title} onClick={onClick}>
            <span>
              <i>
                <Icon size={17} />
              </i>
              {title}
              <ArrowUpRight size={15} />
            </span>
            <strong>{n}</strong>
            <small>{caption}</small>
          </button>
        ))}
      </section>
      <div className="ops-overview">
        <div className="ops-stack">
          <section className="adm-card">
            <div className="adm-card-head">
              <h2>Rental schedule</h2>
              <button className="ops-link" onClick={() => go('Availability')}>
                Open calendar <ArrowRight size={14} />
              </button>
            </div>
            <div className="ops-schedule">
              <div className="ops-week-nav">
                <button
                  aria-label="Previous week"
                  onClick={() => shift(offset - 7)}
                >
                  <ChevronLeft size={16} />
                </button>
                <button onClick={() => shift(0)}>
                  {dayLabel(days[0])} – {dayLabel(days[6])} ·{' '}
                  {zones[settings.timeZone]}
                </button>
                <button
                  aria-label="Next week"
                  onClick={() => shift(offset + 7)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="ops-week">
                {days.map((d) => (
                  <button
                    key={d}
                    aria-current={d === now ? 'date' : undefined}
                    onClick={() => go('Availability', { date: d })}
                  >
                    {dayLabel(d, { weekday: 'short' })}
                    <strong>{Number(d.slice(-2))}</strong>
                    <i data-event={upcoming.some((r) => r.date === d)} />
                  </button>
                ))}
              </div>
              {overdue.length > 0 && (
                <button
                  className="ops-alert"
                  onClick={() => openOrders({ type: 'overdue' })}
                >
                  {overdue.length} overdue rental returns · Review
                </button>
              )}
              {upcoming.length ? (
                <div className="ops-agenda">
                  {upcoming.map((r, i) => (
                    <button
                      key={i}
                      className="ops-row"
                      onClick={() => openOrders({ q: r.order.id })}
                    >
                      <time dateTime={r.date}>{dayLabel(r.date)}</time>
                      <span>
                        <b>{r.order.customer}</b>
                        <small>{r.line.names.join(' + ')}</small>
                      </span>
                      <span className="adm-badge is-set">{r.label}</span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="ops-muted">
                  No rentals start or return this week.
                </p>
              )}
            </div>
          </section>
          <section className="adm-card">
            <div className="adm-card-head">
              <h2>Recent orders</h2>
              <button className="ops-link" onClick={() => openOrders({})}>
                All orders <ArrowRight size={14} />
              </button>
            </div>
            {orders.slice(0, 4).map((o) => (
              <button
                className="ops-row"
                key={o.id}
                onClick={() => openOrders({ q: o.id })}
              >
                <span>
                  <b>{o.customer}</b>
                  <small>{o.items[0].names[0]}</small>
                </span>
                <span className={'adm-badge is-' + o.status}>{o.status}</span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!orders.length && (
              <p className="ops-muted ops-pad">
                Your first {settings.demo ? 'test ' : ''}order will appear here.
              </p>
            )}
            <button
              className="ops-row ops-foot"
              onClick={() => openOrders({ balance: 'held' }, true)}
            >
              Deposits held{' '}
              <b>{totals(orders, (s) => s.held, settings.currency)}</b>
              <ChevronRight size={16} />
            </button>
          </section>
        </div>
        <section className="adm-card ops-stock">
          <div className="adm-card-head">
            <h2>Catalogue</h2>
            <button className="ops-link" onClick={() => openProducts('all')}>
              All products <ArrowRight size={14} />
            </button>
          </div>
          <div className="ops-stock-info">
            <Gem size={18} />
            <b>{products.length} pieces</b> ·{' '}
            {products.filter((p) => p.active).length} visible ·{' '}
            {products.filter((p) => !p.active).length} hidden
          </div>
          {categories.slice(0, 5).map((c) => (
            <button
              key={c.id}
              className="ops-row"
              onClick={() => openProducts(c.id)}
            >
              <img src={cardPhoto(c.items[0].image)} alt="" />
              <span>
                <b>{c.label}</b>
                <small>{c.items.length} listings</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          <button className="ops-row ops-foot" onClick={() => go('Pricing')}>
            {settings.currency === 'USD'
              ? 'Edit USD prices'
              : 'Prepare USD prices'}
            <b>
              {settings.currency === 'USD'
                ? 'USD'
                : products.filter((p) => p.usdDraft).length +
                  ' / ' +
                  products.length}
            </b>
            <ChevronRight size={16} />
          </button>
        </section>
      </div>
    </>
  );
}
