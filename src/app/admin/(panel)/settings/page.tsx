import SettingsForm from "@/components/admin/SettingsForm";
import { getSettings } from "@/lib/data";

export default async function SettingsAdmin() {
  const settings = await getSettings();
  return <SettingsForm initial={settings} />;
}
