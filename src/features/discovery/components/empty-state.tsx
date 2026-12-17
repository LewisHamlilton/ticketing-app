import { Film } from "lucide-react";

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[.02] px-5 py-8 text-center">
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-white/[.06] text-white/45">
        <Film aria-hidden="true" className="size-5" />
      </span>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-5 text-white/45">
        {children}
      </p>
    </div>
  );
}
