import type { Metadata } from "next";
import { AssistFull } from "@/components/assist/full";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Truzo Assist",
  description: "Talk to Truzo Assist about live homes, deals and home loans.",
};

export default function AssistPage() {
  return <AssistFull />;
}
