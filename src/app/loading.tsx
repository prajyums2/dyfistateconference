import { CardSkeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="flex-1 p-6 space-y-4">
      <SkeletonTitle />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
    </div>
  )
}

function SkeletonTitle() {
  return (
    <div className="space-y-2 mb-6">
      <div className="h-6 w-64 rounded bg-neutral-200 animate-pulse dark:bg-neutral-700" />
      <div className="h-4 w-96 rounded bg-neutral-200 animate-pulse dark:bg-neutral-700" />
    </div>
  )
}
