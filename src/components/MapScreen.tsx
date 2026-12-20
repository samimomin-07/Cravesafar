import { useEffect, useMemo, useState } from 'react';
import type { CategoryFilter, Venue } from '../types';
import type { CraveStore } from '../lib/store';
import StampCard from './StampCard';
import Mascot from './Mascot';

const FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'ALL SPOTS' },
  { key: 'cafe', label: 'CAFES' },
  { key: 'restaurant', label: 'RESTAURANTS' },
  { key: 'offers', label: 'OFFERS' },
];

function matches(venue: Venue, filter: CategoryFilter, store: CraveStore): boolean {
  if (filter === 'all') return true;
  if (filter === 'cafe') return venue.category === 'cafe' || venue.category === 'dessert';
  if (filter === 'restaurant') return venue.category === 'restaurant';
  // Offers: reward unlocked or one stamp away from the 5th-visit reward.
  const count = store.countFor(venue.id);
  return count >= 4;
}

export default function MapScreen({ store }: { store: CraveStore }) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanPhase, setScanPhase] = useState<'scanning' | 'found' | 'done'>('scanning');

  // Opening radar scan: "LOCATION UNKNOWN…" → ring locks on → "NEW CAFE FOUND".
  useEffect(() => {
    const t1 = setTimeout(() => setScanPhase('found'), 1800);
    const t2 = setTimeout(() => setScanPhase('done'), 3400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const visible = useMemo(
    () => store.venues.filter((v) => matches(v, filter, store)),
    [store, filter]
  );
  const selected = store.venues.find((v) => v.id === selectedId) ?? null;
  const trailVenues = store.venues.filter((v) => v.trail === 'NH-44 Food Trail');

  return (
    <section className="screen map-screen">
      <div className="map-wrap">
        {/* orange category side tabs */}
        <div className="side-tabs" role="tablist" aria-label="Categories">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              className={`side-tab${filter === f.key ? ' active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="map" aria-label="Stylised map of Kurnool venues">
          <div className="map-status">
            {scanPhase === 'scanning' && '📡 LOCATION UNKNOWN… SCANNING KURNOOL'}
            {scanPhase === 'found' && '🎯 NEW CAFE FOUND!'}
            {scanPhase === 'done' && `📍 KURNOOL · ${visible.length} SPOTS`}
          </div>

          {scanPhase === 'scanning' && <div className="radar" aria-hidden="true" />}
          {scanPhase !== 'scanning' && <div className="target-ring" aria-hidden="true" />}

          {/* NH-44 Food Trail dashed route */}
          <svg className="trail-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline
              points={trailVenues.map((v) => `${v.pinX},${v.pinY}`).join(' ')}
              fill="none"
              stroke="#ffd23f"
              strokeWidth="0.7"
              strokeDasharray="2 2"
              opacity="0.8"
            />
          </svg>
          <span className="trail-label">NH-44 FOOD TRAIL</span>

          {visible.map((venue) => (
            <button
              key={venue.id}
              className={`pin cat-${venue.category}${selectedId === venue.id ? ' selected' : ''}`}
              style={{ left: `${venue.pinX}%`, top: `${venue.pinY}%` }}
              onClick={() => setSelectedId(venue.id)}
              aria-label={`${venue.name}, ${venue.area}`}
              title={venue.name}
            >
              <span className="pin-dot" />
              <span className="pin-name">{venue.name.split('—')[0].trim()}</span>
            </button>
          ))}

          <div className="mascot-corner">
            <Mascot size={52} />
          </div>
        </div>
      </div>

      {selected ? (
        <article className="venue-detail">
          <button className="close-btn" onClick={() => setSelectedId(null)} aria-label="Close venue details">
            ✕
          </button>
          <p className="chip-row">
            <span className="chip chip-status">LAUNCH TARGET · ONBOARDING</span>
            {selected.trail && <span className="chip chip-trail">{selected.trail.toUpperCase()}</span>}
            <span className="chip">{selected.category.toUpperCase()}</span>
          </p>
          <h2>{selected.name}</h2>
          <p className="venue-highlights">{selected.highlights}</p>
          <ul className="venue-meta">
            <li>📍 {selected.address}</li>
            <li>🕒 {selected.timings ?? 'Timings to confirm with owner'}</li>
            {selected.rating !== null && (
              <li>
                ⭐ {selected.rating.toFixed(1)}
                {selected.ratingCount ? ` (${selected.ratingCount.toLocaleString('en-IN')} ratings)` : ''}
              </li>
            )}
          </ul>
          <StampCard venue={selected} count={store.countFor(selected.id)} />
          <a
            className="pixel-btn btn-green directions"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected.name + ' ' + selected.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            ▶ DIRECTIONS
          </a>
        </article>
      ) : (
        <p className="hint">Tap a glowing pin to inspect a spot. Collect stamps, unlock rewards!</p>
      )}

      <h3 className="list-title">ALL SPOTS · KURNOOL ({visible.length})</h3>
      <ul className="venue-list">
        {visible.map((venue) => (
          <li key={venue.id}>
            <button className="venue-row" onClick={() => setSelectedId(venue.id)}>
              <span className={`row-dot cat-${venue.category}`} aria-hidden="true" />
              <span className="row-main">
                <strong>{venue.name}</strong>
                <small>
                  {venue.area}
                  {venue.trail ? ` · ${venue.trail}` : ''} · {store.countFor(venue.id)}/10 stamps
                </small>
              </span>
              <span className="row-reward">5TH: {venue.reward5}</span>
            </button>
          </li>
        ))}
        {visible.length === 0 && (
          <li className="empty">No offers unlocked yet — get to 4 stamps somewhere and it appears here.</li>
        )}
      </ul>
    </section>
  );
}
