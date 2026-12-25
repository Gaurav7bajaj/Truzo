"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <SessionProvider>
      <QueryClientProvider client={client}>
        {children}
        <Toaster
          theme="light"
          position="top-center"
          toastOptions={{
            style: {
              background: "#F7F4EE",
              color: "#1C1C1A",
              border: "1px solid #D9C29A",
              borderRadius: "12px",
            },
          }}
        />
      </QueryClientProvider>
    </SessionProvider>
  );
}
