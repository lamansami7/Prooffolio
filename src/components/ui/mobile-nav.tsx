"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mobile navigation sheet.
 *
 * Closes on link click, Escape and backdrop click, moves focus into the sheet
 * when it opens, traps Tab inside it, and returns focus to the trigger on close.
 */
export function MobileNav({
  items,
  footer,
  title = "Menu",
}: {
  items: NavItem[];
  footer?: ReactNode;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();
    const trigger = triggerRef.current;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (element) => element.offsetParent !== null,
      );
      if (focusable.length === 0) return;

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Open ${title.toLowerCase()}`}
        className="border-border text-fg-muted hover:bg-surface-hover hover:text-fg inline-flex size-9 items-center justify-center rounded-md border transition-colors"
      >
        <Menu className="size-4" aria-hidden="true" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[70]">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="animate-reveal border-border bg-canvas-elevated shadow-lifted absolute inset-y-0 right-0 flex w-[min(20rem,calc(100vw-2rem))] flex-col border-l"
          >
            <div className="border-border flex items-center justify-between border-b p-4">
              <div className="flex items-center gap-2">
                <LogoMark className="size-6" />
                <span className="text-sm font-semibold">{title}</span>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="text-fg-muted hover:bg-surface-hover hover:text-fg inline-flex size-8 items-center justify-center rounded-md"
                aria-label="Close menu"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3">
              <ul className="space-y-1">
                {items.map((item) => {
                  const active =
                    pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "block rounded-lg px-3 py-2.5 text-sm transition-colors",
                          active
                            ? "bg-surface-hover text-fg font-medium"
                            : "text-fg-muted hover:bg-surface-hover/70 hover:text-fg",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {footer ? <div className="border-border border-t p-4">{footer}</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
