import React, { useState, useRef, useEffect, memo } from "react";
import { useCloudinary } from "../../hooks/useCloudinary";

interface ImageProps {
  src: string;
  alt: string;
  aspectRatio?: "1:1" | "3:4" | "2:3" | "4:5";
  className?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: () => void;
  loading?: "lazy" | "eager" | "progressive";
  sizes?: string;
  lazy?: boolean; // For backward compatibility
}

const ImageOptimizer: React.FC<ImageProps> = memo(
  ({
    src,
    alt,
    aspectRatio = "3:4",
    className,
    style,
    onLoad,
    onError,
    loading = "lazy",
    sizes = "(max-width: 600px) 50vw, (max-width: 1200px) 33vw, 25vw",
    lazy = true,
  }) => {
    const [imageSrc, setImageSrc] = useState<string>("");
    const [isLoaded, setIsLoaded] = useState(false);
    const [isInView, setIsInView] = useState(false);
    const [showProgressive, setShowProgressive] = useState(false);
    const imageRef = useRef<HTMLImageElement>(null);
    const optimizedUrls = useCloudinary(src, aspectRatio);

    const loadingMode =
      loading === "progressive"
        ? "progressive"
        : lazy === false
          ? "eager"
          : "lazy";

    useEffect(() => {
      if (loadingMode === "eager") {
        setIsInView(true);
        return;
      }

      // Use a more efficient intersection observer with larger root margin
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        },
        // Start well before the image scrolls in, so it is there on arrival.
        { rootMargin: "800px" }
      );

      if (imageRef.current) {
        observer.observe(imageRef.current);
      }

      return () => observer.disconnect();
    }, [loadingMode]);

    useEffect(() => {
      if (!isInView || !src) return;

      if (loadingMode === "progressive") {
        const progressiveUrl = optimizedUrls?.progressive || src;
        setImageSrc(progressiveUrl);
        setShowProgressive(true);

        const fullImage = new Image();
        fullImage.onload = () => {
          const optimizedUrl = optimizedUrls?.thumbnail || src;
          setImageSrc(optimizedUrl);
          setShowProgressive(false);
          setIsLoaded(true);
          onLoad?.();
        };
        fullImage.onerror = () => {
          setImageSrc(src);
          setShowProgressive(false);
          setIsLoaded(true);
          onError?.();
        };
        fullImage.src = optimizedUrls?.thumbnail || src;
      } else {
        const optimizedUrl = optimizedUrls?.thumbnail || src;
        setImageSrc(optimizedUrl);
      }
    }, [isInView, src, loadingMode, onLoad, onError, optimizedUrls]);

    // A cached image can finish before React attaches onLoad; catch it.
    useEffect(() => {
      const img = imageRef.current;
      if (img && imageSrc && img.complete && img.naturalWidth > 0) {
        setIsLoaded(true);
      }
    }, [imageSrc]);

    const handleLoad = () => {
      if (!isLoaded) {
        setIsLoaded(true);
        onLoad?.();
      }
    };

    const handleError = () => {
      if (imageSrc !== src) {
        setImageSrc(src);
      } else {
        onError?.();
      }
    };

    const progressiveStyles =
      loadingMode === "progressive"
        ? {
            position: "absolute" as const,
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover" as const,
            filter: showProgressive ? "blur(20px)" : "none",
            transform: showProgressive ? "scale(1.1)" : "scale(1)",
            transition: isLoaded
              ? "filter 0.3s ease-out, transform 0.3s ease-out"
              : "none",
          }
        : {};

    const standardStyles =
      loadingMode !== "progressive"
        ? {
            // A short fade from the dark placeholder. No blur: a blurred
            // stand-in reads as a broken image while it waits.
            opacity: isLoaded ? 1 : 0,
            transition: "opacity 0.25s ease-out",
          }
        : {};

    const imageElement = (
      <img
        ref={imageRef}
        // Only set src once a real URL is chosen — an empty src="" fires the
        // browser error event, which would race handleError into swapping in
        // the raw un-optimized URL.
        src={imageSrc || undefined}
        srcSet={isInView ? optimizedUrls?.srcSet : undefined}
        sizes={isInView && optimizedUrls?.srcSet ? sizes : undefined}
        alt={alt}
        className={className}
        style={{
          ...style,
          ...progressiveStyles,
          ...standardStyles,
        }}
        onLoad={handleLoad}
        onError={handleError}
        loading={loadingMode === "progressive" ? "lazy" : loadingMode}
      />
    );

    if (loadingMode === "progressive") {
      return (
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          {imageElement}
        </div>
      );
    }

    return imageElement;
  }
);

ImageOptimizer.displayName = "ImageOptimizer";

export default ImageOptimizer;
