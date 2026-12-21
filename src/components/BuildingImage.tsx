import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { ENHANCED_BUILDING_IMAGE } from '../types';

interface BuildingImageProps {
  className?: string;
  alt?: string;
  cropClass?: string;
  absoluteFill?: boolean;
}

/**
 * Displays the enhanced Advika Boys PG facade photo cleanly cropped
 * to showcase the modern lit exterior and twilight sky without lower signage clutter.
 */
export function BuildingImage({
  className = '',
  alt = 'Advika Boys PG building exterior at dusk',
  cropClass = 'scale-[1.22] object-[50%_20%]',
  absoluteFill = false,
}: BuildingImageProps) {
  const [failed, setFailed] = useState(false);
  const posClass = absoluteFill ? 'absolute inset-0 w-full h-full' : 'relative';

  if (failed) {
    return (
      <div
        className={`${posClass} overflow-hidden bg-gradient-to-br from-[#081529] via-[#0F2544] to-[#1E447A] flex items-center justify-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-2 text-white/80">
          <Building2 className="w-10 h-10" />
          <span className="text-sm font-medium tracking-wide">Advika Boys PG</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`${posClass} overflow-hidden bg-[#081529] ${className}`}>
      <img
        src={ENHANCED_BUILDING_IMAGE}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover origin-top ${cropClass}`}
      />
    </div>
  );
}
