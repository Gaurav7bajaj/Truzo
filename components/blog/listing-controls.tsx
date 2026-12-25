"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { blogCategories } from "@/content/categories";
import styles from "@/components/blog/blog.module.css";

type SearchDoc = { slug: string; title: string; dek: string; tags: string[]; category: string };
type State = { category: string | null; query: string; visible: number };

let state: State = { category: null, query: "", visible: 12 };
const listeners = new Set<(next: State) => void>();

function publish(next: State) {
  state = next;
  listeners.forEach((listener) => listener(next));
}

export function ListingMast({ initialCategory, docs }: { initialCategory: string | null; docs: SearchDoc[] }) {
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState("");
  const fuseRef = useRef<{ search: (q: string) => { item: SearchDoc }[] } | null>(null);
  const active = blogCategories.find((item) => item.slug === category) ?? null;

  useEffect(() => {
    state = { category: initialCategory, query: "", visible: 12 };
    const onPop = () => {
      const match = /^\/blog\/category\/([^/]+)$/.exec(window.location.pathname);
      const slug = match ? match[1] : null;
      setCategory(slug);
      publish({ ...state, category: slug, visible: 12 });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initialCategory]);

  useEffect(() => {
    let cancelled = false;
    async function apply() {
      const needle = query.trim();
      let allowed: Set<string> | null = null;
      if (needle) {
        if (!fuseRef.current) {
          const { default: Fuse } = await import("fuse.js");
          fuseRef.current = new Fuse(docs, { keys: ["title", "dek", "tags"], threshold: 0.38, ignoreLocation: true });
        }
        allowed = new Set(fuseRef.current.search(needle).map((result) => result.item.slug));
      }
      if (cancelled) return;
      let matched = 0;
      for (const node of Array.from(document.querySelectorAll<HTMLElement>("[data-blog-card]"))) {
        const slug = node.dataset.blogCard ?? "";
        const inCategory = !category || node.dataset.category === category;
        const hit = inCategory && (!allowed || allowed.has(slug));
        if (hit) matched += 1;
        node.hidden = !hit || matched > state.visible;
      }
      const empty = document.querySelector<HTMLElement>("[data-blog-empty]");
      if (empty) empty.hidden = matched !== 0;
      const heading = document.querySelector<HTMLElement>("[data-blog-label]");
      if (heading) heading.textContent = active ? active.name : "articles";
      const counter = document.querySelector<HTMLElement>("[data-blog-count]");
      if (counter) counter.textContent = `${matched} ${matched === 1 ? "article" : "articles"}`;
      const more = document.querySelector<HTMLElement>("[data-blog-more]");
      if (more) more.hidden = matched <= state.visible;
    }
    void apply();
    const listener = () => void apply();
    listeners.add(listener);
    return () => {
      cancelled = true;
      listeners.delete(listener);
    };
  }, [active, category, docs, query]);

  function pick(event: MouseEvent<HTMLAnchorElement>, slug: string | null) {
    event.preventDefault();
    setCategory(slug);
    publish({ category: slug, query, visible: 12 });
    window.history.pushState(null, "", slug ? `/blog/category/${slug}` : "/blog");
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
  }

  return (
    <>
      <div className={styles.masthead}>
        <div>
          <p className={styles.kicker}>
            <span aria-hidden="true" />
            THE TRUZO JOURNAL
          </p>
          <h1 className={styles.mastTitle}>
            Buy smarter, <em>not slower</em>
          </h1>
          <p className={styles.intro}>
            Plain-language guides on prices, home loans, RERA and neighbourhoods — so you can say yes to the right deal before it&apos;s gone.
          </p>
        </div>
        <form className={styles.search} role="search" onSubmit={onSearch}>
          <input
            type="search"
            aria-label="Search articles"
            placeholder="Search guides, e.g. “stamp duty Noida”"
            value={query}
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              publish({ category, query: value, visible: 12 });
            }}
          />
          <button type="submit" aria-label="Search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
          </button>
        </form>
      </div>
      <nav className={styles.chips} aria-label="Categories">
        <Link href="/blog" className={styles.chip} aria-current={!category ? "page" : undefined} onClick={(event) => pick(event, null)}>
          All
        </Link>
        {blogCategories.map((item) => (
          <Link
            key={item.slug}
            href={`/blog/category/${item.slug}`}
            className={styles.chip}
            aria-current={category === item.slug ? "page" : undefined}
            onClick={(event) => pick(event, item.slug)}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      {active ? <p className={styles.categoryNote}>{active.description}</p> : null}
    </>
  );
}

export function LoadMore() {
  return (
    <button
      type="button"
      className={styles.loadMore}
      data-blog-more
      hidden
      onClick={() => publish({ ...state, visible: state.visible + 12 })}
    >
      Load more
    </button>
  );
}
