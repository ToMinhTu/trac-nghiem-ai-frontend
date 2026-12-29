import { formatNumber } from '../lib/format.js';

// rating: { count, average }
export function StarRating({ rating }) {
  if (!rating.count) return <small>Chưa có đánh giá</small>;
  const average = formatNumber(Math.round(rating.average * 10) / 10);
  return (
    <span className="rating">
      <span className="stars" role="img" aria-label={`${average} trên 5 sao`}><i style={{ width: `${rating.average * 20}%` }}>★★★★★</i>★★★★★</span>
      <strong>{average}</strong>
      <span className="muted">{rating.count} đánh giá{rating.count < 3 && ', còn ít'}</span>
    </span>
  );
}
