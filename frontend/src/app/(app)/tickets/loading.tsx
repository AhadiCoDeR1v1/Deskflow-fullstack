import { Skeleton } from '@/components/ui';

export default function TicketsLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading tickets">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 w-full" />
      {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
    </div>
  );
}
