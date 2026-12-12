export function WorkspaceSkeleton({
  variant = "dashboard",
}: { variant?: "dashboard" | "list" } = {}) {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-[87rem] space-y-4 p-4 sm:p-8">
      <span className="sr-only">جارٍ تحميل السجلات…</span>
      <div aria-hidden className="space-y-4">
        <div className="mahdar-skeleton h-40 rounded-xl sm:h-48" />
        {variant === "list" ? <>
          <div className="mahdar-skeleton h-12 max-w-lg rounded-xl" />
          <div className="space-y-4">
            {[0, 1, 2].map((item) => <div key={item} className="mahdar-skeleton h-24 rounded-xl" />)}
          </div>
        </> : <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className="mahdar-skeleton h-24 rounded-xl" />)}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="mahdar-skeleton h-48 rounded-xl" />
            <div className="mahdar-skeleton h-48 rounded-xl" />
          </div>
        </>}
      </div>
    </div>
  )
}
