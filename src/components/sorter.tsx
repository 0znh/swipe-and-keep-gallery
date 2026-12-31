import { useT } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Trash2, X, Check, Undo2, BarChart3, Zap, Image as ImageIcon, Film, Smartphone, Layers, Settings } from "lucide-react";
import { useSortStore, type FilterKind } from "@/lib/sort-store";
import { SwipeCard } from "@/components/swipe-card";
import { TrashSheet } from "@/components/trash-sheet";
import { StatsSheet } from "@/components/stats-sheet";
import { GalleryImport } from "@/components/gallery-import";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SettingsSheet } from "@/components/settings-sheet";

const FILTERS: { key: FilterKind; label: string; icon: typeof ImageIcon }[] = [
  { key: "all", label: "Tout", icon: Layers },
  { key: "photo", label: "Photos", icon: ImageIcon },
  { key: "video", label: "Vidéos", icon: Film },
  { key: "screenshot", label: "Captures", icon: Smartphone },
];

export function Sorter() {
  const t = useT();
  const queue = useSortStore((s) => s.queue);
  const filter = useSortStore((s) => s.filter);
  const decide = useSortStore((s) => s.decide);
  const undo = useSortStore((s) => s.undo);
  const toggleFav = useSortStore((s) => s.toggleFavorite);
  const setFilter = useSortStore((s) => s.setFilter);
  const fastMode = useSortStore((s) => s.fastMode);
  const toggleFast = useSortStore((s) => s.toggleFastMode);
  const historyLen = useSortStore((s) => s.history.length);
  const trashedCount = useSortStore((s) => s.trashed.length);
  const keptCount = useSortStore((s) => s.kept.length);
  const storageError = useSortStore((s) => s.storageError);
  const favorites = useSortStore((s) => s.favorites);
  const visible = useMemo(() => {
    return filter === "all" ? queue : queue.filter((m) => m.kind === filter);
  }, [queue, filter]);
  const current = visible[0];
  const upcoming = useMemo(() => visible.slice(1, 3), [visible]);
  const total = queue.length + keptCount + trashedCount;

  const [trashOpen, setTrashOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Keyboard shortcuts for desktop testing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (trashOpen || statsOpen || settingsOpen || (e.target instanceof HTMLElement && e.target.matches("input,textarea,[contenteditable]"))) return;
      if (e.key === "ArrowRight") decide("kept");
      else if (e.key === "ArrowLeft") decide("trashed");
      else if (e.key.toLowerCase() === "z") undo();
      else if (e.key.toLowerCase() === "f") toggleFav();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, undo, toggleFav, trashOpen, statsOpen, settingsOpen]);

  const sorted = keptCount + trashedCount;
  const progress = total === 0 ? 0 : sorted / total;

  return (
    <div className="app-screen relative mx-auto flex h-[100dvh] w-full max-w-md flex-col md:max-w-2xl md:px-8 lg:max-w-3xl overflow-hidden px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] pt-[max(env(safe-area-inset-top),1rem)]">
      {/* Top bar */}
      <div className="flex items-center justify-between pb-3">
        <Button variant="ghost" size="icon" title={t("Statistiques")}
          onClick={() => setStatsOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl glass transition active:scale-95"
          aria-label={t("Statistiques")}
        >
          <BarChart3 className="h-5 w-5" />
        </Button>

        <div className="text-center">
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t("Galerie · Tri")}</div>
          <div className="text-[13px] font-medium tabular-nums">
            {t(visible.length > 1 ? "{n} restants" : "{n} restant", { n: visible.length })}
          </div>
        </div>

        <GalleryImport compact />
        <Button variant="ghost" size="icon" title={t("Paramètres")} aria-label={t("Paramètres")} onClick={() => setSettingsOpen(true)} className="h-11 w-11 rounded-2xl glass"><Settings className="h-5 w-5" /></Button>
        <Button variant="ghost" size="icon" title={t("Corbeille")}
          onClick={() => setTrashOpen(true)}
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl glass transition active:scale-95"
          aria-label={t("Corbeille")}
        >
          <Trash2 className="h-5 w-5" />
          {trashedCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {trashedCount}
            </span>
          )}
        </Button>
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
        <Button variant="ghost" size="sm" aria-pressed={fastMode}
          onClick={toggleFast}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition",
            fastMode
              ? "border-[var(--color-favorite)] bg-[var(--color-favorite)]/15 text-[var(--color-favorite)]"
              : "border-border bg-surface/60 text-muted-foreground"
          )}
        >
          <Zap className={cn("h-3.5 w-3.5", fastMode && "fill-[var(--color-favorite)]")} />
          {t("Rapide")}
        </Button>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Button variant="ghost" size="sm"
              key={f.key}
              onClick={() => setFilter(f.key)}
              aria-pressed={active}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition",
                active
                  ? "border-foreground bg-foreground text-primary-foreground"
                  : "border-border bg-surface/60 text-muted-foreground"
              )}
            >
              <f.icon className="h-3.5 w-3.5" />
              {t(f.label)}
            </Button>
          );
        })}
      </div>

      {/* Card stack */}
      {storageError && <p role="alert" className="mt-2 text-xs text-destructive">{t(storageError)}</p>}
      <div className="relative mx-auto my-4 min-h-0 w-full flex-1 md:max-w-xl">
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
            <EmptyState filtered={queue.length > 0} onShowAll={() => setFilter("all")} />
          )}
        </AnimatePresence>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-center gap-4">
        <ActionButton
          onClick={() => decide("trashed")}
          disabled={!current}
          ariaLabel={t("Supprimer")}
          variant="destructive"
        >
          <X className="h-7 w-7" strokeWidth={2.5} />
        </ActionButton>

        <ActionButton
          onClick={undo}
          disabled={historyLen === 0}
          ariaLabel={t("Annuler")}
          variant="ghost"
          size="sm"
        >
          <Undo2 className="h-5 w-5" />
        </ActionButton>

        <ActionButton
          onClick={() => toggleFav()}
          disabled={!current}
          ariaLabel={t("Favori")}
          variant="favorite"
          size="sm"
          active={current ? favorites.has(current.id) : false}
        >
          <Heart className={cn("h-5 w-5", current && favorites.has(current.id) && "fill-current")} />
        </ActionButton>

        <ActionButton
          onClick={() => decide("kept")}
          disabled={!current}
          ariaLabel={t("Garder")}
          variant="success"
        >
          <Check className="h-7 w-7" strokeWidth={2.5} />
        </ActionButton>
      </div>

      <TrashSheet open={trashOpen} onClose={() => setTrashOpen(false)} />
      <StatsSheet open={statsOpen} onClose={() => setStatsOpen(false)} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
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
    <Button variant="ghost" size="icon" title={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "flex items-center justify-center rounded-full transition active:scale-90 disabled:opacity-30 [&_svg]:size-auto",
        sizeCls,
        variantCls
      )}
    >
      {children}
    </Button>
  );
}

function EmptyState({ filtered, onShowAll }: { filtered: boolean; onShowAll: () => void }) {
  const t = useT();
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center text-center"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-success/20 to-success/5">
        <Check className="h-10 w-10 text-success" strokeWidth={2.2} />
      </div>
      <h3 className="my-5 text-2xl font-semibold">{t(filtered ? "Aucun média dans ce filtre" : "Tout est trié")}</h3>
      {filtered ? <Button onClick={onShowAll}>{t("Voir tous les médias")}</Button> : <GalleryImport />}
    </motion.div>
  );
}
