import { CardSkeleton } from "@/components/ui/skeleton"

export default function AdminLoading() {
  return (
    <div className="flex-1 p-6 space-y-4">
      <div className="h-6 w-48 rounded bg-neutral-200 animate-pulse mb-4 dark:bg-neutral-700" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
    </div>
  )
}
