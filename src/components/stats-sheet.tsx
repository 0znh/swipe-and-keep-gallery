import { useT } from "@/lib/i18n";
import { nativeOS } from "@/lib/android-gallery";
import { useBackClose } from "@/lib/back-button";
import { motion, AnimatePresence } from "motion/react";
import { Check, Trash2, HardDrive, Heart } from "lucide-react";
import { useSortStore } from "@/lib/sort-store";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function StatsSheet({ open, onClose }: Props) {
  const t = useT();
  useBackClose(open, onClose);
  const kept = useSortStore((s) => s.kept);
  const trashed = useSortStore((s) => s.trashed);
  const favorites = useSortStore((s) => s.favorites);
  const trashSize = trashed.reduce((sum, item) => sum + item.sizeMB, 0);
  const total = kept.length + trashed.length;

  const stats = [
    { label: "Triés", value: total, icon: Check, color: "var(--color-foreground)" },
    { label: "Gardés", value: kept.length, icon: Check, color: "var(--color-success)" },
    { label: "En corbeille", value: trashed.length, icon: Trash2, color: "var(--color-destructive)" },
    { label: "Favoris", value: favorites.size, icon: Heart, color: "var(--color-favorite)" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-[2rem] glass-strong"
          >
            <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-foreground/20" />
            <div className="px-6 pb-8 pt-5">
              <h2 className="text-2xl font-semibold tracking-tight">{t("Statistiques")}</h2>
              <p className="mb-6 text-xs text-muted-foreground">{t("Vue d'ensemble de ta session")}</p>

              <div className="grid grid-cols-2 gap-3">
                {stats.map((s) => (
                  <div key={s.label} className="rounded-2xl bg-surface-elevated/60 p-4">
                    <s.icon className="h-4 w-4" style={{ color: s.color }} />
                    <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
                      {s.value}
                    </div>
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t(s.label)}</div>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-br from-surface-elevated to-surface p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/15">
                    <HardDrive className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t(trashed.some((item) => item.nativeUri) ? "Volume en corbeille" : "Copies en corbeille")}</div>
                    <div className="text-xl font-semibold tabular-nums">{trashSize.toFixed(1)} {t("Mo")}</div>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{trashed.some((item) => item.nativeUri) ? t("Les originaux sont supprimés uniquement après confirmation dans {os}.", { os: nativeOS() }) : t("Aucun original n’est supprimé de la galerie du téléphone.")}</p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
