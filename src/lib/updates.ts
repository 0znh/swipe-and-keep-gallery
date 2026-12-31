import { toast } from "sonner";
import { translate } from "./i18n";
import { APP_VERSION } from "./version";
import { isNewer } from "./compare-versions";

const LATEST = "https://api.github.com/repos/0znh/swipe-and-keep-gallery/releases/latest";

export async function checkForUpdate(silent: boolean) {
  try {
    const response = await fetch(LATEST, { headers: { accept: "application/vnd.github+json" } });
    if (response.status === 404) { if (!silent) toast.info(translate("Aucune version publiée pour le moment.")); return; }
    if (!response.ok) throw new Error(String(response.status));
    const release = await response.json();
    const version = String(release.tag_name).replace(/^v/i, "");
    if (!isNewer(version, APP_VERSION)) { if (!silent) toast.success(translate("Vous avez la dernière version.")); return; }
    toast.info(translate("Nouvelle version {version} disponible", { version }), {
      duration: 15000,
      action: { label: translate("Télécharger"), onClick: () => window.open(release.html_url, "_blank") },
    });
  } catch {
    if (!silent) toast.error(translate("Vérification impossible. Réessayez plus tard."));
  }
}

export function autoUpdateEnabled() {
  try { return localStorage.getItem("sp-auto-update") !== "off"; } catch { return true; }
}
export function setAutoUpdate(enabled: boolean) {
  try { localStorage.setItem("sp-auto-update", enabled ? "on" : "off"); } catch { /* session only */ }
}
