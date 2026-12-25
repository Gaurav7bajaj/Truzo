import Image from "next/image";
import { cn } from "@/lib/utils";

export function Cover({
  src,
  alt,
  className,
  priority = false,
  preload = false,
  sizes,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  preload?: boolean;
  sizes: string;
}) {
  if (src.endsWith(".svg")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} width={1200} height={800} className={cn("h-full w-full", className?.includes("object-contain") ? "object-contain" : "object-cover", className)} />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      loading={preload ? undefined : priority ? "eager" : "lazy"}
      fetchPriority={priority || preload ? "high" : "auto"}
      className={cn(className?.includes("object-contain") ? "object-contain" : "object-cover", className)}
    />
  );
}
