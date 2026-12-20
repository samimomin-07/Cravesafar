import { useState } from 'react';
import type { CraveStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import type { Venue } from '../types';

// REWARDS tab: progress quests + OTP-verified redemption.
// Demo mode shows a clearly-labelled demo OTP. Live mode sends a real
// SMS OTP through Supabase phone auth before redeeming.
export default function RewardsScreen({ store }: { store: CraveStore }) {
  const [otpFor, setOtpFor] = useState<{ venue: Venue; level: 5 | 10 } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function startRedeem(venue: Venue, level: 5 | 10) {
    setMessage(null);
    setOtpInput('');
    setOtpFor({ venue, level });
    if (store.demo) {
      // Simulated OTP for demos — in production this arrives by SMS.
      setDemoOtp(String(Math.floor(100000 + Math.random() * 900000)));
    } else {
      setDemoOtp(null);
      setBusy(true);
      const { error } = await supabase!.auth.signInWithOtp({ phone: `+91${store.mobile}` });
      setBusy(false);
      if (error) setMessage(`Could not send OTP: ${error.message}`);
      else setMessage(`OTP sent by SMS to +91 ${store.mobile}`);
    }
  }

  async function confirmRedeem() {
    if (!otpFor) return;
    setBusy(true);
    if (store.demo) {
      if (otpInput !== demoOtp) {
        setBusy(false);
        setMessage('✕ Wrong OTP. Check the demo code and try again.');
        return;
      }
    } else {
      const { error } = await supabase!.auth.verifyOtp({
        phone: `+91${store.mobile}`,
        token: otpInput,
        type: 'sms',
      });
      if (error) {
        setBusy(false);
        setMessage(`✕ OTP verification failed: ${error.message}`);
        return;
      }
    }
    const res = await store.redeem(otpFor.venue, otpFor.level);
    setBusy(false);
    setMessage(res.ok ? `🎉 ${res.message} at ${otpFor.venue.name}. Enjoy!` : res.message);
    if (res.ok) {
      setOtpFor(null);
      setDemoOtp(null);
    }
  }

  const quests = store.venues
    .map((venue) => ({ venue, count: store.countFor(venue.id) }))
    .sort((a, b) => b.count - a.count);

  return (
    <section className="screen">
      <h2 className="screen-title">REWARDS</h2>
      <p className="hint">
        5th visit and 10th visit unlock rewards. Owners choose their own rewards and minimum
        bill — they stay fully in control. Redemption needs an OTP, so rewards can't be stolen.
      </p>
      {message && <p className="result-ok" role="status">{message}</p>}

      {otpFor && (
        <div className="panel otp-panel">
          <h3>🔐 REDEEM WITH OTP</h3>
          <p>
            {otpFor.level === 5 ? otpFor.venue.reward5 : otpFor.venue.reward10} at {otpFor.venue.name}
          </p>
          {store.demo && demoOtp && (
            <p className="demo-otp">DEMO MODE — your OTP is <strong>{demoOtp}</strong> (real app: SMS)</p>
          )}
          <label>
            Enter OTP
            <input
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit OTP"
            />
          </label>
          <div className="btn-row">
            <button className="pixel-btn btn-green" onClick={confirmRedeem} disabled={busy}>
              {busy ? 'CHECKING…' : '✓ CONFIRM'}
            </button>
            <button className="pixel-btn btn-ghost" onClick={() => setOtpFor(null)}>CANCEL</button>
          </div>
        </div>
      )}

      <ul className="quest-list">
        {quests.map(({ venue, count }) => {
          const nextLevel = count < 5 ? 5 : count < 10 ? 10 : null;
          return (
            <li key={venue.id} className="quest">
              <div className="quest-head">
                <strong>{venue.name}</strong>
                <span>{count}/10</span>
              </div>
              <div className="progress" aria-hidden="true">
                <div className="progress-fill" style={{ width: `${count * 10}%` }} />
                <span className="progress-mark" style={{ left: '50%' }} />
              </div>
              <p className="quest-next">
                {nextLevel
                  ? `${nextLevel - count} more visit${nextLevel - count === 1 ? '' : 's'} → ${nextLevel === 5 ? venue.reward5 : venue.reward10}`
                  : 'Card complete! 🎉'}
              </p>
              <div className="btn-row">
                {[5, 10].map((level) => {
                  const lvl = level as 5 | 10;
                  const unlocked = count >= lvl;
                  const redeemed = store.isRedeemed(venue.id, lvl);
                  return (
                    <button
                      key={lvl}
                      className={`pixel-btn ${unlocked && !redeemed ? 'btn-orange' : 'btn-ghost'}`}
                      disabled={!unlocked || redeemed}
                      onClick={() => startRedeem(venue, lvl)}
                    >
                      {redeemed ? `✓ ${lvl}TH REDEEMED` : unlocked ? `🎁 REDEEM ${lvl}TH` : `🔒 ${lvl}TH`}
                    </button>
                  );
                })}
                {count >= 10 && store.isRedeemed(venue.id, 10) && store.demo && (
                  <button className="pixel-btn btn-green" onClick={() => store.resetCard(venue.id)}>
                    ↻ NEW CARD
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
