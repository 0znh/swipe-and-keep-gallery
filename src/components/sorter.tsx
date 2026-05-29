import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Trash2, X, Check, Undo2, BarChart3, Zap, Image as ImageIcon, Film, Smartphone, Layers, FolderOpen } from "lucide-react";
import { useSortStore, type FilterKind } from "@/lib/sort-store";
import { SwipeCard } from "@/components/swipe-card";
import { TrashSheet } from "@/components/trash-sheet";
import { StatsSheet } from "@/components/stats-sheet";
import { isNative, pickFromGallery } from "@/lib/native-gallery";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const FILTERS: { key: FilterKind; label: string; icon: typeof ImageIcon }[] = [
  { key: "all", label: "Tout", icon: Layers },
  { key: "photo", label: "Photos", icon: ImageIcon },
  { key: "video", label: "Vidéos", icon: Film },
  { key: "screenshot", label: "Captures", icon: Smartphone },
];

export function Sorter() {
  const queue = useSortStore((s) => s.queue);
  const index = useSortStore((s) => s.index);
  const filter = useSortStore((s) => s.filter);
  const decide = useSortStore((s) => s.decide);
  const undo = useSortStore((s) => s.undo);
  const toggleFav = useSortStore((s) => s.toggleFavorite);
  const setFilter = useSortStore((s) => s.setFilter);
  const fastMode = useSortStore((s) => s.fastMode);
  const toggleFast = useSortStore((s) => s.toggleFastMode);
  const historyLen = useSortStore((s) => s.history.length);
  const trashedCount = useSortStore((s) => s.trashed.length);
  const reset = useSortStore((s) => s.reset);
  const loadQueue = useSortStore((s) => s.loadQueue);
  const favorites = useSortStore((s) => s.favorites);
  const native = isNative();

  const importFromGallery = async () => {
    try {
      const items = await pickFromGallery(50);
      if (items.length === 0) return;
      loadQueue(items);
      toast.success(`${items.length} photo${items.length > 1 ? "s" : ""} importée${items.length > 1 ? "s" : ""}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import impossible");
    }
  };

  const visible = useMemo(() => {
    const remaining = queue.slice(index);
    return filter === "all" ? remaining : remaining.filter((m) => m.kind === filter);
  }, [queue, index, filter]);
  const current = visible[0];
  const upcoming = useMemo(() => visible.slice(1, 3), [visible]);
  const total = queue.length;

  const [trashOpen, setTrashOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  // Keyboard shortcuts for desktop testing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") decide("kept");
      else if (e.key === "ArrowLeft") decide("trashed");
      else if (e.key.toLowerCase() === "z") undo();
      else if (e.key.toLowerCase() === "f") toggleFav();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, undo, toggleFav]);

  const sorted = total - visible.length;
  const progress = total === 0 ? 0 : sorted / total;

  return (
    <div className="relative mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-4 pb-6 pt-[max(env(safe-area-inset-top),1rem)]">
      {/* Top bar */}
      <div className="flex items-center justify-between pb-3">
        <button
          onClick={() => setStatsOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl glass transition active:scale-95"
          aria-label="Statistiques"
        >
          <BarChart3 className="h-5 w-5" />
        </button>

        <div className="text-center">
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Galerie · Tri</div>
          <div className="text-[13px] font-medium tabular-nums">
            {visible.length} restant{visible.length > 1 ? "s" : ""}
          </div>
        </div>

        <button
          onClick={() => setTrashOpen(true)}
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl glass transition active:scale-95"
          aria-label="Corbeille"
        >
          <Trash2 className="h-5 w-5" />
          {trashedCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {trashedCount}
            </span>
          )}
        </button>
      </div>

      {/* Progress bar */}
      <div className="relative h-1 overflow-hidden rounded-full bg-foreground/8">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-foreground/70 to-foreground"
          animate={{ width: `${progress * 100}%` }}
          transition={{ type: "spring", stiffness: 160, damping: 24 }}
        />
      </div>

      {/* Filters */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition",
                active
                  ? "border-foreground bg-foreground text-primary-foreground"
                  : "border-border bg-surface/60 text-muted-foreground"
              )}
            >
              <f.icon className="h-3.5 w-3.5" />
              {f.label}
            </button>
          );
        })}
        {native && (
          <button
            onClick={importFromGallery}
            className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3.5 py-1.5 text-[12px] font-medium text-muted-foreground transition active:scale-95"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Pellicule
          </button>
        )}
        <button
          onClick={toggleFast}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition",
            !native && "ml-auto",
            fastMode
              ? "border-[var(--color-favorite)] bg-[var(--color-favorite)]/15 text-[var(--color-favorite)]"
              : "border-border bg-surface/60 text-muted-foreground"
          )}
        >
          <Zap className={cn("h-3.5 w-3.5", fastMode && "fill-[var(--color-favorite)]")} />
          Rapide
        </button>
      </div>

      {/* Card stack */}
      <div className="relative my-4 flex-1">
        <AnimatePresence mode="popLayout">
          {current ? (
            [...upcoming].reverse().concat(current ? [current] : []).map((item, i, arr) => {
              const depth = arr.length - 1 - i;
              const isTop = item.id === current?.id;
              return (
                <SwipeCard
                  key={item.id}
                  item={item}
                  depth={depth}
                  isTop={isTop}
                  fast={fastMode}
                  onDecision={decide}
                />
              );
            })
          ) : (
            <EmptyState onReset={reset} hasFavorites={favorites.size > 0} />
          )}
        </AnimatePresence>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-center gap-4">
        <ActionButton
          onClick={() => decide("trashed")}
          disabled={!current}
          ariaLabel="Supprimer"
          variant="destructive"
        >
          <X className="h-7 w-7" strokeWidth={2.5} />
        </ActionButton>

        <ActionButton
          onClick={undo}
          disabled={historyLen === 0}
          ariaLabel="Annuler"
          variant="ghost"
          size="sm"
        >
          <Undo2 className="h-5 w-5" />
        </ActionButton>

        <ActionButton
          onClick={() => toggleFav()}
          disabled={!current}
          ariaLabel="Favori"
          variant="favorite"
          size="sm"
          active={current ? favorites.has(current.id) : false}
        >
          <Heart className={cn("h-5 w-5", current && favorites.has(current.id) && "fill-current")} />
        </ActionButton>

        <ActionButton
          onClick={() => decide("kept")}
          disabled={!current}
          ariaLabel="Garder"
          variant="success"
        >
          <Check className="h-7 w-7" strokeWidth={2.5} />
        </ActionButton>
      </div>

      <TrashSheet open={trashOpen} onClose={() => setTrashOpen(false)} />
      <StatsSheet open={statsOpen} onClose={() => setStatsOpen(false)} />
    </div>
  );
}

function ActionButton({
  children, onClick, disabled, ariaLabel, variant, size = "lg", active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ariaLabel: string;
  variant: "destructive" | "success" | "ghost" | "favorite";
  size?: "sm" | "lg";
  active?: boolean;
}) {
  const sizeCls = size === "lg" ? "h-16 w-16" : "h-12 w-12";
  const variantCls = {
    destructive: "bg-surface-elevated text-destructive border border-destructive/30 shadow-[0_8px_30px_-12px_oklch(0.66_0.22_18_/_0.5)]",
    success: "bg-surface-elevated text-success border border-success/30 shadow-[0_8px_30px_-12px_oklch(0.74_0.17_152_/_0.5)]",
    ghost: "glass text-foreground/80",
    favorite: active
      ? "bg-[var(--color-favorite)]/15 text-[var(--color-favorite)] border border-[var(--color-favorite)]/40"
      : "glass text-foreground/80",
  }[variant];

  return (
    <motion.button
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "flex items-center justify-center rounded-full transition disabled:opacity-30",
        sizeCls,
        variantCls
      )}
    >
      {children}
    </motion.button>
  );
}

function EmptyState({ onReset, hasFavorites }: { onReset: () => void; hasFavorites: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center text-center"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-success/20 to-success/5">
        <Check className="h-10 w-10 text-success" strokeWidth={2.2} />
      </div>
      <h3 className="mt-5 text-2xl font-semibold tracking-tight">Tout est trié</h3>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground text-balance">
        {hasFavorites
          ? "Tes favoris sont sauvegardés. Tu peux recharger une nouvelle session de démo."
          : "Beau travail. Tu peux relancer la galerie de démo quand tu veux."}
      </p>
      <button
        onClick={onReset}
        className="mt-6 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-primary-foreground transition active:scale-95"
      >
        Nouvelle session
      </button>
    </motion.div>
  );
}
