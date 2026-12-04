import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-accent-strong text-white shadow-subtle hover:bg-accent-strong/90 active:bg-accent-strong/80",
        secondary:
          "border border-border-strong bg-surface-raised text-fg hover:border-border-accent hover:bg-surface-hover",
        ghost: "text-fg-muted hover:bg-surface-hover hover:text-fg",
        outline: "border border-border bg-transparent text-fg hover:bg-surface-hover",
        danger: "bg-danger text-white shadow-subtle hover:bg-danger/90",
        "danger-ghost": "text-danger hover:bg-danger-soft",
        link: "text-accent underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm md:h-12 md:px-6 md:text-base",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type BaseProps = VariantProps<typeof buttonVariants>;

export type ButtonProps = ComponentProps<"button"> & BaseProps;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "href"> &
  BaseProps & { href: string; external?: boolean };

export function ButtonLink({
  className,
  variant,
  size,
  href,
  external,
  ...props
}: ButtonLinkProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (external || /^https?:\/\//i.test(href)) {
    return (
      <a
        href={href}
        className={classes}
        rel="noreferrer noopener"
        target={external ? "_blank" : undefined}
        {...(props as ComponentProps<"a">)}
      />
    );
  }
  return <Link href={href} className={classes} {...props} />;
}
