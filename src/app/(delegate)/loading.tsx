import { CardSkeleton } from "@/components/ui/skeleton"

export default function DelegateLoading() {
  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <CardSkeleton />
        <CardSkeleton />
        <div className="grid grid-cols-2 gap-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>
  )
}
