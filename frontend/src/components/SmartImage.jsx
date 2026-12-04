import { IMG_FALLBACK } from '../utils/imageFallback.js';

export default function SmartImage({ src, alt, className }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = IMG_FALLBACK;
      }}
    />
  );
}
