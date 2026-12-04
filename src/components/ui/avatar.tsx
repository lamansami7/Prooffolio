import { cn, initials } from "@/lib/utils";

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const dimensions = {
    sm: "size-7 text-[10px]",
    md: "size-9 text-xs",
    lg: "size-12 text-sm",
    xl: "size-20 text-xl",
  } as const;

  return (
    <span
      className={cn(
        "border-border bg-surface-raised text-fg-muted relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold",
        dimensions[size],
        className,
      )}
    >
      {/* Plain <img> keeps avatar sources flexible (GitHub, Supabase storage, data URLs). */}
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span aria-hidden="true">{initials(name) || "?"}</span>
      )}
    </span>
  );
}
