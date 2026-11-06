import { useBackClose, useBackButtonSetup } from "@/lib/back-button";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, Heart, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { initializeAppearance, useAppearance } from "@/lib/appearance";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import paypalQr from "@/assets/paypal-qr.png.asset.json";

const PAYPAL_URL = "https://www.paypal.com/qrcodes/p2pqrc/S8XJRGHBE54T4";

export function AppearanceController() {
  const theme = useAppearance((state) => state.theme);
  useEffect(() => { void initializeAppearance(); }, []);
  useBackButtonSetup();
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
  return <AnimatePresence>{open && <>
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-scrim/60 backdrop-blur-sm" />
    <motion.section role="dialog" aria-modal="true" aria-label="Paramètres" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[2rem] border-t border-border bg-background px-6 pb-[max(env(safe-area-inset-bottom),2rem)] pt-6">
      <div className="mx-auto max-w-md">
        <div className="mb-8 flex items-center justify-between"><h2 className="text-2xl font-semibold">Paramètres</h2><Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer les paramètres" title="Fermer"><X /></Button></div>
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">Apparence</h3>
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Apparence">
          <Button variant={theme === "light" ? "default" : "outline"} aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun /> Clair</Button>
          <Button variant={theme === "dark" ? "default" : "outline"} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon /> Sombre</Button>
        </div>
        <div className="mt-8 border-t border-border pt-6">
          <Button asChild variant="outline" className="w-full justify-between"><a href={PAYPAL_URL} target="_blank" rel="noopener noreferrer" onClick={(event) => {
            if (!Capacitor.isNativePlatform()) return;
            event.preventDefault();
            void Browser.open({ url: PAYPAL_URL });
          }}><span className="flex items-center gap-2"><Heart className="size-4 text-favorite" />Me soutenir sur PayPal</span><ExternalLink className="size-4" /></a></Button>
          <div className="mt-6 flex flex-col items-center gap-4 text-center">
            <img src={paypalQr.url} alt="QR code PayPal de @zatyroxyt" className="aspect-square w-64 max-w-full rounded-lg" />
            <div className="min-w-0 max-w-xs">
              <p className="text-sm font-semibold">PayPal : @zatyroxyt</p>
              <p className="mt-1 text-xs text-muted-foreground">Scannez ce QR code depuis l'application PayPal, ou touchez le bouton ci-dessus pour me soutenir.</p>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  </>}</AnimatePresence>;
}