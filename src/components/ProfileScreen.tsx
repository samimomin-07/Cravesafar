import { useState } from 'react';
import type { CraveStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import Mascot from './Mascot';

// PROFILE tab: who you are, your progress, the gentle re-engagement
// notification preview, and owner settings (min bill + reward titles).
export default function ProfileScreen({ store }: { store: CraveStore }) {
  const [mobileInput, setMobileInput] = useState(store.mobile);
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [settingsVenueId, setSettingsVenueId] = useState(store.venues[0]?.id ?? '');
  const settingsVenue = store.venues.find((v) => v.id === settingsVenueId);
  const [minBill, setMinBill] = useState('');
  const [reward5, setReward5] = useState('');
  const [reward10, setReward10] = useState('');

  const visited = store.venues.filter((v) => store.countFor(v.id) > 0);
  const rewardsReady = store.venues.reduce((acc, v) => {
    const c = store.countFor(v.id);
    return acc + (c >= 5 && !store.isRedeemed(v.id, 5) ? 1 : 0) + (c >= 10 && !store.isRedeemed(v.id, 10) ? 1 : 0);
  }, 0);

  async function sendLoginOtp() {
    if (!/^[6-9]\d{9}$/.test(mobileInput)) {
      setMessage('Enter a valid 10-digit mobile number.');
      return;
    }
    if (store.demo) {
      store.setMobile(mobileInput);
      setMessage(`Demo profile set to ${mobileInput}. Stamps for this number are shown across the app.`);
      return;
    }
    const { error } = await supabase!.auth.signInWithOtp({ phone: `+91${mobileInput}` });
    if (error) setMessage(`Could not send OTP: ${error.message}`);
    else {
      setOtpSent(true);
      setMessage(`OTP sent by SMS to +91 ${mobileInput}`);
    }
  }

  async function verifyLoginOtp() {
    const { error } = await supabase!.auth.verifyOtp({
      phone: `+91${mobileInput}`,
      token: otpInput,
      type: 'sms',
    });
    if (error) {
      setMessage(`✕ ${error.message}`);
      return;
    }
    store.setMobile(mobileInput);
    setOtpSent(false);
    setMessage('✓ Logged in. Your stamps are now synced.');
    await store.reload();
  }

  async function saveSettings() {
    if (!settingsVenue) return;
    const res = await store.updateVenueSettings(settingsVenue.id, {
      minBill: Number(minBill) || settingsVenue.minBill,
      reward5: reward5.trim() || settingsVenue.reward5,
      reward10: reward10.trim() || settingsVenue.reward10,
    });
    setMessage(res.ok ? `✓ Owner settings saved for ${settingsVenue.name}.` : res.message);
  }

  return (
    <section className="screen">
      <h2 className="screen-title">PROFILE</h2>

      <div className="panel profile-head">
        <Mascot size={64} />
        <div>
          <p className="profile-name">FOOD EXPLORER</p>
          <p className="tiny">{store.demo ? 'DEMO MODE — data stays in this browser' : 'Live mode — synced with Supabase'}</p>
          <div className="stat-row">
            <span><strong>{store.totalStamps}</strong> stamps</span>
            <span><strong>{visited.length}</strong> places</span>
            <span><strong>{rewardsReady}</strong> rewards ready</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>📱 {store.demo ? 'DEMO MOBILE' : 'LOGIN WITH MOBILE OTP'}</h3>
        <label>
          Mobile number
          <input
            inputMode="numeric"
            maxLength={10}
            value={mobileInput}
            onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit mobile"
          />
        </label>
        {otpSent && (
          <label>
            OTP from SMS
            <input
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit OTP"
            />
          </label>
        )}
        <div className="btn-row">
          <button className="pixel-btn btn-green" onClick={sendLoginOtp}>
            {store.demo ? 'SET MOBILE' : 'SEND OTP'}
          </button>
          {otpSent && (
            <button className="pixel-btn btn-orange" onClick={verifyLoginOtp}>✓ VERIFY</button>
          )}
        </div>
        {message && <p className="result-ok" role="status">{message}</p>}
      </div>

      <div className="panel">
        <h3>🔔 GENTLE REMINDERS</h3>
        <div className="phone-notification">
          <p className="notif-app">CRAVESAFAR · now</p>
          <p><strong>We are waiting for you 💛</strong></p>
          <p className="tiny">It's been a month since your last stamp. Your next reward is closer than you think!</p>
        </div>
        <p className="tiny">
          Promise: if you don't visit a place for ~30 days, at most 2 gentle notifications a
          month. No spam, ever. Location & notifications are asked only after your first stamp.
        </p>
      </div>

      <div className="panel">
        <h3>🏪 OWNER SETTINGS</h3>
        <p className="tiny">
          Owners control their minimum bill and rewards.
          {store.demo ? ' (Demo: saved in this browser.)' : ' (Live: only the venue owner can save — enforced by database rules.)'}
        </p>
        <label>
          Venue
          <select
            value={settingsVenueId}
            onChange={(e) => {
              setSettingsVenueId(e.target.value);
              setMinBill('');
              setReward5('');
              setReward10('');
            }}
          >
            {store.venues.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </label>
        {settingsVenue && (
          <>
            <label>
              Minimum bill for a stamp (₹) — now ₹{settingsVenue.minBill}
              <input
                inputMode="numeric"
                value={minBill}
                onChange={(e) => setMinBill(e.target.value.replace(/\D/g, ''))}
                placeholder={String(settingsVenue.minBill)}
              />
            </label>
            <label>
              5th-visit reward — now "{settingsVenue.reward5}"
              <input value={reward5} onChange={(e) => setReward5(e.target.value)} placeholder={settingsVenue.reward5} />
            </label>
            <label>
              10th-visit reward — now "{settingsVenue.reward10}"
              <input value={reward10} onChange={(e) => setReward10(e.target.value)} placeholder={settingsVenue.reward10} />
            </label>
            <button className="pixel-btn btn-orange" onClick={saveSettings}>💾 SAVE SETTINGS</button>
          </>
        )}
      </div>
    </section>
  );
}
