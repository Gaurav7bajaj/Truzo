import { Cover } from "@/components/home/cover";
import { GalleryClient } from "@/components/project/gallery-client";
import type { DetailMedia } from "@/lib/project-detail";

export function ProjectGallery({ media, name }: { media: DetailMedia[]; name: string }) {
  const photos = media.filter((item) => item.type === "PHOTO");
  const first = photos[0];
  return (
    <GalleryClient
      media={media}
      name={name}
      hero={
        <Cover
          src={first?.url ?? "/media/fallback-home.svg"}
          alt={first?.caption ?? name}
          sizes="(max-width: 767px) 100vw, 820px"
          priority
          preload
        />
      }
    />
  );
}
