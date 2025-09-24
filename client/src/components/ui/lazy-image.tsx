import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
  placeholder?: React.ReactNode;
  threshold?: number;
  onLoad?: () => void;
  onError?: () => void;
  sizes?: string;
  srcSet?: string;
}

export function LazyImage({
  src,
  alt,
  className,
  fallbackSrc,
  placeholder,
  threshold = 0.1,
  onLoad,
  onError,
  sizes,
  srcSet,
  ...props
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!imgRef.current) return;

    // Check if IntersectionObserver is supported
    if (!('IntersectionObserver' in window)) {
      setIsInView(true);
      return;
    }

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observerRef.current?.unobserve(entry.target);
        }
      },
      {
        threshold,
        rootMargin: '50px', // Start loading 50px before the image enters viewport
      }
    );

    observerRef.current.observe(imgRef.current);

    return () => {
      observerRef.current?.disconnect();
    };
  }, [threshold]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setHasError(true);
    onError?.();
  };

  const currentSrc = hasError ? fallbackSrc : src;
  const shouldLoad = isInView || isLoaded;

  return (
    <div ref={imgRef} className={cn('relative overflow-hidden', className)} {...props}>
      {shouldLoad && currentSrc && (
        <img
          src={currentSrc}
          alt={alt}
          sizes={sizes}
          srcSet={srcSet}
          className={cn(
            'transition-opacity duration-300',
            isLoaded ? 'opacity-100' : 'opacity-0',
            'w-full h-full object-cover'
          )}
          onLoad={handleLoad}
          onError={handleError}
          data-testid="lazy-image"
        />
      )}
      
      {!isLoaded && shouldLoad && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse" data-testid="lazy-image-skeleton">
          {placeholder || (
            <div className="flex items-center justify-center h-full">
              <div className="w-8 h-8 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      )}
      
      {!shouldLoad && (
        <div className="absolute inset-0 bg-gray-100" data-testid="lazy-image-placeholder" />
      )}
    </div>
  );
}

// Responsive image component with automatic WebP support
interface ResponsiveImageProps extends LazyImageProps {
  width: number;
  height: number;
  aspectRatio?: 'square' | 'video' | 'portrait' | 'landscape';
  quality?: number;
}

export function ResponsiveImage({
  src,
  alt,
  width,
  height,
  aspectRatio,
  quality = 80,
  className,
  ...props
}: ResponsiveImageProps) {
  // Generate responsive srcSet with different sizes
  const generateSrcSet = (baseSrc: string) => {
    const sizes = [0.5, 0.75, 1, 1.5, 2]; // Different scale factors
    return sizes
      .map(scale => {
        const scaledWidth = Math.round(width * scale);
        const scaledHeight = Math.round(height * scale);
        // In a real implementation, you'd integrate with an image service
        // For now, we'll use the original src with size parameters
        return `${baseSrc}?w=${scaledWidth}&h=${scaledHeight}&q=${quality} ${scaledWidth}w`;
      })
      .join(', ');
  };

  // Generate sizes attribute for responsive images
  const generateSizes = () => {
    return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';
  };

  const aspectRatioClass = {
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
    landscape: 'aspect-[4/3]',
  }[aspectRatio || 'square'];

  return (
    <LazyImage
      src={`${src}?w=${width}&h=${height}&q=${quality}`}
      srcSet={generateSrcSet(src)}
      sizes={generateSizes()}
      alt={alt}
      className={cn(aspectRatioClass, className)}
      {...props}
    />
  );
}

// Gallery image component with zoom functionality
interface GalleryImageProps extends ResponsiveImageProps {
  onZoom?: () => void;
  zoomable?: boolean;
}

export function GalleryImage({
  onZoom,
  zoomable = true,
  className,
  ...props
}: GalleryImageProps) {
  const handleClick = () => {
    if (zoomable && onZoom) {
      onZoom();
    }
  };

  return (
    <div className={cn('relative group', className)}>
      <ResponsiveImage
        {...props}
        className={cn(
          'cursor-pointer transition-transform duration-200',
          zoomable && 'hover:scale-105',
          className
        )}
        onClick={handleClick}
      />
      
      {zoomable && (
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <div className="bg-white/90 rounded-full p-2">
              <svg
                className="w-6 h-6 text-gray-800"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                data-testid="zoom-icon"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                />
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}