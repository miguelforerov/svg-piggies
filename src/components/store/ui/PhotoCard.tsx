import { useEffect, useState } from "react";
import { refreshPublicProductImages } from "@/lib/public-product-images";

interface CardImage {
  id?: string;
  url: string;
  altText?: string | null;
  isPrimary?: boolean;
}

interface PhotoCardProps {
  images: CardImage[];
  title: string;
  slug?: string;
  href: string;
}

const placeholder = "/images/product-placeholder.jpg";
const photoDelay = 2000;

const PhotoCard = ({ images, title, slug, href }: PhotoCardProps) => {
  const primary = images.find((item) => item.isPrimary) ?? images[0];
  const orderedImages = primary
    ? [primary, ...images.filter((item) => item !== primary)]
    : [];
  const [imageIndex, setImageIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [recoveredUrls, setRecoveredUrls] = useState<Record<string, string>>({});
  const image = orderedImages[imageIndex] ?? primary;
  const src = image ? (recoveredUrls[image.id ?? image.url] ?? image.url) : placeholder;

  useEffect(() => {
    if (!hovered || imageIndex >= orderedImages.length - 1) return;
    const timer = window.setTimeout(() => setImageIndex((index) => index + 1), photoDelay);
    return () => window.clearTimeout(timer);
  }, [hovered, imageIndex, orderedImages.length]);

  useEffect(() => {
    setImageIndex(0);
    setHovered(false);
    setRecoveredUrls({});
  }, [images]);

  async function recover() {
    if (!image || src === placeholder) return;
    const key = image.id ?? image.url;
    if (!slug || !image.id) {
      setRecoveredUrls((current) => ({ ...current, [key]: placeholder }));
      return;
    }
    try {
      const refreshed = (await refreshPublicProductImages(slug)).find((item) => item.id === image.id);
      setRecoveredUrls((current) => ({
        ...current,
        [key]: refreshed?.url && refreshed.url !== src ? refreshed.url : placeholder,
      }));
    } catch {
      setRecoveredUrls((current) => ({ ...current, [key]: placeholder }));
    }
  }

  return (
    <div
      className="bg-white hover:border flex aspect-square w-full items-center overflow-hidden rounded-default"
      onMouseEnter={() => {
        if (orderedImages.length > 1) {
          setImageIndex(1);
          setHovered(true);
        }
      }}
      onMouseLeave={() => {
        setHovered(false);
        setImageIndex(0);
      }}
    >
      <a href={href} className="block h-full w-full">
        <img
          src={src}
          width={320}
          height={320}
          alt={image?.altText ?? title}
          onError={() => void recover()}
          className="h-full w-full object-cover"
        />
      </a>
    </div>
  );
};

export default PhotoCard;
