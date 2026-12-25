import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardBody } from "@/components/ui/card";
import { homeForRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect(homeForRole(session.user.role));

  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-16 sm:py-24">
      <p className="font-devanagari text-pine-700">स्वागत है</p>
      <h1 className="mt-2 font-display text-5xl text-pine-900">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-ink-500">
        Sign in with your mobile number. We send a one-time password.
      </p>
      <Card className="mt-8">
        <CardBody>
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardBody>
      </Card>
    </section>
  );
}
