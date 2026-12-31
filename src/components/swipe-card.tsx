import { useT } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { Heart, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSortStore, formatDate, type MediaItem } from "@/lib/sort-store";
import { cn } from "@/lib/utils";
import { formatMediaSize } from "@/lib/media";
import { useMediaSrc } from "@/hooks/use-media-src";

interface Props {
  item: MediaItem;
  isTop: boolean;
  depth: number; // 0 = top, 1, 2...
  onDecision: (decision: "kept" | "trashed") => void;
  fast: boolean;
}

export function SwipeCard({ item, isTop, depth, onDecision, fast }: Props) {
  const t = useT();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-18, 0, 18]);
  const keepOpacity = useTransform(x, [20, 80], [0, 1]);
  const trashOpacity = useTransform(x, [-80, -20], [1, 0]);
  const dim = useTransform(x, [-200, 0, 200], [0.35, 0, 0.35]);

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const favorites = useSortStore((s) => s.favorites);
  const toggleFav = useSortStore((s) => s.toggleFavorite);
  const isFav = favorites.has(item.id);

  const isVideo = item.kind === "video";
  const iosVideo = isVideo && !!item.nativeUri?.startsWith("ph://");
  // Android and web keep their direct URLs; iOS videos are only copied for the top card.
  const image = useMediaSrc(item, !isVideo || iosVideo ? 1400 : null);
  const movie = useMediaSrc(item, isVideo && (isTop || !iosVideo) ? 0 : null);
  const loadError = movie.error ?? (isVideo ? undefined : image.error);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => setFailed(false), [image.src, movie.src]);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isTop && item.kind === "video") video.play().catch(() => setPaused(true));
    else video.pause();
    return () => video.pause();
  }, [isTop, item.kind, movie.src]);

  const handleEnd = (_: unknown, info: PanInfo) => {
    const threshold = fast ? 40 : 60;
    const velocity = info.velocity.x;
    if (info.offset.x > threshold || velocity > 250) onDecision("kept");
    else if (info.offset.x < -threshold || velocity < -250) onDecision("trashed");
  };

  return (
    <motion.div
      className={cn(
        "absolute inset-0 rounded-[2rem] overflow-hidden will-change-transform [transform:translateZ(0)]",
        isTop ? "z-30 cursor-grab active:cursor-grabbing touch-none" : "pointer-events-none"
      )}
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        scale: 1 - depth * 0.04,
        y: depth * 12,
        boxShadow: "var(--shadow-card)",
      }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      dragMomentum={false}
      onDragEnd={handleEnd}
      initial={{ opacity: 0, scale: 0.9 - depth * 0.04 }}
      animate={{ opacity: 1 }}
      exit={{
        x: x.get() > 0 ? 500 : x.get() < 0 ? -500 : 0,
        opacity: 0,
        rotate: x.get() > 0 ? 25 : -25,
        transition: { duration: fast ? 0.18 : 0.55, ease: fast ? [0.32, 0.72, 0, 1] : [0.25, 0.1, 0.25, 1] },
      }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
    >
      <div className="relative h-full w-full bg-surface">
        {item.kind === "video" ? (
          <video
            ref={videoRef}
            src={movie.src}
            poster={iosVideo ? image.src : item.thumb}
            muted={muted}
            loop
            playsInline
            preload={isTop ? "metadata" : "none"}
            className="h-full w-full object-contain"
            onLoadedData={() => setLoaded(true)}
            onError={() => { setLoaded(true); setFailed(true); }}
            onPause={() => setPaused(true)} onPlay={() => setPaused(false)}
          />
        ) : (
          <img
            src={item.nativeUri?.startsWith("ph://") ? image.src : item.url}
            alt={item.nativeUri?.startsWith("ph://") && !image.src ? "" : item.name}
            loading={depth === 0 ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-contain"
            onLoad={() => setLoaded(true)}
            onError={() => { setLoaded(true); setFailed(true); }}
            draggable={false}
          />
        )}

        {!loaded && !(iosVideo && image.src) && !loadError && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-surface to-surface-elevated" />
        )}
        {(movie.waiting || image.waiting) && !loadError && <div role="status" className="glass-strong absolute left-1/2 top-16 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-xs">{t("Téléchargement depuis iCloud…")}</div>}
        {(failed || loadError) && <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-muted-foreground">{loadError ? t("Impossible de charger ce média : {error}.", { error: t(loadError) }) : t("Ce format ne peut pas être affiché sur cet appareil.")} {t("Le fichier original reste intact.")}</div>}
        {isTop && item.kind === "video" && !failed && <div className="absolute bottom-24 right-4 flex gap-2" onPointerDown={(event) => event.stopPropagation()}>
          <Button variant="ghost" size="icon" className="glass-strong rounded-full" title={t(paused ? "Lire la vidéo" : "Mettre en pause")} aria-label={t(paused ? "Lire la vidéo" : "Mettre en pause")} onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            if (video.paused) video.play().catch(() => setPaused(true)); else video.pause();
          }}>{paused ? <Play /> : <Pause />}</Button>
          <Button variant="ghost" size="icon" className="glass-strong rounded-full" title={t(muted ? "Activer le son" : "Couper le son")} aria-label={t(muted ? "Activer le son" : "Couper le son")} onClick={() => setMuted(!muted)}>{muted ? <VolumeX /> : <Volume2 />}</Button>
        </div>}

        {/* Top gradient overlay */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-scrim/60 to-transparent" />
        {/* Bottom gradient overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-scrim/85 to-transparent" />

        {/* Kind badge */}
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <div className="glass-strong rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-foreground/90">
            {t(item.kind === "screenshot" ? "Capture" : item.kind === "video" ? "Vidéo" : "Photo")}
          </div>
          {item.kind === "video" && (
            <div className="glass-strong flex h-7 w-7 items-center justify-center rounded-full">
              <Play className="h-3 w-3 fill-foreground text-foreground" />
            </div>
          )}
        </div>

        {/* Favorite button */}
        {isTop && (
          <Button variant="ghost" size="icon" title={t("Favori")} onPointerDown={(event) => event.stopPropagation()}
            onClick={() => toggleFav(item.id)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full glass-strong transition-transform active:scale-90"
            aria-label={t("Favori")}
          >
            <Heart
              className={cn("h-5 w-5 transition-colors", isFav ? "fill-[var(--color-favorite)] text-[var(--color-favorite)]" : "text-foreground/80")}
            />
          </Button>
        )}

        {/* File info */}
        <div className="absolute bottom-5 left-5 right-5">
          <p className="truncate text-[15px] font-medium text-media-foreground drop-shadow">{item.name}</p>
          <p className="mt-1 text-[13px] text-media-foreground/85">
            {formatDate(item.date)} · {formatMediaSize(item.sizeMB)}
          </p>
        </div>

        {/* Swipe overlays */}
        {isTop && (
          <>
            <motion.div
              style={{ opacity: keepOpacity }}
              className="pointer-events-none absolute inset-0 z-10 flex items-start justify-start px-6 pt-20"
            >
              <div
                className="rotate-[-12deg] rounded-lg border-2 border-success bg-background/90 px-4 py-2 text-2xl font-black uppercase text-success shadow-[var(--shadow-glow-success)]"
              >
                {t("Garder")}
              </div>
            </motion.div>
            <motion.div
              style={{ opacity: trashOpacity }}
              className="pointer-events-none absolute inset-0 z-10 flex items-start justify-end px-6 pt-20"
            >
              <div
                className="rotate-[12deg] rounded-lg border-2 border-destructive bg-background/90 px-4 py-2 text-2xl font-black uppercase text-destructive shadow-[var(--shadow-glow-destructive)]"
              >
                {t("Supprimer")}
              </div>
            </motion.div>
            <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-scrim" />
          </>
        )}
      </div>
    </motion.div>
  );
}
