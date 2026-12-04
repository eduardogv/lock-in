import React from "react";
import { ImageIcon } from "lucide-react";
import { useSignedMediaUrl } from "../../lib/storage";

interface StorageImageProps {
  storagePath?: string | null;
  fallbackUrl?: string | null;
  alt: string;
  className?: string;
  onClick?: (resolvedSrc: string) => void;
}

export const StorageImage: React.FC<StorageImageProps> = ({
  storagePath,
  fallbackUrl,
  alt,
  className = "w-full h-32 object-cover",
  onClick,
}) => {
  const { data: signedUrl, isLoading } = useSignedMediaUrl(storagePath);
  const src = signedUrl || fallbackUrl || null;

  if (!src && isLoading && storagePath) {
    return (
      <div className={`${className} bg-surface-sunken animate-pulse flex items-center justify-center`}>
        <ImageIcon className="size-4 text-muted-foreground/40" />
      </div>
    );
  }

  if (!src) return null;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick(src);
        }}
        className="block w-full text-left overflow-hidden cursor-pointer focus-ring"
      >
        <img src={src} alt={alt} className={className} loading="lazy" />
      </button>
    );
  }

  return <img src={src} alt={alt} className={className} loading="lazy" />;
};
