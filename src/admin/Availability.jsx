import { useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  CalendarOff,
  ArrowRight,
} from 'lucide-react';
import { today, addDays, cardPhoto, buyOnly, zones } from '../data/catalog';
import { dayLabel, matches, schedule, stockInCategory } from './operations';

export default function Availability({
  store,
  initial,
  openOrders,
  busy,
  run,
}) {
  const { products, settings, orders } = store;
  const now = today(settings.timeZone);
  const [first, setFirst] = useState(initial.date || now);
  const [date, setDate] = useState(first);
  const [q, search] = useState('');
  const [category, filter] = useState('all');
  const [scope, show] = useState('all');
  const [id, choose] = useState(initial.id || '');
  const [end, until] = useState('');
  const sales = new Map(),
    rentals = new Map();
  for (const order of orders)
    if (order.status !== 'cancelled')
      for (const line of order.items) {
        if (line.mode === 'buy')
          for (const id of line.ids) sales.set(id, order);
      }
  for (const rental of schedule(orders))
    for (const id of rental.line.ids) {
      if (!rentals.has(id)) rentals.set(id, []);
      rentals.get(id).push(rental);
    }
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const selected = products.find((p) => p.id === id);
  function status(p, d) {
    const sale = sales.get(p.id);
    if (sale)
      return {
        label: sale.status === 'completed' ? 'Sold' : 'Sale',
        order: sale,
      };
    const rental = rentals.get(p.id)?.find((r) => r.start <= d && r.end >= d);
    if (rental)
      return {
        label:
          rental.end === d
            ? 'Return'
            : rental.order.status === 'pending'
              ? 'Pending'
              : 'Rental',
        order: rental.order,
      };
    const hold = p.holds.find((h) => h.start <= d && h.end >= d);
    if (hold) return { label: 'Held', hold };
    return { label: p.active ? 'Free' : 'Hidden' };
  }
  const stock = stockInCategory(products, category);
  const rows = stock
    .filter((p) => matches(q, p.name, p.sku))
    .map((p) => ({ p, cells: days.map((d) => status(p, d)) }))
    .filter(
      ({ cells }) =>
        scope === 'all' ||
        cells.some((c) => (scope === 'reserved' ? c.order : c.label === scope)),
    );
  const selectedStatus = selected && status(selected, date);
  const jump = (d) => {
    if (d && d >= '1900-01-01' && d < '9999-01-01') {
      setFirst(d);
      setDate(d);
      until('');
    }
  };
  function pick(id, d) {
    choose(id);
    setDate(d);
    until('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  return (
    <>
      <section className="adm-card">
        <div className="ops-tools">
          <button className="adm-btn" onClick={() => jump(now)}>
            Today
          </button>
          <button
            className="adm-btn"
            aria-label="Previous week"
            onClick={() => jump(addDays(first, -7))}
          >
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            aria-label="Start of week"
            value={first}
            onChange={(e) => jump(e.target.value)}
          />
          <button
            className="adm-btn"
            aria-label="Next week"
            onClick={() => jump(addDays(first, 7))}
          >
            <ChevronRight size={16} />
          </button>
          <span className="ops-muted">{zones[settings.timeZone]} time</span>
        </div>
        {selected && (
          <div className="ops-selection" key={id + date}>
            <div className="ops-tools">
              <strong>{selected.name}</strong>
              <span>
                {dayLabel(date)} · {selectedStatus.label}
              </span>
              <button className="ops-link" onClick={() => choose('')}>
                Close
              </button>
            </div>
            {selectedStatus.order && (
              <button
                className="ops-link"
                onClick={() => openOrders({ q: selectedStatus.order.id })}
              >
                {selectedStatus.order.customer} · View order{' '}
                <ArrowRight size={14} />
              </button>
            )}
            {selected.holds
              .filter((h) => h.end >= now || h.id === selectedStatus.hold?.id)
              .map((h) => (
                <div className="ops-tools" key={h.id}>
                  <span>
                    {h.start} – {h.end} · {h.reason}
                  </span>
                  <button
                    disabled={busy}
                    className="adm-btn"
                    onClick={async () => {
                      if (
                        confirm('Release this hold for ' + selected.name + '?')
                      )
                        await run('release', {
                          id,
                          holdId: h.id,
                          demo: settings.demo,
                        });
                    }}
                  >
                    Release hold
                  </button>
                </div>
              ))}
            {!selectedStatus.order && !selectedStatus.hold && date >= now && (
              <form
                className="ops-tools"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  if (
                    await run('hold', {
                      id,
                      start: date,
                      end: end || date,
                      reason: form.elements.reason.value,
                      demo: settings.demo,
                    })
                  ) {
                    form.reset();
                    until('');
                  }
                }}
              >
                <label>
                  Hold through
                  <input
                    type="date"
                    min={date}
                    value={end || date}
                    required
                    onChange={(e) => until(e.target.value)}
                  />
                </label>
                <label>
                  Internal reason
                  <input
                    name="reason"
                    required
                    maxLength={100}
                    placeholder="Repair, fitting, cleaning…"
                  />
                </label>
                <button className="adm-btn adm-btn-primary" disabled={busy}>
                  <CalendarOff size={15} />
                  Block dates
                </button>
              </form>
            )}
          </div>
        )}
        <div className="ops-tools">
          <input
            type="search"
            aria-label="Search stock"
            placeholder="Find a piece or SKU"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            value={category}
            aria-label="Stock category"
            onChange={(e) => filter(e.target.value)}
          >
            <option value="all">All categories</option>
            {settings.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={scope}
            aria-label="Stock status"
            onChange={(e) => show(e.target.value)}
          >
            <option value="all">All stock</option>
            <option value="reserved">With orders</option>
            <option value="Held">Manual holds</option>
            <option value="Return">Returns</option>
            <option value="Sold">Sold</option>
          </select>
          <span className="ops-muted">{rows.length} pieces</span>
        </div>
        <p className="ops-swipe">
          Swipe for more dates. Tap a day to view a booking or block dates.
        </p>
        <div className="ops-scroll">
          <table className="ops-table ops-calendar">
            <thead>
              <tr>
                <th>Piece</th>
                {days.map((d) => (
                  <th key={d}>
                    {dayLabel(d, { weekday: 'short' })}
                    <br />
                    {dayLabel(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, cells }) => (
                <tr key={p.id}>
                  <td>
                    <button
                      className="ops-piece"
                      onClick={() => pick(p.id, date)}
                    >
                      <img src={cardPhoto(p.image)} loading="lazy" alt="" />
                      <span>
                        {p.name}
                        <small>
                          {p.sku}
                          {buyOnly(p) ? ' · Buy only' : ''}
                        </small>
                      </span>
                    </button>
                  </td>
                  {cells.map(({ label, order, hold }, i) => (
                    <td key={days[i]}>
                      <button
                        data-kind={label}
                        aria-pressed={id === p.id && date === days[i]}
                        aria-label={p.name + ' ' + days[i] + ' ' + label}
                        title={order?.customer || hold?.reason || 'Manage date'}
                        onClick={() => pick(p.id, days[i])}
                      >
                        {label}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="ops-pad ops-muted">
            No pieces match this week’s filters.
          </p>
        )}
      </section>
    </>
  );
}
