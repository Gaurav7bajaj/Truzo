import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.phone = user.phone;
        token.sessionVersion = user.sessionVersion ?? 0;
      }
      return token;
    },
    session({ session, token }) {
      const role = token.role;
      session.user.id = typeof token.id === "string" ? token.id : "";
      session.user.role = role === "ADMIN" || role === "BROKER" || role === "BUYER" ? role : "BUYER";
      session.user.phone = typeof token.phone === "string" ? token.phone : null;
      session.user.sessionVersion = typeof token.sessionVersion === "number" ? token.sessionVersion : 0;
      return session;
    },
  },
} satisfies NextAuthConfig;
