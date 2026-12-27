import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({
  src,
  alt,
  className = '',
  style,
  loading = 'lazy',
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (errored || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAEAE6] p-6 text-center text-[#5F5F5B] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="mb-2 h-6 w-6 opacity-50" aria-hidden="true" />
        <span className="max-w-[20ch] font-mono text-[11px] leading-snug">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
      style={style}
    />
  );
}
