// src/shared/ui/ProductImage3D.tsx — Lazy-loaded 3D glassmorphic product photograph frame
import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { resolveProductImageSrc } from '../lib/productImage';

interface ProductImage3DProps {
  src?: string | null;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'card';
  className?: string;
  onClick?: () => void;
}

const SIZE_CLASSES: Record<NonNullable<ProductImage3DProps['size']>, string> = {
  xs: 'w-8 h-8 rounded-lg',
  sm: 'w-10 h-10 rounded-xl',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-24 h-24 rounded-2xl',
  card: 'w-full h-24 rounded-xl',
};

export const ProductImage3D: React.FC<ProductImage3DProps> = ({
  src,
  alt,
  size = 'sm',
  className = '',
  onClick,
}) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveProductImageSrc(src);

  const showImage = Boolean(resolved) && !failed;

  return (
    <div
      onClick={onClick}
      className={`product-card-img-frame relative overflow-hidden shrink-0 flex items-center justify-center bg-white dark:bg-white/95 border border-slate-200/90 dark:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_4px_12px_-3px_rgba(15,23,42,0.22)] group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_20px_-5px_rgba(16,185,129,0.3)] transition-all duration-200 ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Subtle 3D specular gloss overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/25 z-10" />
      {showImage ? (
        <img
          src={resolved}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
          <Package className={size === 'xs' ? 'w-3.5 h-3.5' : size === 'card' ? 'w-7 h-7' : 'w-4 h-4'} />
        </div>
      )}
    </div>
  );
};
