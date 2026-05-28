import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ImageIcon, ShieldCheck } from "lucide-react";
import { Sorter } from "@/components/sorter";
import { useSortStore } from "@/lib/sort-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Swipe & Trier — galerie premium" },
      { name: "description", content: "Trie ta galerie d'un swipe. Corbeille 30 jours, favoris, statistiques et animations fluides." },
      { property: "og:title", content: "Swipe & Trier" },
      { property: "og:description", content: "L'app premium pour nettoyer ta galerie en swipant." },
    ],
  }),
  component: Index,
});

function Index() {
  const [granted, setGranted] = useState(false);
  const purgeExpired = useSortStore((s) => s.purgeExpired);

  useEffect(() => {
    purgeExpired();
  }, [purgeExpired]);

  return (
    <>
      <AnimatePresence mode="wait">
        {!granted ? (
          <PermissionScreen key="perm" onGrant={() => setGranted(true)} />
        ) : (
          <motion.div
            key="app"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
          >
            <Sorter />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function PermissionScreen({ onGrant }: { onGrant: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4 }}
      className="mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-between px-6 pb-10 pt-[max(env(safe-area-inset-top),3rem)]"
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.1 }}
          className="relative"
        >
          <div className="absolute inset-0 -z-10 rounded-[3rem] bg-foreground/10 blur-3xl" />
          <div className="flex h-28 w-28 items-center justify-center rounded-[2rem] bg-gradient-to-br from-surface-elevated to-surface shadow-[var(--shadow-card)]">
            <ImageIcon className="h-12 w-12 text-foreground/80" strokeWidth={1.4} />
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="mt-10 text-balance text-4xl font-semibold tracking-[-0.02em]"
        >
          Trie ta galerie<br />d'un seul swipe.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="mt-4 max-w-xs text-balance text-[15px] leading-relaxed text-muted-foreground"
        >
          Swipe à droite pour garder, à gauche pour mettre à la corbeille.
          Récupérable pendant 30 jours.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="w-full"
      >
        <div className="mb-4 flex items-center gap-3 rounded-2xl glass px-4 py-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
          <p className="text-[12px] leading-snug text-muted-foreground">
            Démo avec une galerie d'exemple. Aucun fichier de ton appareil n'est lu.
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onGrant}
          className="w-full rounded-2xl bg-foreground py-4 text-[15px] font-semibold text-primary-foreground transition"
        >
          Lancer la démo
        </motion.button>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Tip : flèches ← → au clavier, F pour favori, Z pour annuler
        </p>
      </motion.div>
    </motion.div>
  );
}
