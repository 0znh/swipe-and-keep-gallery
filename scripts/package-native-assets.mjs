import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";

// Run after build:native, before Capacitor copies dist/client into Android.
const projectRoot = resolve(import.meta.dirname, "..");
const output = resolve(projectRoot, process.argv[2] ?? "dist/client");
const hostingOrigin = "https://swipe-and-keep-gallery.lovable.app";

try {
  await stat(resolve(output, "index.html"));
  const asset = JSON.parse(await readFile(resolve(projectRoot, "src/assets/paypal-qr.png.asset.json"), "utf8"));
  if (!asset.url.startsWith("/__l5e/assets-v1/") || asset.url.includes("..")) {
    throw new Error("Chemin du QR code invalide.");
  }
  const response = await fetch(new URL(asset.url, hostingOrigin), { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Téléchargement du QR code impossible (${response.status}).`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (bytes.length !== asset.size || !bytes.subarray(0, 8).equals(pngSignature)) {
    throw new Error("QR code incomplet ou format incorrect. Réessayez avec une connexion Internet.");
  }
  const destination = resolve(output, `.${asset.url}`);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  console.log("QR code PayPal inclus dans l’application, disponible hors connexion.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Préparation des images impossible.");
  console.error("Exécutez npm run android:prepare depuis le dossier du projet.");
  process.exitCode = 1;
}