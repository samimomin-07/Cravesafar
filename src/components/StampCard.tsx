import type { Venue } from '../types';

// 10-slot stamp card. The newest stamp "slams in" via CSS animation
// (key includes the count so the animation replays when a stamp is added).
export default function StampCard({ venue, count }: { venue: Venue; count: number }) {
  return (
    <div className="stamp-card" aria-label={`${count} of 10 stamps at ${venue.name}`}>
      <div className="stamp-card-head">
        <span>{venue.name.toUpperCase()}</span>
        <span className="stamp-count">{count}/10</span>
      </div>
      <div className="stamp-slots">
        {Array.from({ length: 10 }, (_, i) => {
          const filled = i < count;
          const isRewardSlot = i === 4 || i === 9;
          return (
            <div
              key={`${i}-${filled ? count : 0}`}
              className={`slot${filled ? ' filled' : ''}${isRewardSlot ? ' reward-slot' : ''}${
                filled && i === count - 1 ? ' slam' : ''
              }`}
              title={i === 4 ? venue.reward5 : i === 9 ? venue.reward10 : `Visit ${i + 1}`}
            >
              {filled ? '★' : isRewardSlot ? '🎁' : i + 1}
            </div>
          );
        })}
      </div>
      <div className="stamp-card-foot">
        <span>5TH → {venue.reward5}</span>
        <span>10TH → {venue.reward10}</span>
      </div>
      <p className="rule-line">Stamp on bills above ₹{venue.minBill} · owner sets the minimum</p>
    </div>
  );
}
