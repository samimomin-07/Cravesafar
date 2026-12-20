import { useCallback, useEffect, useMemo, useState } from 'react';
import { SEED_VENUES } from '../data/venues';
import { isSupabaseConfigured, supabase } from './supabase';
import type { Redemption, Stamp, Venue } from '../types';

// ---------------------------------------------------------------------------
// Data layer. UI components only use this hook, so demo mode and Supabase
// mode share every screen. Demo mode persists to localStorage; live mode
// reads/writes Supabase (see supabase/schema.sql for tables + RPCs).
// ---------------------------------------------------------------------------

const LS = {
  stamps: 'cravesafar:stamps',
  redemptions: 'cravesafar:redemptions',
  settings: 'cravesafar:venue-settings',
  mobile: 'cravesafar:mobile',
};

export const DEMO_MOBILE = '9999999999';

function today(): string {
  // Local calendar day — the "one stamp per day" rule uses the venue's day.
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full/blocked — demo still works in-memory */
  }
}

type VenueSettings = Record<string, { minBill: number; reward5: string; reward10: string }>;

// First-run demo seed: Foresta at 4/10 stamps for the demo mobile, so one
// owner stamp unlocks the 5th-visit reward during a pitch demo.
function seedDemoStamps(): Stamp[] {
  const stamps: Stamp[] = [];
  for (let i = 4; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i * 3);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    stamps.push({
      id: `seed-${i}`,
      venueId: 'foresta',
      mobile: DEMO_MOBILE,
      billAmount: 650,
      day,
      createdAt: d.toISOString(),
    });
  }
  return stamps;
}

export interface StampResult {
  ok: boolean;
  message: string;
  newCount?: number;
}

export function useCraveStore() {
  const demo = !isSupabaseConfigured;
  const [venues, setVenues] = useState<Venue[]>(SEED_VENUES);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [mobile, setMobileState] = useState<string>(() =>
    demo ? read(LS.mobile, DEMO_MOBILE) : ''
  );
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState<string | null>(null);

  // ---- initial load -------------------------------------------------------
  useEffect(() => {
    if (demo) {
      const settings = read<VenueSettings>(LS.settings, {});
      setVenues(
        SEED_VENUES.map((v) => (settings[v.id] ? { ...v, ...settings[v.id] } : v))
      );
      const stored = read<Stamp[] | null>(LS.stamps, null);
      if (stored === null) {
        const seeded = seedDemoStamps();
        write(LS.stamps, seeded);
        setStamps(seeded);
      } else {
        setStamps(stored);
      }
      setRedemptions(read(LS.redemptions, []));
      return;
    }
    void loadFromSupabase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const loadFromSupabase = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [{ data: venueRows, error: vErr }, { data: rewardRows }] = await Promise.all([
        supabase.from('venues').select('*').order('name'),
        supabase.from('rewards').select('*').eq('active', true),
      ]);
      if (vErr) throw vErr;
      if (venueRows && venueRows.length > 0) {
        // Keep the stylised pin positions from the seed data, matched by slug.
        const pins = new Map(SEED_VENUES.map((v) => [v.slug, v]));
        setVenues(
          venueRows.map((row: Record<string, unknown>) => {
            const seed = pins.get(row.slug as string);
            const r5 = rewardRows?.find(
              (r: Record<string, unknown>) => r.venue_id === row.id && r.stamps_required === 5
            );
            const r10 = rewardRows?.find(
              (r: Record<string, unknown>) => r.venue_id === row.id && r.stamps_required === 10
            );
            return {
              id: row.id as string,
              slug: row.slug as string,
              name: row.name as string,
              category: row.category as Venue['category'],
              area: (row.area as string) ?? '',
              address: (row.address as string) ?? '',
              timings: (row.timings as string | null) ?? null,
              highlights: (row.menu_highlights as string) ?? '',
              rating: (row.rating as number | null) ?? null,
              ratingCount: (row.rating_count as number | null) ?? null,
              status: row.status as Venue['status'],
              trail: (row.trail as string | null) ?? null,
              minBill: (row.min_bill_amount as number) ?? 500,
              reward5: (r5?.title as string) ?? seed?.reward5 ?? 'Reward at 5 stamps',
              reward10: (r10?.title as string) ?? seed?.reward10 ?? 'Reward at 10 stamps',
              pinX: seed?.pinX ?? 50,
              pinY: seed?.pinY ?? 50,
            };
          })
        );
      }
      // Stamps/redemptions for the signed-in customer (RLS limits rows to own).
      const { data: session } = await supabase.auth.getSession();
      const phone = session.session?.user.phone ?? '';
      if (phone) {
        setMobileState(phone.replace(/^\+91/, ''));
        const [{ data: stampRows }, { data: redemptionRows }] = await Promise.all([
          supabase.from('stamps').select('*').order('created_at'),
          supabase.from('redemptions').select('*').order('redeemed_at'),
        ]);
        setStamps(
          (stampRows ?? []).map((r: Record<string, unknown>) => ({
            id: r.id as string,
            venueId: r.venue_id as string,
            mobile: phone.replace(/^\+91/, ''),
            billAmount: r.bill_amount as number,
            day: r.stamp_day as string,
            createdAt: r.created_at as string,
          }))
        );
        setRedemptions(
          (redemptionRows ?? []).map((r: Record<string, unknown>) => ({
            id: r.id as string,
            venueId: r.venue_id as string,
            mobile: phone.replace(/^\+91/, ''),
            level: r.level as 5 | 10,
            rewardTitle: r.reward_title as string,
            redeemedAt: r.redeemed_at as string,
          }))
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const setMobile = useCallback(
    (m: string) => {
      setMobileState(m);
      if (demo) write(LS.mobile, m);
    },
    [demo]
  );

  // ---- derived helpers ----------------------------------------------------
  const stampsFor = useCallback(
    (venueId: string, who: string = mobile) =>
      stamps.filter((s) => s.venueId === venueId && s.mobile === who),
    [stamps, mobile]
  );

  const countFor = useCallback(
    (venueId: string, who: string = mobile) => Math.min(stampsFor(venueId, who).length, 10),
    [stampsFor, mobile]
  );

  const isRedeemed = useCallback(
    (venueId: string, level: 5 | 10, who: string = mobile) =>
      redemptions.some((r) => r.venueId === venueId && r.level === level && r.mobile === who),
    [redemptions, mobile]
  );

  // ---- owner gives a stamp -------------------------------------------------
  const giveStamp = useCallback(
    async (venue: Venue, customerMobile: string, billAmount: number): Promise<StampResult> => {
      // Client-side checks mirror the database rules for instant feedback.
      if (!/^[6-9]\d{9}$/.test(customerMobile)) {
        return { ok: false, message: 'Enter a valid 10-digit mobile number.' };
      }
      if (!billAmount || billAmount <= venue.minBill) {
        return {
          ok: false,
          message: `✕ NO STAMP! Bill must be above ₹${venue.minBill} at ${venue.name}.`,
        };
      }
      if (stamps.some((s) => s.venueId === venue.id && s.mobile === customerMobile && s.day === today())) {
        return { ok: false, message: 'Already stamped today — one stamp per day per place.' };
      }
      if (countFor(venue.id, customerMobile) >= 10) {
        return { ok: false, message: 'Card is full (10/10). Redeem the 10th reward to start a new card.' };
      }

      if (demo) {
        const stamp: Stamp = {
          id: `stamp-${Date.now()}`,
          venueId: venue.id,
          mobile: customerMobile,
          billAmount,
          day: today(),
          createdAt: new Date().toISOString(),
        };
        const next = [...stamps, stamp];
        setStamps(next);
        write(LS.stamps, next);
        return { ok: true, message: 'Stamp added!', newCount: Math.min(countFor(venue.id, customerMobile) + 1, 10) };
      }

      // Live mode: give_stamp() RPC enforces owner-only + min bill +
      // one-per-day inside the database (see supabase/schema.sql).
      const { data, error: rpcError } = await supabase!.rpc('give_stamp', {
        p_customer_mobile: customerMobile,
        p_venue_id: venue.id,
        p_bill_amount: billAmount,
      });
      if (rpcError) return { ok: false, message: rpcError.message };
      await loadFromSupabase();
      return { ok: true, message: 'Stamp added!', newCount: data as number };
    },
    [demo, stamps, countFor, loadFromSupabase]
  );

  // ---- reward redemption (OTP verified by caller) --------------------------
  const redeem = useCallback(
    async (venue: Venue, level: 5 | 10): Promise<StampResult> => {
      const title = level === 5 ? venue.reward5 : venue.reward10;
      if (demo) {
        const redemption: Redemption = {
          id: `redemption-${Date.now()}`,
          venueId: venue.id,
          mobile,
          level,
          rewardTitle: title,
          redeemedAt: new Date().toISOString(),
        };
        const next = [...redemptions, redemption];
        setRedemptions(next);
        write(LS.redemptions, next);
        return { ok: true, message: `Redeemed: ${title}` };
      }
      const { error: rpcError } = await supabase!.rpc('redeem_reward', {
        p_venue_id: venue.id,
        p_level: level,
      });
      if (rpcError) return { ok: false, message: rpcError.message };
      await loadFromSupabase();
      return { ok: true, message: `Redeemed: ${title}` };
    },
    [demo, mobile, redemptions, loadFromSupabase]
  );

  // After the 10th reward is redeemed, start a fresh card for that venue.
  const resetCard = useCallback(
    (venueId: string) => {
      if (!demo) return; // live mode archives via redemption cycle in DB
      const nextStamps = stamps.filter((s) => !(s.venueId === venueId && s.mobile === mobile));
      const nextRedemptions = redemptions.filter(
        (r) => !(r.venueId === venueId && r.mobile === mobile)
      );
      setStamps(nextStamps);
      setRedemptions(nextRedemptions);
      write(LS.stamps, nextStamps);
      write(LS.redemptions, nextRedemptions);
    },
    [demo, stamps, redemptions, mobile]
  );

  // ---- owner settings -------------------------------------------------------
  const updateVenueSettings = useCallback(
    async (venueId: string, patch: { minBill: number; reward5: string; reward10: string }) => {
      setVenues((prev) => prev.map((v) => (v.id === venueId ? { ...v, ...patch } : v)));
      if (demo) {
        const settings = read<VenueSettings>(LS.settings, {});
        settings[venueId] = patch;
        write(LS.settings, settings);
        return { ok: true, message: 'Saved (demo mode).' };
      }
      // RLS: only the venue's owner can update these rows.
      const { error: vErr } = await supabase!
        .from('venues')
        .update({ min_bill_amount: patch.minBill })
        .eq('id', venueId);
      if (vErr) return { ok: false, message: vErr.message };
      await supabase!.from('rewards').update({ title: patch.reward5 }).eq('venue_id', venueId).eq('stamps_required', 5);
      await supabase!.from('rewards').update({ title: patch.reward10 }).eq('venue_id', venueId).eq('stamps_required', 10);
      return { ok: true, message: 'Saved.' };
    },
    [demo]
  );

  const totalStamps = useMemo(
    () => stamps.filter((s) => s.mobile === mobile).length,
    [stamps, mobile]
  );

  return {
    demo,
    loading,
    error,
    venues,
    stamps,
    redemptions,
    mobile,
    setMobile,
    totalStamps,
    stampsFor,
    countFor,
    isRedeemed,
    giveStamp,
    redeem,
    resetCard,
    updateVenueSettings,
    reload: loadFromSupabase,
  };
}

export type CraveStore = ReturnType<typeof useCraveStore>;
