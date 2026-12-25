import { SettingsBoard } from "@/components/partner/settings-board";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerSettingsPage() {
  const { broker } = await requirePartner();
  const notify = (broker.notifyPrefs ?? {}) as Record<string, boolean>;
  const quiet = (broker.quietHours ?? {}) as { start?: string; end?: string };
  const hours = (broker.workingHours ?? {}) as { start?: string; end?: string };
  return (
    <SettingsBoard
      initial={{
        push: notify.push ?? true,
        sms: notify.sms ?? true,
        whatsapp: notify.whatsapp ?? true,
        quietStart: quiet.start ?? "21:00",
        quietEnd: quiet.end ?? "08:00",
        workStart: hours.start ?? "09:30",
        workEnd: hours.end ?? "19:00",
        language: broker.language,
      }}
    />
  );
}
