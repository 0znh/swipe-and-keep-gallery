import { translate, useT } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ImageIcon, LoaderCircle, ShieldCheck, Settings } from "lucide-react";
import { Sorter } from "@/components/sorter";
import { initializeGallery, useSortStore } from "@/lib/sort-store";
import { GalleryImport } from "@/components/gallery-import";
import { isAndroidGallery, loadAndroidGallery, nativeOS } from "@/lib/android-gallery";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SettingsSheet } from "@/components/settings-sheet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SwipePhoto — mes photos et vidéos" },
      { name: "description", content: "Triez vos photos et vidéos personnelles sur votre appareil, avec favoris et corbeille locale." },
      { property: "og:title", content: "SwipePhoto — mes photos et vidéos" },
      { property: "og:description", content: "Votre galerie personnelle, triée localement avec favoris et corbeille." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const t = useT();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const ready = useSortStore((s) => s.ready);
  const hasMedia = useSortStore((s) => s.queue.length + s.kept.length + s.trashed.length > 0);
  const storageError = useSortStore((s) => s.storageError);
  useEffect(() => {
    void initializeGallery().then(async () => {
      if (!isAndroidGallery()) return;
      try {
        const access = await loadAndroidGallery((items) => useSortStore.getState().loadQueue(items));
        if (access === "limited") toast.info(translate("Accès limité aux médias autorisés."));
      } catch (error) {
        toast.error(translate(error instanceof Error ? error.message : "Impossible de charger la galerie."));
      }
    });
    const onFocus = () => useSortStore.getState().purgeExpired();
    const refreshAndroid = () => {
      if (!isAndroidGallery()) return;
      void loadAndroidGallery((items) => useSortStore.getState().loadQueue(items), false).catch((error) => {
        toast.error(translate(error instanceof Error ? error.message : "Accès galerie indisponible."));
      });
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("swipephoto-gallery-resume", refreshAndroid);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("swipephoto-gallery-resume", refreshAndroid);
    };
  }, []);
  if (!ready) return <div className="flex min-h-dvh items-center justify-center"><LoaderCircle className="animate-spin text-muted-foreground" aria-label={t("Chargement de la galerie")} /></div>;
  if (hasMedia) return <Sorter />;
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-6 py-10 text-center">
    <Button variant="ghost" size="icon" className="absolute right-5 top-5" aria-label={t("Paramètres")} title={t("Paramètres")} onClick={() => setSettingsOpen(true)}><Settings /></Button>
    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl bg-surface-elevated"><ImageIcon className="h-12 w-12 text-foreground" /></div>
    <div><h1 className="text-4xl font-semibold">SwipePhoto</h1><h2 className="mt-4 text-xl font-medium">{t("Mes photos et vidéos")}</h2></div>
    <GalleryImport />
    <div className="flex items-start gap-3 text-left"><ShieldCheck className="h-5 w-5 shrink-0 text-success" /><p className="text-xs leading-relaxed text-muted-foreground">{isAndroidGallery() ? t("Vos médias restent sur cet appareil. La suppression des originaux demande votre confirmation dans {os}.", { os: nativeOS() }) : t("Vos fichiers restent sur cet appareil. La corbeille concerne les copies importées ; les originaux de votre galerie ne sont pas supprimés.")}</p></div>
    {storageError && <p role="alert" className="text-sm text-destructive">{t(storageError)}</p>}
    <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
  </main>;
}
