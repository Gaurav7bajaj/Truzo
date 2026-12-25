import {
  BadgePercent,
  Banknote,
  Building2,
  Clapperboard,
  Headphones,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from "lucide-react";
import type { PartnerBenefit } from "@/content/partnerBenefits";

const icons = {
  commission: BadgePercent,
  exclusive: Building2,
  leads: MapPin,
  paid: Banknote,
  deals: Tag,
  crm: Users,
  kit: Clapperboard,
  manager: Headphones,
  protect: ShieldCheck,
  free: Sparkles,
};

export function BenefitIcon({ icon }: { icon: PartnerBenefit["icon"] }) {
  const Icon = icons[icon];
  return <Icon className="size-5" strokeWidth={1.8} aria-hidden />;
}
