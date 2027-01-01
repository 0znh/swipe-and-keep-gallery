import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { APP_VERSION } from "@/lib/version";
import { autoUpdateEnabled, checkForUpdate, setAutoUpdate } from "@/lib/updates";
import { startStats, useStatsConsent } from "@/lib/telemetry";
import { Converter } from "@/components/converter";
import { Switch } from "@/components/ui/switch";
import { useT, useLang, LANGS } from "@/lib/i18n";
import { useBackClose, useBackButtonSetup } from "@/lib/back-button";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, Heart, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { initializeAppearance, useAppearance } from "@/lib/appearance";
import paypalQr from "@/assets/paypal-qr.png.asset.json";

const PAYPAL_URL = "https://paypal.me/zatyroxyt";

export function AppearanceController() {
  const theme = useAppearance((state) => state.theme);
  useEffect(() => { void initializeAppearance(); }, []);
  useBackButtonSetup();
  const lang = useLang((state) => state.lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    startStats();
    if (Capacitor.isNativePlatform() && autoUpdateEnabled()) void checkForUpdate(true);
  }, []);
  useEffect(() => {
    // Light text in the status bar on the dark theme (the app now draws behind it).
    if (Capacitor.isNativePlatform()) void StatusBar.setStyle({ style: theme === "dark" ? Style.Dark : Style.Light }).catch(() => {});
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return null;
}

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useBackClose(open, onClose);
  const theme = useAppearance((state) => state.theme);
  const setTheme = useAppearance((state) => state.setTheme);
  const t = useT();
  const { lang, setLang } = useLang();
  const stats = useStatsConsent();
  const [autoUpdate, setAuto] = useState(autoUpdateEnabled);
  const [checking, setChecking] = useState(false);
  return <AnimatePresence>{open && <>
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-scrim/60 backdrop-blur-sm" />
    <motion.section role="dialog" aria-modal="true" aria-label={t("Paramètres")} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[2rem] border-t border-border bg-background px-6 pb-[max(env(safe-area-inset-bottom),2rem)] pt-6">
      <div className="mx-auto max-w-md">
        <div className="mb-8 flex items-center justify-between"><h2 className="text-2xl font-semibold">{t("Paramètres")}</h2><Button variant="ghost" size="icon" onClick={onClose} aria-label={t("Fermer les paramètres")} title={t("Fermer")}><X /></Button></div>
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">{t("Apparence")}</h3>
        <div className="grid grid-cols-2 gap-3" role="group" aria-label={t("Apparence")}>
          <Button variant={theme === "light" ? "default" : "outline"} aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun /> {t("Clair")}</Button>
          <Button variant={theme === "dark" ? "default" : "outline"} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon /> {t("Sombre")}</Button>
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">{t("Langue")}</h3>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("Langue")}>
            {LANGS.map((item) => <Button key={item.key} variant={lang === item.key ? "default" : "outline"} aria-pressed={lang === item.key} onClick={() => setLang(item.key)}>{item.label}</Button>)}
          </div>
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">{t("Outils")}</h3>
          <Converter />
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">{t("Confidentialité")}</h3>
          <label className="flex items-center justify-between gap-4 text-sm font-medium">{t("Aider à améliorer l’application")}
            <Switch checked={stats.enabled} onCheckedChange={stats.setEnabled} />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">{t("Envoie des statistiques anonymes : système (iOS ou Android), version, langue, et le nombre de médias gardés, supprimés ou convertis. Jamais vos photos, vidéos, noms de fichiers, ni d’identifiant.")}</p>
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">{t("Mises à jour")}</h3>
          <label className="mb-3 flex items-center justify-between gap-4 text-sm font-medium">{t("Vérifier automatiquement")}
            <Switch checked={autoUpdate} onCheckedChange={(value) => { setAuto(value); setAutoUpdate(value); }} />
          </label>
          <Button variant="outline" className="w-full" disabled={checking} onClick={() => { setChecking(true); void checkForUpdate(false).finally(() => setChecking(false)); }}>{checking ? t("Vérification…") : t("Vérifier maintenant")}</Button>
          <p className="mt-2 text-xs text-muted-foreground">{t("Version installée : {version}", { version: APP_VERSION })}</p>
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <Button asChild variant="outline" className="w-full justify-between"><a href={PAYPAL_URL} target="_blank" rel="noopener noreferrer"><span className="flex items-center gap-2"><Heart className="size-4 text-favorite" />{t("Me soutenir sur PayPal")}</span><ExternalLink className="size-4" /></a></Button>
          <div className="mt-6 flex flex-col items-center gap-4 text-center">
            <img src={paypalQr.url} alt={t("QR code PayPal de @zatyroxyt")} className="aspect-square w-64 max-w-full rounded-lg" />
            <div className="min-w-0 max-w-xs">
              <p className="text-sm font-semibold">PayPal : @zatyroxyt</p>
              <p className="mt-1 text-xs text-muted-foreground">{t("Scannez ce QR code depuis l'application PayPal, ou touchez le bouton ci-dessus pour me soutenir.")}</p>
            </div>
          </div>
        </div>
        <footer className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          <p className="font-medium">Dev by 0znh</p>
          <p className="mt-1">Discord : 0znh</p>
          <p className="mt-3">{t("Application développée essentiellement avec Claude et Lovable.")}</p>
        </footer>
      </div>
    </motion.section>
  </>}</AnimatePresence>;
}