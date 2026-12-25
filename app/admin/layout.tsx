import type { ReactNode } from "react";
import { PortalFrame } from "@/components/layout/portal-frame";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PortalFrame>{children}</PortalFrame>;
}