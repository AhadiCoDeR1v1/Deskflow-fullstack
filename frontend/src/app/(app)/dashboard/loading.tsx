import { Skeleton } from '@/components/ui';

export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="mb-2 h-8 w-56" />
      <Skeleton className="mb-6 h-4 w-80" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28" />)}
      </div>
      <Skeleton className="mt-10 mb-3 h-6 w-48" />
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-16" />)}
      </div>
    </div>
  );
}
