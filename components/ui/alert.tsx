import * as React from "react";
import { cn } from "cn";
import { CircleAlert } from "lucide-react";

/** Said in place, beside what it is about: a problem in red, anything else in grey. */
function Alert({
  className,
  variant = "default",
  tone,
  children,
  ...props
}: React.ComponentProps<"div"> & { variant?: "default" | "destructive"; tone?: "good" | "warn" }) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn("callout", variant === "destructive" ? "error" : tone, className)}
      {...props}
    >
      {variant === "destructive" && <CircleAlert size={15} aria-hidden="true" />}
      {children}
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("callout-title", className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-description" className={className} {...props} />;
}

export { Alert, AlertTitle, AlertDescription };
