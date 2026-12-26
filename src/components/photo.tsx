import { photoSources } from "@/lib/photos";

type Props = {
  name: string;
  alt: string;
  /** How wide the photo shows at each screen size, so the browser picks the smallest file that fits. */
  sizes: string;
  priority?: boolean;
  className?: string;
};

export function Photo({ name, alt, sizes, priority = false, className = "" }: Props) {
  return (
    <img
      {...photoSources(name)}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`size-full object-cover ${className}`}
    />
  );
}
