import { SettingsView } from "@/components/settings/SettingsView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const snapshot = await getDashboardSnapshot();
  return (
    <SettingsView
      sourceMode={snapshot.sourceMode}
      supabaseConfigured={isSupabaseServerConfigured()}
      openAiConfigured={Boolean(process.env.OPENAI_API_KEY)}
      counts={{
        constituencies: snapshot.constituencies.length,
        districts: snapshot.districts.length,
        lokSabha: snapshot.lokSabhaSeats.length,
      }}
    />
  );
}
