"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AskButton } from "@/components/assist/chrome";
import { BookmarkButton } from "@/components/blog/bookmark-button";
import { CompactDeal } from "@/components/blog/deal-bits";
import type { Heading } from "@/lib/blog";
import type { BlogDeal } from "@/lib/blog-deals";
import styles from "@/components/blog/blog.module.css";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div className={styles.progress} aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

export function ShareButtons({ title, url, slug }: { title: string; url: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  return (
    <div className={styles.share}>
      <a href={`https://wa.me/?text=${text}%20${link}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noopener noreferrer">
        X
      </a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          });
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
      <BookmarkButton slug={slug} title={title} className={styles.shareBookmark} />
    </div>
  );
}

export function TableOfContents({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.id ?? "");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const nodes = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [headings]);

  const list = (
    <ol>
      {headings.map((heading) => (
        <li key={heading.id} data-level={heading.level}>
          <a href={`#${heading.id}`} aria-current={active === heading.id ? "location" : undefined}>
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <div className={styles.tocMobile}>
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          On this page
          <span aria-hidden="true">{open ? "–" : "+"}</span>
        </button>
        {open ? list : null}
      </div>
      <nav className={styles.toc} aria-label="On this page">
        <p>On this page</p>
        {list}
      </nav>
    </>
  );
}

export function LiveDealsBox({ deals, slug }: { deals: BlogDeal[]; slug?: string }) {
  return (
    <div className={styles.liveBox} id="live-deals">
      <h2>Live deals for this topic</h2>
      {slug ? (
        <AskButton
          label="Ask Truzo about this topic"
          context={{ articleSlug: slug }}
          className="mb-3 inline-flex h-10 w-full items-center justify-center rounded-full border border-[#17140E] px-4 text-[13px] font-semibold"
        />
      ) : null}
      {deals.length ? (
        <div className={styles.liveStack}>
          {deals.slice(0, 3).map((deal) => (
            <CompactDeal key={deal.id} deal={deal} />
          ))}
        </div>
      ) : (
        <p className={styles.railEmpty}>No live deals match this topic right now.</p>
      )}
      <Link href="/" className={styles.dealLink}>
        See all deals →
      </Link>
    </div>
  );
}

export function Feedback({ slug, initial }: { slug: string; initial: { helpful: number; unhelpful: number } }) {
  const [counts, setCounts] = useState(initial);
  const [chosen, setChosen] = useState<"yes" | "no" | null>(null);

  function vote(helpful: boolean) {
    if (chosen) return;
    setChosen(helpful ? "yes" : "no");
    setCounts((current) => ({
      helpful: current.helpful + (helpful ? 1 : 0),
      unhelpful: current.unhelpful + (helpful ? 0 : 1),
    }));
    void fetch("/api/blog/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, helpful }),
    })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = (await response.json()) as { helpful: number; unhelpful: number };
        setCounts(payload);
      })
      .catch(() => undefined);
  }

  return (
    <div className={styles.feedback}>
      <p>Was this helpful?</p>
      <button type="button" aria-pressed={chosen === "yes"} onClick={() => vote(true)}>
        <span aria-hidden="true">👍</span> <span className="sr-only">Yes, helpful</span> <span>{counts.helpful}</span>
      </button>
      <button type="button" aria-pressed={chosen === "no"} onClick={() => vote(false)}>
        <span aria-hidden="true">👎</span> <span className="sr-only">No, not helpful</span> <span>{counts.unhelpful}</span>
      </button>
    </div>
  );
}

export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `truzo-blog-view:${slug}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void fetch("/api/blog/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => undefined);
  }, [slug]);
  return null;
}

export function ExpertCta({ city, locality }: { city: string; locality?: string }) {
  return (
    <section className={styles.cta}>
      <div className={styles.wrap}>
        <h2>Talk to a Truzo expert in {city}</h2>
        <p>A local expert can walk through the papers, the price and the next step with you.</p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("open-enquiry", { detail: { locality: locality ?? city } }))}
        >
          Talk to an expert
        </button>
      </div>
    </section>
  );
}
