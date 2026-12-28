"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useDisclosure } from "@/hooks/useDisclosure";
import type { DropdownItem } from "@/types/ui";

interface DropdownProps {
  label: string;
  items: DropdownItem[];
  align?: "left" | "right";
}

export function Dropdown({ label, items, align = "right" }: DropdownProps) {
  const { isOpen, toggle, close } = useDisclosure(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointer = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        close();
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, close]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3.5 py-2 text-sm font-semibold text-forest hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className={`absolute z-40 mt-2 w-52 rounded-xl border border-border bg-white p-1.5 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {items.map((item) => {
            const itemClass = `flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition-colors ${
              item.danger
                ? "text-red-700 hover:bg-red-50"
                : "text-ink hover:bg-forest-soft hover:text-forest"
            }`;

            if (item.href) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="menuitem"
                  onClick={close}
                  className={itemClass}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onSelect?.();
                  close();
                }}
                className={`cursor-pointer ${itemClass}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
