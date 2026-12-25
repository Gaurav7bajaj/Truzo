export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-deal-page px-4 py-4 md:px-8">
      <div className="mx-auto max-w-[1400px]">
        <div className="h-[60px] animate-pulse rounded-xl bg-white/70" />
        <div className="mt-[14px] h-9 animate-pulse rounded-full bg-white/70" />
        <div className="mt-[14px] grid h-[400px] gap-[14px] md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
