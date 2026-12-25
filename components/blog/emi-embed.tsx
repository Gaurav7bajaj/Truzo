"use client";

import { EmiControls } from "@/components/home/emi-controls";
import styles from "@/components/blog/blog.module.css";

export function EMICalculator({
  principal = 8_000_000,
  tenure = 20,
  rate = 8.5,
}: {
  principal?: number;
  tenure?: number;
  rate?: number;
}) {
  return (
    <div className={styles.emi}>
      <p className={styles.emiKicker}>HOME LOAN CALCULATOR</p>
      <p className={styles.emiTitle}>Estimate your EMI</p>
      <p className={styles.emiNote}>A reducing-balance read. The bank confirms the final figure.</p>
      <EmiControls principal={principal} tenure={tenure} rate={rate} />
    </div>
  );
}
