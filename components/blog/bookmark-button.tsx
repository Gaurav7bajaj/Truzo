export function BookmarkButton({ slug, title, className }: { slug: string; title: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      data-bookmark={slug}
      data-title={title}
      aria-pressed={false}
      aria-label={`Save ${title} to reading list`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17140E" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    </button>
  );
}
