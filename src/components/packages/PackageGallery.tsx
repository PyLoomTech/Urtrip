"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Modal } from "@/components/ui";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { GalleryImageRef } from "@/types/database";

export function PackageGallery({
  images,
  packageTitle,
}: {
  images: GalleryImageRef[];
  packageTitle: string;
}) {
  const { locale, dict } = useLocale();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-forest">
        {dict.packages.galleryHeading}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img, index) => {
          const alt =
            locale === "hi" && img.alt_hi ? img.alt_hi : img.alt_en || packageTitle;
          return (
            <button
              key={`${img.url}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-forest-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              aria-label={`${dict.gallery.openLightbox}: ${alt}`}
            >
              <Image
                src={img.url}
                alt={alt}
                fill
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          );
        })}
      </div>

      <Modal
        open={activeImage !== null}
        onClose={() => setActiveIndex(null)}
        title={
          activeImage
            ? locale === "hi" && activeImage.alt_hi
              ? activeImage.alt_hi
              : activeImage.alt_en || packageTitle
            : ""
        }
        maxWidthClass="max-w-3xl"
      >
        {activeImage ? (
          <div className="space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-forest-soft">
              <Image
                src={activeImage.url}
                alt={activeImage.alt_en || packageTitle}
                fill
                className="object-cover"
              />
            </div>
            {images.length > 1 ? (
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + images.length) % images.length
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-forest hover:bg-surface-subtle"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.gallery.previousImage}</span>
                </button>
                <span className="text-xs text-ink-muted">
                  {(activeIndex ?? 0) + 1} / {images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % images.length
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-forest hover:bg-surface-subtle"
                >
                  <span>{dict.gallery.nextImage}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
