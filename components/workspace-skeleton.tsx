export function WorkspaceSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-[87rem] space-y-4 px-4 py-6 sm:px-7">
      <span className="sr-only">جارٍ تحميل السجلات…</span>
      <div aria-hidden className="space-y-4">
        <div className="mahdar-skeleton h-44 rounded-[1.4rem] sm:h-56" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="mahdar-skeleton h-24 rounded-xl" />)}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="mahdar-skeleton h-46 rounded-xl" />
          <div className="mahdar-skeleton h-46 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
