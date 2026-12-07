export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      aria-busy="true"
      className="space-y-7"
    >
      <div className="ss-skeleton h-64 rounded-[30px]" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="ss-panel space-y-4 p-5"
          >
            <div className="ss-skeleton size-9 rounded-xl" />
            <div className="ss-skeleton h-8 w-2/3 rounded-lg" />
            <div className="ss-skeleton h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>

      <div className="ss-panel space-y-5 p-6">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="ss-skeleton size-12 shrink-0 rounded-xl" />

            <div className="flex-1 space-y-3">
              <div className="ss-skeleton h-4 w-2/3 rounded" />
              <div className="ss-skeleton h-3 w-1/3 rounded" />
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">Loading SoulSync...</span>
    </div>
  );
}