import { useMemo, useState } from 'react';
import type { CraveStore } from '../lib/store';
import { DEMO_MOBILE } from '../lib/store';
import StampCard from './StampCard';

// STAMPS tab: the customer's stamp cards + the owner stamp simulator.
// In the real product only a signed-in owner/staff account can stamp;
// the database enforces that (see supabase/schema.sql → give_stamp RPC).
export default function StampsScreen({ store }: { store: CraveStore }) {
  const [venueId, setVenueId] = useState(store.venues[0]?.id ?? '');
  const [customerMobile, setCustomerMobile] = useState(store.mobile || DEMO_MOBILE);
  const [bill, setBill] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const venue = store.venues.find((v) => v.id === venueId) ?? store.venues[0];
  const billAmount = Number(bill);
  const billHint = useMemo(() => {
    if (!venue || !bill) return null;
    if (billAmount > venue.minBill) return { ok: true, text: `₹${billAmount} ✓ stamp unlocked` };
    return { ok: false, text: `₹${billAmount} — add ₹${venue.minBill + 1 - billAmount} more for a stamp` };
  }, [venue, bill, billAmount]);

  if (!venue) return <section className="screen"><p className="empty">Loading venues…</p></section>;

  async function onStamp() {
    setBusy(true);
    const res = await store.giveStamp(venue, customerMobile.trim(), billAmount);
    setBusy(false);
    if (res.ok) {
      const count = res.newCount ?? store.countFor(venue.id, customerMobile.trim());
      const rewardNote =
        count === 5
          ? ` 🎁 5th stamp! "${venue.reward5}" unlocked — redeem in REWARDS with OTP.`
          : count === 10
            ? ` 🎁 10th stamp! "${venue.reward10}" unlocked — redeem in REWARDS with OTP.`
            : '';
      setResult({ ok: true, message: `★ STAMP ${count}/10 at ${venue.name}!${rewardNote}` });
      setBill('');
    } else {
      setResult({ ok: false, message: res.message });
    }
  }

  const myCards = store.venues.filter((v) => store.countFor(v.id) > 0);

  return (
    <section className="screen">
      <h2 className="screen-title">STAMP CARDS</h2>
      <p className="hint">
        Owner stamps at billing with the customer's mobile number. Stamp only when the bill is
        above the venue minimum (default ₹500). One stamp per day.
      </p>

      <div className="panel owner-panel">
        <h3>🧾 OWNER STAMP {store.demo && <span className="chip chip-demo">DEMO SIMULATOR</span>}</h3>
        <label>
          Venue
          <select value={venueId} onChange={(e) => { setVenueId(e.target.value); setResult(null); }}>
            {store.venues.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </label>
        <label>
          Customer mobile
          <input
            inputMode="numeric"
            maxLength={10}
            value={customerMobile}
            onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit mobile"
          />
        </label>
        <label>
          Bill amount (₹)
          <input
            inputMode="numeric"
            value={bill}
            onChange={(e) => setBill(e.target.value.replace(/\D/g, ''))}
            placeholder={`Above ₹${venue.minBill}`}
          />
        </label>
        {billHint && <p className={billHint.ok ? 'hint-ok' : 'hint-bad'}>{billHint.text}</p>}
        <button className="pixel-btn btn-orange big" onClick={onStamp} disabled={busy}>
          {busy ? 'STAMPING…' : '★ ADD STAMP'}
        </button>
        {result && (
          <p className={result.ok ? 'result-ok' : 'result-bad shake'} role="status">
            {result.message}
          </p>
        )}
        {store.demo && (
          <p className="tiny">Demo tip: mobile {DEMO_MOBILE} already has 4 stamps at Foresta — one bill above ₹500 unlocks the 5th-visit reward.</p>
        )}
      </div>

      <h3 className="list-title">MY CARDS ({myCards.length})</h3>
      {myCards.length === 0 && <p className="empty">No stamps yet. Visit a cafe, bill above ₹500, get stamped!</p>}
      {myCards.map((v) => (
        <StampCard key={v.id} venue={v} count={store.countFor(v.id)} />
      ))}
    </section>
  );
}
