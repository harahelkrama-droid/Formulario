import React, { useEffect, useRef, useState } from 'react';
import { getInitials } from '../data';

interface CharacterAvatarProps {
  name: string;
  imageUrls?: string[];
  color: string;
  bgFrom: string;
  bgTo: string;
  sizeClassName?: string;
  textClassName?: string;
  roundedClassName?: string;
  ringColor?: string;
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  name,
  imageUrls,
  color,
  bgFrom,
  bgTo,
  sizeClassName = 'h-14 w-14',
  textClassName = 'text-base',
  roundedClassName = 'rounded-lg',
  ringColor,
}) => {
  const initials = getInitials(name);
  const urlsKey = imageUrls?.join('|') ?? '';
  const [urlIndex, setUrlIndex] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);
  const loadedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!imageUrls || imageUrls.length === 0) {
      setUrlIndex(0);
      setImageLoaded(false);
      loadedUrlRef.current = null;
      return;
    }

    // Keep showing the already-loaded image if live portrait sync refreshes URLs
    if (loadedUrlRef.current) {
      const existingIdx = imageUrls.indexOf(loadedUrlRef.current);
      if (existingIdx !== -1) {
        setUrlIndex(existingIdx);
        setImageLoaded(true);
        return;
      }
    }

    setUrlIndex(0);
    setImageLoaded(false);
  }, [urlsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeUrl =
    imageUrls && urlIndex < imageUrls.length ? imageUrls[urlIndex] : null;

  const handleImageLoad = () => {
    loadedUrlRef.current = activeUrl;
    setImageLoaded(true);
  };

  const handleImageError = () => {
    if (loadedUrlRef.current === activeUrl) {
      loadedUrlRef.current = null;
    }
    setImageLoaded(false);
    setUrlIndex((prev) => prev + 1);
  };

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-white/10 font-display font-bold tracking-tight text-white ${sizeClassName} ${textClassName} ${roundedClassName}`}
      style={{
        background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)`,
        boxShadow: ringColor ? `inset 0 0 0 1px ${ringColor}` : undefined,
      }}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path d="M0 10V0h10M48 38v10H38" stroke={color} strokeWidth="2" />
        <circle
          cx="24"
          cy="24"
          r="17"
          stroke={color}
          strokeWidth="0.75"
          strokeDasharray="3 4"
          opacity="0.45"
        />
      </svg>

      <span
        className={`relative z-0 transition-opacity duration-200 ${
          imageLoaded ? 'opacity-0' : 'opacity-100'
        }`}
        style={{ color: '#F8FAFC' }}
      >
        {initials}
      </span>

      {activeUrl && (
        <img
          key={activeUrl}
          src={activeUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={`absolute inset-0 z-10 h-full w-full object-cover object-top transition-opacity duration-200 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
