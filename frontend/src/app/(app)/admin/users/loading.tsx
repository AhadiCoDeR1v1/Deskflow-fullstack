import { Skeleton } from '@/components/ui';

export default function UsersLoading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading users">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-4 w-96" />
      {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14" />)}
    </div>
  );
}
