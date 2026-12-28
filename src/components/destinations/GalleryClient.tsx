"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Film, ImageIcon, Video } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Modal,
  Select,
} from "@/components/ui";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import type { Destination, GalleryItem } from "@/types/database";

export function GalleryClient({
  items,
  destinations,
}: {
  items: GalleryItem[];
  destinations: Destination[];
}) {
  const { locale, dict } = useLocale();
  const [mediaFilter, setMediaFilter] = useState<"all" | "image" | "video">(
    "all"
  );
  const [destFilter, setDestFilter] = useState("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const destinationOptions = useMemo(
    () => [
      { value: "all", label: dict.gallery.allDestinations },
      ...destinations.map((d) => ({
        value: d.slug,
        label: pickLocalized(
          d as unknown as Record<string, unknown>,
          "name",
          locale
        ),
      })),
    ],
    [destinations, dict.gallery.allDestinations, locale]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (mediaFilter !== "all" && item.media_type !== mediaFilter) {
        return false;
      }
      if (destFilter !== "all" && item.destination_slug !== destFilter) {
        return false;
      }
      return true;
    });
  }, [items, mediaFilter, destFilter]);

  const photoItems = useMemo(
    () => filteredItems.filter((item) => item.media_type === "image"),
    [filteredItems]
  );

  const activePhoto =
    lightboxIndex !== null ? photoItems[lightboxIndex] ?? null : null;

  return (
    <div className="space-y-8">
      {/* Category & Destination Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mediaFilter === "all" ? "primary" : "outline"}
            onClick={() => setMediaFilter("all")}
          >
            {dict.gallery.filterAll}
          </Button>
          <Button
            size="sm"
            variant={mediaFilter === "image" ? "primary" : "outline"}
            onClick={() => setMediaFilter("image")}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.gallery.filterPhotos}</span>
          </Button>
          <Button
            size="sm"
            variant={mediaFilter === "video" ? "primary" : "outline"}
            onClick={() => setMediaFilter("video")}
          >
            <Video className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.gallery.filterVideos}</span>
          </Button>
        </div>

        <div className="w-full sm:w-64">
          <Select
            aria-label={dict.gallery.allDestinations}
            options={destinationOptions}
            value={destFilter}
            onChange={(e) => {
              setDestFilter(e.target.value);
              setLightboxIndex(null);
            }}
          />
        </div>
      </div>

      {/* Gallery Grid */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title={dict.common.emptyTitle}
          description={dict.common.emptyFallback}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const record = item as unknown as Record<string, unknown>;
            const title = pickLocalized(record, "title", locale);
            const caption = pickLocalized(record, "caption", locale);

            if (item.media_type === "video") {
              return (
                <Card key={item.id} className="overflow-hidden">
                  <div className="relative aspect-[16/10] w-full bg-forest">
                    {item.media_url ? (
                      <video
                        controls
                        poster={item.thumbnail_url ?? undefined}
                        className="h-full w-full object-cover"
                      >
                        <source src={item.media_url} />
                      </video>
                    ) : (
                      <div className="relative h-full w-full">
                        {item.thumbnail_url ? (
                          <Image
                            src={item.thumbnail_url}
                            alt={title}
                            fill
                            sizes="(max-width: 640px) 100vw, 33vw"
                            className="object-cover opacity-55"
                          />
                        ) : null}
                        <div className="relative z-10 flex h-full flex-col items-center justify-center p-4 text-center text-white">
                          <Film
                            className="h-8 w-8 text-gold"
                            aria-hidden="true"
                          />
                          <p className="mt-2 text-xs text-white/90">
                            {dict.gallery.videoPlaceholderNote}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <CardContent className="space-y-2 p-5">
                    <Badge variant="gold">{dict.gallery.filterVideos}</Badge>
                    <h2 className="text-base font-bold text-ink">{title}</h2>
                    {caption ? (
                      <p className="text-sm text-ink-muted">{caption}</p>
                    ) : null}
                  </CardContent>
                </Card>
              );
            }

            const photoIndex = photoItems.findIndex((p) => p.id === item.id);

            return (
              <Card
                key={item.id}
                className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(photoIndex)}
                  aria-label={`${dict.gallery.openLightbox}: ${title}`}
                  className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-forest-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <Image
                    src={item.media_url}
                    alt={title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>
                <CardContent className="space-y-1.5 p-5">
                  <h2 className="text-base font-bold text-ink">{title}</h2>
                  {caption ? (
                    <p className="text-sm text-ink-muted">{caption}</p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Image Lightbox Modal */}
      <Modal
        open={activePhoto !== null}
        onClose={() => setLightboxIndex(null)}
        title={
          activePhoto
            ? pickLocalized(
                activePhoto as unknown as Record<string, unknown>,
                "title",
                locale
              )
            : ""
        }
        description={
          activePhoto
            ? pickLocalized(
                activePhoto as unknown as Record<string, unknown>,
                "caption",
                locale
              )
            : undefined
        }
        maxWidthClass="max-w-4xl"
      >
        {activePhoto ? (
          <div className="space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-forest-soft">
              <Image
                src={activePhoto.media_url}
                alt={pickLocalized(
                  activePhoto as unknown as Record<string, unknown>,
                  "title",
                  locale
                )}
                fill
                className="object-cover"
              />
            </div>

            {photoItems.length > 1 ? (
              <div className="flex items-center justify-between">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + photoItems.length) % photoItems.length
                    )
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.gallery.previousImage}</span>
                </Button>
                <span className="text-xs font-medium text-ink-muted">
                  {(lightboxIndex ?? 0) + 1} / {photoItems.length}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % photoItems.length
                    )
                  }
                >
                  <span>{dict.gallery.nextImage}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
