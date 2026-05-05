import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-full font-semibold uppercase tracking-[0.18em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--ink)] text-[var(--paper)] shadow-[0_20px_60px_rgba(19,18,15,0.16)] hover:-translate-y-0.5 hover:bg-[#26221d]",
        secondary:
          "border border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink)] hover:-translate-y-0.5 hover:border-[var(--accent)]",
        ghost:
          "border border-[var(--line)] bg-transparent text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]",
      },
      size: {
        sm: "h-10 px-4 text-[11px]",
        md: "h-11 px-5 text-xs",
        lg: "h-13 px-7 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonVariants = VariantProps<typeof buttonVariants>;

export function buttonClassName(props?: ButtonVariants, className?: string) {
  return cn(buttonVariants(props), className);
}
