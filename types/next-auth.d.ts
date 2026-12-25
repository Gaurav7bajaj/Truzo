import type { DefaultSession } from "next-auth";
import type { AppRole } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      phone: string | null;
      sessionVersion?: number;
    } & DefaultSession["user"];
  }

  interface User {
    role: AppRole;
    phone: string | null;
    sessionVersion?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AppRole;
    phone?: string | null;
    sessionVersion?: number;
  }
}
