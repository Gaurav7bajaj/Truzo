import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-5xl text-pine-900">This page is not on the map.</h1>
      <p className="mt-3 text-sm text-ink-500">The address may have changed, or the home was never listed.</p>
      <Link href="/" className="mt-6 inline-block">
        <Button>Back home</Button>
      </Link>
    </section>
  );
}
