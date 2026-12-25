"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { DirectoryBank, DirectoryDeveloper } from "@/lib/home-directory";
import styles from "./urgency-home.module.css";

function Flyout({
  className,
  role,
  label,
  clamp = true,
  children,
}: {
  className: string;
  role: "menu" | "dialog";
  label: string;
  clamp?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!clamp || !node) return;

    function place() {
      if (!node) return;
      node.style.transform = "";
      const rect = node.getBoundingClientRect();
      let shiftY = 0;
      let shiftX = 0;
      const barHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--assist-bar-h")) || 0;
      const topLimit = 72 + barHeight + 8;
      const bottomLimit = window.innerHeight - (window.innerWidth < 768 ? 88 : 12);
      if (rect.bottom > bottomLimit) shiftY = bottomLimit - rect.bottom;
      if (rect.top + shiftY < topLimit) shiftY = topLimit - rect.top;
      if (rect.right > window.innerWidth - 12) shiftX = window.innerWidth - 12 - rect.right;
      if (rect.left + shiftX < 12) shiftX = 12 - rect.left;
      if (shiftX || shiftY) node.style.transform = `translate(${shiftX}px, ${shiftY}px)`;
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [clamp]);

  return (
    <div ref={ref} className={className} role={role} aria-label={label}>
      {children}
    </div>
  );
}

export function DeveloperRail({ developers }: { developers: DirectoryDeveloper[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  function keepOpen() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }

  function closeSoon() {
    keepOpen();
    closeTimer.current = window.setTimeout(() => {
      setOpen(null);
      setPlace(null);
    }, 160);
  }

  return (
    <aside className={`${styles.partnerRail} ${styles.partnerRailLeft}`} aria-label="Developers" onMouseEnter={keepOpen} onMouseLeave={closeSoon}>
      <p className={styles.partnerRailLabel}>Developers</p>
      {developers.map((developer) => {
        const active = open === developer.slug;
        const locality = developer.localities.find((item) => item.name === place) ?? null;
        return (
          <div
            key={developer.slug}
            className={styles.partnerItem}
            onMouseEnter={() => {
              keepOpen();
              setOpen(developer.slug);
              setPlace(null);
            }}
          >
            <button
              type="button"
              className={styles.partnerLogo}
              style={{ background: developer.color }}
              aria-expanded={active}
              aria-label={`${developer.name} projects`}
              onFocus={() => {
                setOpen(developer.slug);
                setPlace(null);
              }}
              onClick={() => {
                setOpen(developer.slug);
                setPlace(null);
              }}
            >
              <span>{developer.mark}</span>
            </button>
            {active ? (
              <Flyout className={styles.partnerFlyout} role="menu" label={`${developer.name} localities`}>
                <p className={styles.partnerFlyoutTitle}>{developer.name}</p>
                <p className={styles.partnerFlyoutNote}>Sample localities and projects</p>
                {developer.localities.map((item) => (
                  <div
                    key={item.name}
                    className={styles.partnerPlace}
                    onMouseEnter={() => setPlace(item.name)}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className={styles.partnerPlaceButton}
                      aria-expanded={place === item.name}
                      onFocus={() => setPlace(item.name)}
                      onClick={() => setPlace(item.name)}
                    >
                      <span>{item.name}</span>
                      <small>{item.city}</small>
                    </button>
                    {locality?.name === item.name ? (
                      <Flyout className={`${styles.partnerFlyout} ${styles.partnerProjects}`} role="menu" label={`${item.name} projects`} clamp={false}>
                        <p className={styles.partnerFlyoutTitle}>{item.name}</p>
                        {item.projects.map((project) => (
                          <p key={project} className={styles.partnerProject}>
                            {project}
                          </p>
                        ))}
                      </Flyout>
                    ) : null}
                  </div>
                ))}
              </Flyout>
            ) : null}
          </div>
        );
      })}
    </aside>
  );
}

export function BankRail({ banks }: { banks: DirectoryBank[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  function keepOpen() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }

  function closeSoon() {
    keepOpen();
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  }

  return (
    <aside className={`${styles.partnerRail} ${styles.partnerRailRight}`} aria-label="Home loan banks" onMouseEnter={keepOpen} onMouseLeave={closeSoon}>
      <p className={styles.partnerRailLabel}>Banks</p>
      {banks.map((bank) => {
        const active = open === bank.slug;
        return (
          <div
            key={bank.slug}
            className={styles.partnerItem}
            onMouseEnter={() => {
              keepOpen();
              setOpen(bank.slug);
            }}
          >
            <button
              type="button"
              className={styles.partnerBank}
              style={{ background: bank.color }}
              aria-expanded={active}
              aria-label={`${bank.name} loan details`}
              onFocus={() => setOpen(bank.slug)}
              onClick={() => setOpen(bank.slug)}
            >
              <span>{bank.mark}</span>
            </button>
            {active ? (
              <Flyout className={`${styles.partnerFlyout} ${styles.partnerBankCard}`} role="dialog" label={`${bank.name} loan details`}>
                <p className={styles.partnerFlyoutTitle}>{bank.name}</p>
                <p className={styles.partnerRate}>
                  {bank.rateFrom != null && bank.rateTo != null ? `${bank.rateFrom.toFixed(2)}% – ${bank.rateTo.toFixed(2)}%` : "Rate on request"}
                </p>
                <p className={styles.partnerFlyoutNote}>Sample home-loan rate</p>
                <dl className={styles.partnerFacts}>
                  <div className={styles.partnerFact}>
                    <dt>Processing fee</dt>
                    <dd>{bank.feeLabel}</dd>
                  </div>
                  <div className={styles.partnerFact}>
                    <dt>Tenure</dt>
                    <dd>Up to {bank.tenureYears} years</dd>
                  </div>
                  <div className={styles.partnerFact}>
                    <dt>Loan to value</dt>
                    <dd>Up to {bank.ltvPercent}%</dd>
                  </div>
                  <div className={styles.partnerFact}>
                    <dt>Truzo benefit</dt>
                    <dd>{bank.benefit}</dd>
                  </div>
                </dl>
                <p className={styles.partnerFlyoutTitle}>Partnered developers</p>
                {bank.developers.length ? (
                  <ul className={styles.partnerDevs}>
                    {bank.developers.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.partnerFlyoutNote}>No approved projects in this catalogue.</p>
                )}
              </Flyout>
            ) : null}
          </div>
        );
      })}
    </aside>
  );
}
