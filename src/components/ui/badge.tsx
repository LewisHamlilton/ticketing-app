import type { HTMLAttributes } from "react";
import { cn } from "cn";
export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/12 bg-white/[.06] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white/75",
        className,
      )}
      {...props}
    />
  );
}
