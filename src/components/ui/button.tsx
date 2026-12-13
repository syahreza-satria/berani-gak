import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** shadcn/ui button with a chunky, pressable edge for touch play. */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl font-bold transition-[transform,box-shadow,background-color,filter] outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        outline: "border-2 border-input bg-card text-foreground hover:bg-accent",
        ghost: "text-foreground hover:bg-accent",
        destructive: "bg-destructive text-destructive-foreground",
        success: "bg-success text-success-foreground",
        truth: "bg-truth text-white",
        dare: "bg-dare text-white",
      },
      size: {
        default: "h-12 px-5 text-base",
        sm: "h-10 px-4 text-sm",
        lg: "h-16 px-8 text-xl",
        icon: "size-11",
      },
      raised: {
        true: "shadow-[0_5px_0_rgb(41_20_82/0.25)] hover:brightness-110 active:translate-y-1 active:shadow-[0_1px_0_rgb(41_20_82/0.25)]",
        false: "active:scale-[0.97]",
      },
    },
    compoundVariants: [],
    defaultVariants: { variant: "default", size: "default" },
  },
);

const FLAT = new Set(["outline", "ghost"]);

export function Button({
  className,
  variant,
  size,
  raised,
  asChild = false,
  type,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      data-slot="button"
      className={cn(
        buttonVariants({ variant, size, raised: raised ?? !FLAT.has(variant ?? "default") }),
        className,
      )}
      type={asChild ? undefined : (type ?? "button")}
      {...props}
    />
  );
}
