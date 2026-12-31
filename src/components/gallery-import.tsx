import { useT } from "@/lib/i18n";
import { useRef, useState } from "react";
import { FolderOpen, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importGalleryFiles } from "@/lib/native-gallery";
import { isAndroidGallery, loadAndroidGallery } from "@/lib/android-gallery";
import { useSortStore } from "@/lib/sort-store";
import { toast } from "sonner";

export function GalleryImport({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const ready = useSortStore((state) => state.ready);
  const android = isAndroidGallery();
  const choose = async () => {
    if (!android) { input.current?.click(); return; }
    setBusy(true);
    try {
      const access = await loadAndroidGallery((items) => useSortStore.getState().loadQueue(items));
      if (access === "limited") toast.info(t("Seules les photos et vidéos autorisées sont affichées."));
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "Impossible de charger la galerie."));
    } finally { setBusy(false); }
  };
  return <>
    <input ref={input} type="file" accept="image/*,video/*,.heic,.heif,.mov,.m4v" multiple className="hidden"
      aria-label={t("Photos et vidéos de la galerie")}
      onChange={async (event) => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = "";
        if (!files.length) return;
        setBusy(true);
        try {
          const state = useSortStore.getState();
          const existing = new Set([...state.queue, ...state.kept, ...state.trashed].map((item) => item.id));
          const items = await importGalleryFiles(files, existing);
          state.loadQueue(items);
          if (items.length) toast.success(t(items.length > 1 ? "{n} médias ajoutés" : "{n} média ajouté", { n: items.length }));
          else toast.info(t("Ces fichiers sont déjà importés ou ne sont pas des photos ou vidéos."));
          if (items.length < files.length && items.length) toast.info(t("Certains fichiers étaient déjà importés ou ne sont pas pris en charge."));
        } catch {
          toast.error(t("Import impossible. Vérifiez l’espace disponible et sélectionnez moins de fichiers."));
        } finally { setBusy(false); }
      }} />
    <Button disabled={busy || !ready} onClick={choose} variant={compact ? "ghost" : "default"}
      size={compact ? "icon" : "lg"} title={t("Choisir mes photos et vidéos")} aria-label={t("Choisir mes photos et vidéos")}
      className={compact ? "h-11 w-11 rounded-2xl glass" : "h-12 max-w-full whitespace-normal px-5"}>
      {busy ? <LoaderCircle className="animate-spin" /> : <FolderOpen />}
      {!compact && t(busy ? "Chargement en cours…" : android ? "Autoriser et charger ma galerie" : "Choisir mes photos et vidéos")}
    </Button>
  </>;
}