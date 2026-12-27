import * as React from "react";
import { Slot } from "radix-ui";
import { cn } from "cn";

type Variant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
type Size = "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";

/** A screen has one filled button: the thing most people came to do. */
const LOOK: Record<Variant, string> = {
  default: "primary",
  destructive: "danger",
  outline: "",
  secondary: "",
  ghost: "ghost",
  link: "ghost",
};

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant; size?: Size; asChild?: boolean }) {
  const Part = asChild ? Slot.Root : "button";
  return (
    <Part
      data-slot="button"
      className={cn("btn", LOOK[variant], size.startsWith("icon") && "icon", size === "lg" && "large", className)}
      {...props}
    />
  );
}

export { Button };
