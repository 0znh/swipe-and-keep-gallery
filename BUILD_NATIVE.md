# Build SwipePhoto en app native iOS / Android

Ce projet est une app web React **emballée avec Capacitor** pour générer un vrai `.ipa` (iOS) et `.apk` (Android).

## Prérequis

### iOS (`.ipa`)
- **Mac** avec macOS récent
- **Xcode** (App Store, gratuit)
- **Compte Apple Developer** payant (99 $/an) pour publier sur l'App Store
- CocoaPods : `sudo gem install cocoapods`

### Android (`.apk`)
- **Android Studio** (gratuit, toutes plateformes)
- Compte Google Play Developer (25 $ une fois) pour publier

---

## Étapes (une seule fois)

```bash
# 1. Cloner ton projet en local depuis Lovable (bouton "Export to GitHub" → git clone)
git clone <ton-repo>
cd <ton-projet>

# 2. Installer les deps
bun install   # ou: npm install

# 3. Build la version web
bun run build

# 4. Ajouter les plateformes natives (crée les dossiers /ios et /android)
npx cap add ios
npx cap add android

# 5. Sync le code web dans les projets natifs
npx cap sync
```

---

## À chaque modification du code web

```bash
bun run build
npx cap sync
```

---

## Lancer / builder

### iOS
```bash
npx cap open ios
```
→ Xcode s'ouvre. Sélectionne ton équipe Apple Developer dans **Signing & Capabilities**, branche ton iPhone, clique **Run** (▶).
Pour générer le `.ipa` : **Product → Archive → Distribute App**.

### Android
```bash
npx cap open android
```
→ Android Studio s'ouvre. **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## Sélection des photos et vidéos

Le bouton « Choisir mes photos et vidéos » ouvre le sélecteur système via un champ de fichiers acceptant les images et vidéos. Aucun accès silencieux à toute la pellicule n’est demandé. Selon iOS/Android, le sélecteur propose Photos, la galerie ou les fichiers ; son comportement doit être vérifié sur les appareils ciblés.

Les fichiers sélectionnés et les actions de tri sont conservés localement dans IndexedDB. Ils ne sont pas envoyés en ligne. L’import peut échouer si le stockage disponible est insuffisant ; importer des lots plus petits. Effacer les données de l’application ou du navigateur efface cette sauvegarde. Les formats HEIC/HEIF et certains codecs vidéo dépendent des capacités de l’appareil ; une erreur de lecture est affichée pour les formats non lisibles.

Ce flux ne nécessite pas de permissions générales de lecture de toute la galerie ou d’écriture dans Photos. Ne pas ajouter READ_MEDIA_IMAGES/READ_MEDIA_VIDEO uniquement pour ce sélecteur. Si un futur plugin natif utilise PhotoKit/MediaStore, configurer les permissions et descriptions exigées par ce plugin séparément.

## Corbeille et limites

- La corbeille contient uniquement les copies importées, pendant 30 jours ; l’expiration est traitée à l’ouverture de l’app et à son retour au premier plan.
- « Supprimer tout » demande confirmation et efface les copies locales de la corbeille et leur historique d’annulation.
- Les originaux du téléphone ne sont jamais supprimés. Supprimer les originaux demanderait une intégration PhotoKit/MediaStore spécifique avec autorisation et confirmation système ; elle n’est pas implémentée.
- Les statistiques affichent le volume des copies en corbeille, pas un faux espace libéré dans la pellicule.

---

## Important

- **Lovable ne peut pas compiler l'`.ipa`** — Apple oblige une compilation sur macOS avec Xcode et un certificat de signature lié à ton compte Apple Developer. Aucun service cloud (Codemagic, EAS Build…) ne contourne le compte Apple payant.
- La sélection, la lecture et la sauvegarde ont un parcours web testable ; la compilation native et les tests physiques iOS/Android restent nécessaires avant publication.
