export default function CollectionsLoading() {
  return (
    <div className="bg-page">
      <div className="h-[100svh] min-h-[720px] animate-pulse bg-night/80" />
      <div className="site-wrap mt-16 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="aspect-[16/10] animate-pulse rounded-[18px] bg-hairline" />
        ))}
      </div>
    </div>
  );
}
