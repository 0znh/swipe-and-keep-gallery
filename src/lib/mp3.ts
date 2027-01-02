// Local video -> MP3 conversion: the audio track is decoded and re-encoded on the device.
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import * as lamejs from "@breezystack/lamejs";
import { extractAudio } from "./mp4-audio";

const MAX_BYTES = 300 * 1024 * 1024;
const BLOCK = 1152;

const decode = (data: ArrayBuffer) =>
  // decodeAudioData resamples to the context rate.
  new OfflineAudioContext(2, 1, 44100).decodeAudioData(data);

async function readSound(file: File): Promise<{ data: Float32Array[]; sampleRate: number }> {
  const fromBuffer = (audio: AudioBuffer) => ({
    data: Array.from({ length: Math.min(2, audio.numberOfChannels) }, (_, i) => audio.getChannelData(i)),
    sampleRate: audio.sampleRate,
  });
  const track = await extractAudio(file);
  if (track?.kind === "pcm") return { data: track.channels, sampleRate: track.sampleRate };
  if (track?.kind === "aac") {
    try { return fromBuffer(await decode(track.data.buffer)); } catch { /* try the whole file */ }
  }
  // Other containers (WebM...) are decoded as a whole, which needs much more memory.
  if (file.size > MAX_BYTES) throw new Error("Vidéo trop lourde (300 Mo maximum).");
  try { return fromBuffer(await decode(await file.arrayBuffer())); }
  catch { throw new Error("Impossible de lire le son de cette vidéo (vidéo sans son ou format non pris en charge)."); }
}

export async function videoToMp3(file: File, onProgress: (percent: number) => void) {
  const { data, sampleRate } = await readSound(file);
  const channels = data.length;
  const length = data[0].length;
  const encoder = new lamejs.Mp3Encoder(channels, sampleRate, 160);
  const parts: BlobPart[] = [];
  const toInt = (samples: Float32Array) => {
    const out = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) out[i] = Math.max(-1, Math.min(1, samples[i])) * 32767;
    return out;
  };
  for (let start = 0, n = 0; start < length; start += BLOCK, n++) {
    const blocks = data.map((channel) => toInt(channel.subarray(start, start + BLOCK)));
    const encoded = encoder.encodeBuffer(blocks[0], blocks[1]);
    if (encoded.length) parts.push(new Uint8Array(encoded));
    if (n % 100 === 0) {
      onProgress(Math.floor((100 * start) / length));
      await new Promise((resolve) => setTimeout(resolve)); // keep the screen responsive
    }
  }
  const end = encoder.flush();
  if (end.length) parts.push(new Uint8Array(end));
  return new Blob(parts, { type: "audio/mpeg" });
}

export const mp3Name = (name: string) => `${name.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N} _-]/gu, "_") || "audio"}.mp3`;

export async function saveMp3(blob: Blob, name: string) {
  if (!Capacitor.isNativePlatform()) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    return;
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const { uri } = await Filesystem.writeFile({ path: name, data: base64, directory: Directory.Cache });
  try { await Share.share({ title: name, files: [uri] }); }
  catch (error) { if (!/cancel/i.test(String((error as Error)?.message))) throw error; }
}
