import { create } from "zustand";

export type Lang = "fr" | "en" | "es";
export const LANGS: { key: Lang; label: string }[] = [
  { key: "fr", label: "Français" },
  { key: "en", label: "English" },
  { key: "es", label: "Español" },
];

// Keys are the French texts; values are [English, Spanish].
export const TEXTS: Record<string, [string, string]> = {
  "Statistiques": ["Statistics", "Estadísticas"],
  "Paramètres": ["Settings", "Ajustes"],
  "Corbeille": ["Trash", "Papelera"],
  "Galerie · Tri": ["Gallery · Sorting", "Galería · Orden"],
  "{n} restant": ["{n} left", "{n} restante"],
  "{n} restants": ["{n} left", "{n} restantes"],
  "Rapide": ["Fast", "Rápido"],
  "Tout": ["All", "Todo"],
  "Photos": ["Photos", "Fotos"],
  "Vidéos": ["Videos", "Vídeos"],
  "Captures": ["Screenshots", "Capturas"],
  "Capture": ["Screenshot", "Captura"],
  "Vidéo": ["Video", "Vídeo"],
  "Photo": ["Photo", "Foto"],
  "Supprimer": ["Delete", "Eliminar"],
  "Garder": ["Keep", "Guardar"],
  "Annuler": ["Undo", "Deshacer"],
  "Favori": ["Favorite", "Favorito"],
  "Aucun média dans ce filtre": ["Nothing in this filter", "No hay nada en este filtro"],
  "Tout est trié": ["All sorted", "Todo ordenado"],
  "Voir tous les médias": ["Show everything", "Ver todo"],
  "Lire la vidéo": ["Play video", "Reproducir vídeo"],
  "Mettre en pause": ["Pause", "Pausar"],
  "Activer le son": ["Unmute", "Activar sonido"],
  "Couper le son": ["Mute", "Silenciar"],
  "Téléchargement depuis iCloud…": ["Downloading from iCloud…", "Descargando de iCloud…"],
  "Impossible de charger ce média : {error}.": ["Could not load this item: {error}.", "No se pudo cargar este archivo: {error}."],
  "Ce format ne peut pas être affiché sur cet appareil.": ["This format cannot be shown on this device.", "Este formato no se puede mostrar en este dispositivo."],
  "Le fichier original reste intact.": ["The original file is untouched.", "El archivo original no se modifica."],
  "Vue d'ensemble de ta session": ["Your session at a glance", "Resumen de tu sesión"],
  "Triés": ["Sorted", "Ordenados"],
  "Gardés": ["Kept", "Guardados"],
  "En corbeille": ["In trash", "En la papelera"],
  "Favoris": ["Favorites", "Favoritos"],
  "Volume en corbeille": ["Size in trash", "Tamaño en la papelera"],
  "Copies en corbeille": ["Copies in trash", "Copias en la papelera"],
  "Les originaux sont supprimés uniquement après confirmation dans {os}.": ["Originals are only deleted after you confirm in {os}.", "Los originales solo se eliminan tras confirmarlo en {os}."],
  "Aucun original n’est supprimé de la galerie du téléphone.": ["No original is deleted from your phone's gallery.", "No se elimina ningún original de la galería."],
  "Originaux en attente de confirmation {os}": ["Originals waiting for {os} confirmation", "Originales pendientes de confirmación de {os}"],
  "Copies conservées {n} jours": ["Copies kept for {n} days", "Copias guardadas {n} días"],
  "Suppression…": ["Deleting…", "Eliminando…"],
  "Supprimer tout": ["Delete all", "Eliminar todo"],
  "{os} demandera votre confirmation pour supprimer les originaux. Un refus conserve les médias ici.": ["{os} will ask you to confirm before deleting originals. If you refuse, they stay here.", "{os} pedirá confirmación antes de eliminar los originales. Si la rechazas, se quedan aquí."],
  "Ces médias sont des copies importées : les supprimer ici n’efface pas les fichiers d’origine.": ["These are imported copies: deleting them here does not erase the original files.", "Son copias importadas: eliminarlas aquí no borra los archivos originales."],
  "Vider la corbeille": ["Empty trash", "Vaciar la papelera"],
  "Demander à {os} de supprimer les originaux de cette corbeille ({n} médias) ?": ["Ask {os} to delete the originals in this trash ({n} items)?", "¿Pedir a {os} que elimine los originales de la papelera ({n} archivos)?"],
  "Supprimer les {n} copies de cette corbeille ? Cette action est irréversible.": ["Delete the {n} copies in this trash? This cannot be undone.", "¿Eliminar las {n} copias de la papelera? No se puede deshacer."],
  "Fermer": ["Close", "Cerrar"],
  "Annuler la suppression": ["Cancel", "Cancelar"],
  "En attente d’{os}…": ["Waiting for {os}…", "Esperando a {os}…"],
  "Confirmer la suppression": ["Confirm deletion", "Confirmar eliminación"],
  "Corbeille vide": ["Trash is empty", "Papelera vacía"],
  "Confirmation requise": ["Confirmation needed", "Falta confirmar"],
  "{n}j restants": ["{n}d left", "quedan {n} d"],
  "Restaurer": ["Restore", "Restaurar"],
  "Les médias refusés ou dont la suppression n’a pas été vérifiée restent dans la corbeille.": ["Items you refused, or whose deletion could not be verified, stay in the trash.", "Los archivos rechazados o sin verificar se quedan en la papelera."],
  "Suppression confirmée dans {os}.": ["Deletion confirmed in {os}.", "Eliminación confirmada en {os}."],
  "Corbeille vidée.": ["Trash emptied.", "Papelera vaciada."],
  "Suppression impossible. Les médias restent dans la corbeille.": ["Deletion failed. The items stay in the trash.", "No se pudo eliminar. Los archivos siguen en la papelera."],
  "Choisir mes photos et vidéos": ["Choose my photos and videos", "Elegir mis fotos y vídeos"],
  "Chargement en cours…": ["Loading…", "Cargando…"],
  "Autoriser et charger ma galerie": ["Allow and load my gallery", "Permitir y cargar mi galería"],
  "Photos et vidéos de la galerie": ["Gallery photos and videos", "Fotos y vídeos de la galería"],
  "Seules les photos et vidéos autorisées sont affichées.": ["Only the photos and videos you allowed are shown.", "Solo se muestran las fotos y vídeos permitidos."],
  "Impossible de charger la galerie.": ["Could not load the gallery.", "No se pudo cargar la galería."],
  "{n} média ajouté": ["{n} item added", "{n} archivo añadido"],
  "{n} médias ajoutés": ["{n} items added", "{n} archivos añadidos"],
  "Ces fichiers sont déjà importés ou ne sont pas des photos ou vidéos.": ["These files are already imported or are not photos or videos.", "Estos archivos ya están importados o no son fotos ni vídeos."],
  "Certains fichiers étaient déjà importés ou ne sont pas pris en charge.": ["Some files were already imported or are not supported.", "Algunos archivos ya estaban importados o no son compatibles."],
  "Import impossible. Vérifiez l’espace disponible et sélectionnez moins de fichiers.": ["Import failed. Check free space and select fewer files.", "Error al importar. Revisa el espacio libre y elige menos archivos."],
  "Accès limité aux médias autorisés.": ["Access limited to the items you allowed.", "Acceso limitado a los archivos permitidos."],
  "Accès galerie indisponible.": ["Gallery access unavailable.", "Acceso a la galería no disponible."],
  "Accès à la galerie refusé. Autorisez les photos et vidéos dans les réglages du téléphone, puis réessayez.": ["Gallery access refused. Allow photos and videos in your phone settings, then try again.", "Acceso a la galería denegado. Permite fotos y vídeos en los ajustes del teléfono y vuelve a intentarlo."],
  "Chargement de la galerie": ["Loading the gallery", "Cargando la galería"],
  "Mes photos et vidéos": ["My photos and videos", "Mis fotos y vídeos"],
  "Vos médias restent sur cet appareil. La suppression des originaux demande votre confirmation dans {os}.": ["Your media stays on this device. Deleting originals requires your confirmation in {os}.", "Tus archivos se quedan en este dispositivo. Eliminar originales requiere tu confirmación en {os}."],
  "Vos fichiers restent sur cet appareil. La corbeille concerne les copies importées ; les originaux de votre galerie ne sont pas supprimés.": ["Your files stay on this device. The trash only holds imported copies; gallery originals are not deleted.", "Tus archivos se quedan en este dispositivo. La papelera solo contiene copias importadas; los originales no se eliminan."],
  "La sauvegarde locale est indisponible. Vérifiez l’espace disponible et les réglages de votre navigateur.": ["Local saving is unavailable. Check free space and your browser settings.", "El guardado local no está disponible. Revisa el espacio libre y los ajustes del navegador."],
  "Vos dernières actions n’ont pas pu être sauvegardées sur cet appareil.": ["Your latest actions could not be saved on this device.", "No se pudieron guardar tus últimas acciones."],
  "Fermer les paramètres": ["Close settings", "Cerrar ajustes"],
  "Apparence": ["Appearance", "Apariencia"],
  "Clair": ["Light", "Claro"],
  "Sombre": ["Dark", "Oscuro"],
  "Langue": ["Language", "Idioma"],
  "Outils": ["Tools", "Herramientas"],
  "Convertir une vidéo en MP3 (MP4, MOV…)": ["Convert a video to MP3 (MP4, MOV…)", "Convertir un vídeo a MP3 (MP4, MOV…)"],
  "La conversion se fait sur le téléphone : la vidéo n’est envoyée nulle part.": ["Conversion happens on your phone: the video is not sent anywhere.", "La conversión se hace en el teléfono: el vídeo no se envía a ningún sitio."],
  "Conversion… {n} %": ["Converting… {n}%", "Convirtiendo… {n} %"],
  "Enregistrer / partager le MP3": ["Save / share the MP3", "Guardar / compartir el MP3"],
  "Vidéo trop lourde (300 Mo maximum).": ["Video too large (300 MB maximum).", "Vídeo demasiado grande (máximo 300 MB)."],
  "Impossible de lire le son de cette vidéo (vidéo sans son ou format non pris en charge).": ["Could not read the sound of this video (no audio or unsupported format).", "No se pudo leer el sonido (vídeo sin audio o formato no compatible)."],
  "La conversion a échoué. Essayez une vidéo plus courte.": ["Conversion failed. Try a shorter video.", "La conversión falló. Prueba con un vídeo más corto."],
  "Impossible d’enregistrer le MP3.": ["Could not save the MP3.", "No se pudo guardar el MP3."],
  "Confidentialité": ["Privacy", "Privacidad"],
  "Aider à améliorer l’application": ["Help improve the app", "Ayudar a mejorar la app"],
  "Envoie des statistiques anonymes : système (iOS ou Android), version, langue, et le nombre de médias gardés, supprimés ou convertis. Jamais vos photos, vidéos, noms de fichiers, ni d’identifiant.": ["Sends anonymous statistics: system (iOS or Android), version, language, and how many items were kept, deleted or converted. Never your photos, videos, file names, or any identifier.", "Envía estadísticas anónimas: sistema (iOS o Android), versión, idioma y cuántos archivos se guardan, eliminan o convierten. Nunca tus fotos, vídeos, nombres de archivo ni identificadores."],
  "Statistiques anonymes activées. Vous pouvez les couper dans les paramètres.": ["Anonymous statistics are on. You can turn them off in Settings.", "Las estadísticas anónimas están activadas. Puedes desactivarlas en Ajustes."],
  "Mises à jour": ["Updates", "Actualizaciones"],
  "Vérifier automatiquement": ["Check automatically", "Comprobar automáticamente"],
  "Vérifier maintenant": ["Check now", "Comprobar ahora"],
  "Vérification…": ["Checking…", "Comprobando…"],
  "Version installée : {version}": ["Installed version: {version}", "Versión instalada: {version}"],
  "Vous avez la dernière version.": ["You have the latest version.", "Tienes la última versión."],
  "Nouvelle version {version} disponible": ["New version {version} available", "Nueva versión {version} disponible"],
  "Télécharger": ["Download", "Descargar"],
  "Aucune version publiée pour le moment.": ["No release published yet.", "Todavía no hay ninguna versión publicada."],
  "Vérification impossible. Réessayez plus tard.": ["Could not check. Try again later.", "No se pudo comprobar. Inténtalo más tarde."],
  "Me soutenir sur PayPal": ["Support me on PayPal", "Apóyame en PayPal"],
  "QR code PayPal de @zatyroxyt": ["PayPal QR code of @zatyroxyt", "Código QR de PayPal de @zatyroxyt"],
  "Scannez ce QR code depuis l'application PayPal, ou touchez le bouton ci-dessus pour me soutenir.": ["Scan this QR code with the PayPal app, or tap the button above to support me.", "Escanea este código QR con la app de PayPal o toca el botón de arriba para apoyarme."],
  "Autorisez l’accès aux photos et vidéos dans les réglages du téléphone, puis réessayez.": ["Allow access to photos and videos in your phone settings, then try again.", "Permite el acceso a fotos y vídeos en los ajustes del teléfono y vuelve a intentarlo."],
  "Le thème n’a pas pu être enregistré sur cet appareil.": ["The theme could not be saved on this device.", "No se pudo guardar el tema en este dispositivo."],
  "Accès à la galerie non autorisé.": ["Gallery access not allowed.", "Acceso a la galería no autorizado."],
  "Référence média invalide": ["Invalid media reference", "Referencia de archivo no válida"],
  "Média introuvable dans la galerie": ["Item not found in the gallery", "Archivo no encontrado en la galería"],
  "pas d'aperçu sur le téléphone": ["no preview on the phone", "sin vista previa en el teléfono"],
  "téléchargement iCloud impossible": ["iCloud download failed", "falló la descarga de iCloud"],
  "iCloud ne répond pas, vérifiez la connexion": ["iCloud is not responding, check your connection", "iCloud no responde, revisa la conexión"],
  "vidéo indisponible": ["video unavailable", "vídeo no disponible"],
  "espace insuffisant": ["not enough space", "espacio insuficiente"],
  "Lot de suppression invalide": ["Invalid deletion batch", "Lote de eliminación no válido"],
  "Une suppression est déjà en cours.": ["A deletion is already in progress.", "Ya hay una eliminación en curso."],
  "Cette galerie native nécessite Android 11 ou plus récent.": ["This gallery requires Android 11 or newer.", "Esta galería requiere Android 11 o posterior."],
  "Impossible de lire la galerie. Vérifiez les autorisations Android.": ["Could not read the gallery. Check Android permissions.", "No se pudo leer la galería. Revisa los permisos de Android."],
  "La confirmation de suppression nécessite Android 11 ou plus récent.": ["Deletion confirmation requires Android 11 or newer.", "La confirmación de eliminación requiere Android 11 o posterior."],
  "Suppression non vérifiée. Les médias restent dans la corbeille.": ["Deletion not verified. The items stay in the trash.", "Eliminación no verificada. Los archivos siguen en la papelera."],
  "Application développée essentiellement avec Claude et Lovable.": ["App built mainly with Claude and Lovable.", "Aplicación desarrollada principalmente con Claude y Lovable."],
  "Ko": ["KB", "KB"],
  "Mo": ["MB", "MB"],
  "Go": ["GB", "GB"],
};

export function translate(text: string, vars: Record<string, string | number> = {}, lang: Lang = useLang.getState().lang) {
  const found = lang === "fr" ? undefined : TEXTS[text]?.[lang === "en" ? 0 : 1];
  return (found ?? text).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

function initialLang(): Lang {
  if (typeof window === "undefined") return "fr"; // server render matches <html lang="fr">
  try {
    const saved = localStorage.getItem("sp-lang");
    const code = saved ?? navigator.language.slice(0, 2);
    if (code === "en" || code === "es") return code;
  } catch { /* storage unavailable */ }
  return "fr";
}

export const useLang = create<{ lang: Lang; setLang: (lang: Lang) => void }>((set) => ({
  lang: initialLang(),
  setLang: (lang) => {
    set({ lang });
    try { localStorage.setItem("sp-lang", lang); } catch { /* kept for this session only */ }
  },
}));

export function useT() {
  const lang = useLang((state) => state.lang);
  return (text: string, vars?: Record<string, string | number>) => translate(text, vars, lang);
}

export const dateLocale = () => ({ fr: "fr-FR", en: "en-GB", es: "es-ES" })[useLang.getState().lang];
