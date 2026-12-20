import { useState } from 'react';
import { useCraveStore } from './lib/store';
import type { Tab } from './types';
import MapScreen from './components/MapScreen';
import StampsScreen from './components/StampsScreen';
import RewardsScreen from './components/RewardsScreen';
import ProfileScreen from './components/ProfileScreen';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'map', label: 'MAP', icon: '🗺' },
  { key: 'stamps', label: 'STAMPS', icon: '★' },
  { key: 'rewards', label: 'REWARDS', icon: '🎁' },
  { key: 'profile', label: 'PROFILE', icon: '👤' },
];

// The whole app lives inside a chunky light-blue "tracker device" frame.
export default function App() {
  const store = useCraveStore();
  const [tab, setTab] = useState<Tab>('map');

  return (
    <div className="device">
      <header className="device-header">
        <div className="brand">
          <img className="brand-logo" src="/icons/icon.svg" alt="" width="58" height="58" />
          <div>
            <h1 className="logo">CRAVE<span>SAFAR</span></h1>
            <p className="tagline">EXPLORE. STAMP. GET REWARDED.</p>
          </div>
        </div>
        <span className={`mode-badge${store.demo ? ' demo' : ' live'}`}>
          {store.demo ? 'DEMO MODE' : 'LIVE'}
        </span>
      </header>

      <div className="ticker" aria-hidden="true">
        <span>
          ★ KURNOOL LAUNCH ★ 13 SPOTS ★ STAMP ON BILLS ABOVE ₹500 ★ 5TH &amp; 10TH VISIT REWARDS ★
          NH-44 FOOD TRAIL ★ MAX 2 NOTIFICATIONS/MONTH ★
        </span>
      </div>

      <main className="device-screen">
        {store.loading && <p className="empty">📡 CONNECTING…</p>}
        {store.error && <p className="result-bad">⚠ {store.error}</p>}
        {!store.loading && tab === 'map' && <MapScreen store={store} />}
        {!store.loading && tab === 'stamps' && <StampsScreen store={store} />}
        {!store.loading && tab === 'rewards' && <RewardsScreen store={store} />}
        {!store.loading && tab === 'profile' && <ProfileScreen store={store} />}
      </main>

      <nav className="bottom-nav" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`nav-btn${tab === t.key ? ' active' : ''}`}
            onClick={() => setTab(t.key)}
            aria-current={tab === t.key ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
