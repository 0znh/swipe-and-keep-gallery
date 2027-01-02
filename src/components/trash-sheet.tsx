import { useT } from "@/lib/i18n";
import { sendStats, track } from "@/lib/telemetry";
import { useBackClose } from "@/lib/back-button";
import { motion, AnimatePresence } from "motion/react";
import { Trash2, RotateCcw, Sparkles, Trash } from "lucide-react";
import { useSortStore, daysLeft, formatDate, TRASH_DAYS_TOTAL } from "@/lib/sort-store";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { useMediaSrc } from "@/hooks/use-media-src";
import type { MediaItem } from "@/lib/media";
import { confirmedTrashDeletion } from "@/lib/trash-deletion";
import { deleteAndroidOriginals, nativeOS } from "@/lib/android-gallery";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TrashSheet({ open, onClose }: Props) {
  const t = useT();
  const trashed = useSortStore((s) => s.trashed);
  const restore = useSortStore((s) => s.restore);
  const removeDeletedTrash = useSortStore((s) => s.removeDeletedTrash);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const hasOriginals = trashed.some((item) => item.nativeUri);
  const close = () => { if (deleting) return; setConfirming(false); onClose(); };
  useBackClose(open, () => { if (confirming) { if (!deleting) setConfirming(false); } else close(); });
  const deleteAll = async () => {
    setDeleting(true);
    const selected = [...trashed];
    try {
      const deleted = await confirmedTrashDeletion(selected, deleteAndroidOriginals);
      removeDeletedTrash(deleted);
      if (hasOriginals) { track("deleted", deleted.length); void sendStats(); }
      if (deleted.length < selected.length) toast.info(t("Les médias refusés ou dont la suppression n’a pas été vérifiée restent dans la corbeille."));
      else toast.success(hasOriginals ? t("Suppression confirmée dans {os}.", { os: nativeOS() }) : t("Corbeille vidée."));
    } catch { toast.error(t("Suppression impossible. Les médias restent dans la corbeille.")); }
    finally { setDeleting(false); setConfirming(false); }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => info.offset.y > 120 && close()}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-hidden rounded-t-[2rem] glass-strong"
          >
            <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-foreground/20" />
            <div className="flex items-center justify-between px-6 pb-4 pt-5">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{t("Corbeille")}</h2>
                <p className="text-xs text-muted-foreground">
                  {hasOriginals ? t("Originaux en attente de confirmation {os}", { os: nativeOS() }) : t("Copies conservées {n} jours", { n: TRASH_DAYS_TOTAL })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {trashed.length > 0 && (
                  <Button variant="ghost" size="sm"
                    disabled={deleting} onClick={() => setConfirming(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-destructive/15 px-3 py-2 text-xs font-semibold text-destructive active:scale-95 transition"
                  >
                    <Trash className="h-3.5 w-3.5" />
                    {t(deleting ? "Suppression…" : "Supprimer tout")}
                  </Button>
                )}
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15">
                  <Trash2 className="h-5 w-5 text-destructive" />
                </div>
              </div>
            </div>
            <p className="px-6 pb-4 text-xs text-muted-foreground">{hasOriginals || (trashed.length === 0 && Capacitor.isNativePlatform()) ? t("{os} demandera votre confirmation pour supprimer les originaux. Un refus conserve les médias ici.", { os: nativeOS() }) : t("Ces médias sont des copies importées : les supprimer ici n’efface pas les fichiers d’origine.")}</p>
            {confirming && <div role="alertdialog" aria-label={t("Vider la corbeille")} className="border-y border-border px-6 py-4">
              <p className="mb-3 text-sm">{hasOriginals ? t("Demander à {os} de supprimer les originaux de cette corbeille ({n} médias) ?", { os: nativeOS(), n: trashed.length }) : t("Supprimer les {n} copies de cette corbeille ? Cette action est irréversible.", { n: trashed.length })}</p>
              <div className="flex flex-wrap gap-2"><Button disabled={deleting} variant="outline" onClick={() => setConfirming(false)}>{t("Annuler la suppression")}</Button><Button disabled={deleting} variant="destructive" onClick={deleteAll}>{deleting ? t("En attente d’{os}…", { os: nativeOS() }) : t("Confirmer la suppression")}</Button></div>
            </div>}

            <div className="no-scrollbar grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto px-5 pb-10">
              {trashed.length === 0 && (
                <div className="col-span-2 flex flex-col items-center gap-3 py-20 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-elevated">
                    <Sparkles className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">{t("Corbeille vide")}</p>
                </div>
              )}

              {trashed.map((item) => {
                const days = daysLeft(item.trashedAt);
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-surface"
                  >
                    <TrashPreview item={item} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="truncate text-[11px] font-medium text-white">{item.name}</p>
                      <p className="text-[10px] text-white/60">
                        {formatDate(item.date)}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-destructive/25 px-2 py-0.5 text-[10px] font-medium text-white">
                          {item.nativeUri ? t("Confirmation requise") : t("{n}j restants", { n: days })}
                        </span>
                        <Button variant="ghost" size="icon" title={t("Restaurer")}
                          disabled={deleting} onClick={() => restore(item.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full glass-strong transition active:scale-90"
                          aria-label={t("Restaurer")}
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-foreground" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function TrashPreview({ item }: { item: MediaItem }) {
  const ios = !!item.nativeUri?.startsWith("ph://");
  // On iOS a still picture is enough, videos included: no need to copy the whole file.
  const preview = useMediaSrc(item, ios ? 400 : null);
  if (item.kind === "video" && !ios) return <video src={item.url} muted playsInline preload="metadata" className="h-full w-full object-contain opacity-90" />;
  return <img src={ios ? preview.src : (item.thumb ?? item.url)} alt={item.name} loading="lazy" decoding="async" className="h-full w-full object-cover opacity-90" />;
}
