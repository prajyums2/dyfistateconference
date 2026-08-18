import Link from "next/link"

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="mx-auto h-14 w-14 rounded-xl bg-red-600 flex items-center justify-center text-white text-2xl font-bold mb-6">
          D
        </div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-2">Page not found</h1>
        <p className="text-neutral-500 mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-red-600 px-6 text-sm font-medium text-white hover:bg-red-700 transition-colors"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}
