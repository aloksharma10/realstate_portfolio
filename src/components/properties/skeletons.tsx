import { Skeleton } from "@/components/ui/skeleton"

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-border/70 bg-card">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-6 h-4 w-full" />
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="container-page py-12">
      <Skeleton className="mb-8 h-11 w-full" />
      <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="container-page pt-[calc(var(--header-offset)+2rem)] pb-24">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-12 w-2/3" />
      <div className="mt-8 grid h-[28rem] grid-cols-4 grid-rows-2 gap-2">
        <Skeleton className="col-span-4 row-span-2 rounded-none md:col-span-2" />
        <Skeleton className="hidden rounded-none md:block" />
        <Skeleton className="hidden rounded-none md:block" />
        <Skeleton className="hidden rounded-none md:block" />
        <Skeleton className="hidden rounded-none md:block" />
      </div>
      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    </div>
  )
}
