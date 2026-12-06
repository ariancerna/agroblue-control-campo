import { CardSkeleton, KpiRowSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";

// Panel en carga: en celulares, el inicio móvil; en escritorio, el panel general.
export default function Cargando() {
  return (
    <>
      <div aria-busy="true" className="flex flex-col lg:hidden">
        <span className="sr-only" role="status">
          Cargando…
        </span>
        <div className="flex items-center gap-3 bg-linear-[139deg] from-hero-from from-7% to-hero-to to-79% px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[60px]">
          <Skeleton className="size-12 rounded-full bg-text-on-brand/15" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-40 bg-text-on-brand/15" />
            <Skeleton className="h-3.5 w-32 bg-text-on-brand/15" />
          </div>
          <Skeleton className="size-[42px] rounded-[12px] bg-text-on-brand/15" />
        </div>
        <div className="flex flex-col gap-5 px-5">
          <div className="-mt-11 flex justify-between gap-3 rounded-[18px] bg-bg-surface p-5 shadow-card">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <Skeleton className="h-7 w-10" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-[104px] rounded-[16px]" />
            <Skeleton className="h-[104px] rounded-[16px]" />
          </div>
          <Skeleton className="h-4 w-44" />
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-[76px] rounded-[14px]" />
          ))}
        </div>
      </div>

      <div className="hidden min-w-0 flex-col lg:flex">
        <PageSkeleton>
          <KpiRowSkeleton />
          <div className="flex flex-col items-start gap-5 xl:flex-row">
            <CardSkeleton className="xl:flex-1">
              <Skeleton className="h-52 w-full rounded-md" />
            </CardSkeleton>
            <CardSkeleton className="xl:w-[380px]" lineas={5} />
          </div>
          <div className="flex flex-col items-start gap-5 xl:flex-row">
            <CardSkeleton className="xl:flex-1" lineas={5} />
            <CardSkeleton className="xl:w-[380px]" lineas={4} />
          </div>
        </PageSkeleton>
      </div>
    </>
  );
}
