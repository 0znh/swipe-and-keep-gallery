import { useRef, useState } from "react";
import { Download, LoaderCircle, Music } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TEXTS, useT } from "@/lib/i18n";
import { mp3Name, saveMp3, videoToMp3 } from "@/lib/mp3";
import { sendStats, track } from "@/lib/telemetry";

export function Converter() {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [result, setResult] = useState<{ blob: Blob; name: string }>();
  const convert = async (file: File) => {
    setResult(undefined);
    setPercent(0);
    try {
      const blob = await videoToMp3(file, setPercent);
      setResult({ blob, name: mp3Name(file.name) });
      track("converted");
      void sendStats();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toast.error(t(message in TEXTS ? message : "La conversion a échoué. Essayez une vidéo plus courte."));
    } finally { setPercent(null); }
  };
  return <div>
    <input ref={input} type="file" accept="video/*,.mp4,.mov,.m4v,.3gp,.webm,.mkv" className="hidden" onChange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (file) void convert(file);
    }} />
    <Button variant="outline" className="w-full justify-between" disabled={percent !== null} onClick={() => input.current?.click()}>
      <span className="flex items-center gap-2"><Music className="size-4" />{percent === null ? t("Convertir une vidéo en MP3 (MP4, MOV…)") : t("Conversion… {n} %", { n: percent })}</span>
      {percent !== null && <LoaderCircle className="size-4 animate-spin" />}
    </Button>
    {result && <Button className="mt-2 w-full" onClick={() => saveMp3(result.blob, result.name).catch(() => toast.error(t("Impossible d’enregistrer le MP3.")))}>
      <Download /> {t("Enregistrer / partager le MP3")}
    </Button>}
    <p className="mt-2 text-xs text-muted-foreground">{t("La conversion se fait sur le téléphone : la vidéo n’est envoyée nulle part.")}</p>
  </div>;
}
