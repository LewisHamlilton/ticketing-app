import { cn } from "cn";
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-white/[.08]", className)}
    />
  );
}
export function MovieCardSkeleton() {
  return (
    <div role="status" aria-label="Loading movie">
      <Skeleton className="aspect-[.69] rounded-2xl" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3 w-2/3" />
    </div>
  );
}
