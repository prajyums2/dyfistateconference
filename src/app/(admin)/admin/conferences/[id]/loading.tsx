import { CardSkeleton } from "@/components/ui/skeleton"

export default function ConferenceDetailLoading() {
  return (
    <div className="flex-1 p-6 space-y-4">
      <div className="h-6 w-96 rounded bg-neutral-200 animate-pulse dark:bg-neutral-700 mb-2" />
      <div className="h-4 w-64 rounded bg-neutral-200 animate-pulse dark:bg-neutral-700 mb-6" />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
    </div>
  )
}
