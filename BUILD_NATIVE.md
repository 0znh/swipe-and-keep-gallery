# Build SwipePhoto en app native iOS / Android

## Préparer l’APK sur Windows (chemin conseillé)

1. Dans GitHub : **Code → Download ZIP**, puis **Extraire tout**. Ouvrir le dossier qui contient `package.json` et `PREPARER_ANDROID.cmd`.
2. Installer **Node.js 22 LTS ou plus récent** et **Android Studio**. Ouvrir Android Studio une première fois et terminer son installation du SDK. Installer Android SDK Platform 36 dans **SDK Manager** ; utiliser le JDK 21 pour Gradle.
3. Double-cliquer sur **PREPARER_ANDROID.cmd**. Une connexion Internet est nécessaire pour télécharger les dépendances et le QR code. Le script installe les dépendances, compile la version embarquée, inclut le QR code pour qu’il fonctionne hors connexion, synchronise les plugins Android et ouvre Android Studio. En cas d’erreur, il s’arrête et laisse le message visible.
4. Dans Android Studio, attendre la fin de **Gradle Sync**, sélectionner la variante **debug**, puis **Build → Generate App Bundles or APKs → Generate APKs** (selon la version : **Build APK(s)**).
5. Récupérer `android/app/build/outputs/apk/debug/app-debug.apk`. Le transférer sur le téléphone Android 11+ et autoriser l’installation depuis cette source pour le tester.

Alternative dans CMD, ouvert dans le dossier du projet :

```bat
npm install
npm run android:prepare
npm run android:open
```

Après chaque mise à jour récupérée depuis GitHub, refaire ces trois commandes. **Ne pas exécuter `npx cap add android` : le dossier Android existe déjà.** Utiliser `android:prepare` plutôt qu’une simple synchronisation pour inclure également le QR code.

Le projet contient le plugin de galerie, les permissions Android et la confirmation système de suppression. Il ne contient pas encore un APK compilé ou signé. Les tests sur un vrai téléphone restent indispensables : accès complet/limité/refusé, lecture photo et vidéo, refus de suppression (corbeille intacte), acceptation (originaux supprimés), puis réouverture.

Pour Google Play, générer un **Android App Bundle signé (.aab)** via **Build → Generate Signed App Bundle / APK** avec votre propre clé de signature. Conserver cette clé et ses mots de passe hors du dépôt ; la déclaration d’accès aux photos/vidéos et les informations de publication restent à compléter.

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
npm run build:native

# 4. Ajouter les plateformes natives (crée les dossiers /ios et /android)
npx cap add ios
npx cap add android

# 5. Sync le code web dans les projets natifs
npx cap sync
```

---

## À chaque modification du code web

```bash
npm run android:prepare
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

Sur **Android 11+**, le plugin local `@swipephoto/android-gallery` demande les permissions à l’ouverture et charge les photos et vidéos autorisées via MediaStore, par pages de 200 métadonnées. Les fichiers ne sont ni copiés ni envoyés en ligne. Android 13 utilise READ_MEDIA_IMAGES/READ_MEDIA_VIDEO ; Android 14+ accepte aussi l’accès à une sélection avec READ_MEDIA_VISUAL_USER_SELECTED. Un accès limité n’est jamais présenté comme un accès complet. Le bouton de galerie permet de redemander l’accès/actualiser. Android 10 et antérieur ne sont pas pris en charge par ce flux natif.

Sur **web et iOS**, « Choisir mes photos et vidéos » conserve le sélecteur système et les copies locales. Aucun droit de suppression des originaux n’est obtenu.

Les fichiers sélectionnés et les actions de tri sont conservés localement dans IndexedDB. Ils ne sont pas envoyés en ligne. L’import peut échouer si le stockage disponible est insuffisant ; importer des lots plus petits. Effacer les données de l’application ou du navigateur efface cette sauvegarde. Les formats HEIC/HEIF et certains codecs vidéo dépendent des capacités de l’appareil ; une erreur de lecture est affichée pour les formats non lisibles.

Les permissions Android et l’activité privée de confirmation sont déclarées dans le manifeste du plugin et fusionnées lors de `npx cap sync android`. Le plugin local doit rester dans le dépôt avec sa dépendance `file:`. Aucun ajout manuel dans MainActivity n’est requis : Capacitor découvre la classe annotée. Les accès étendus photos/vidéos sont soumis à la politique Google Play ; préparer la déclaration d’usage correspondant au tri de galerie avant soumission.

## Corbeille et limites

- Web/iOS : copies locales conservées 30 jours, effacées avec confirmation dans l’app ; originaux intacts.
- Android : références aux originaux conservées dans la corbeille jusqu’à une suppression explicitement confirmée ; aucune suppression automatique à 30 jours.
- « Supprimer tout » demande confirmation dans l’app, puis ouvre le **dialogue système Android** via MediaStore.createDeleteRequest, par lots de 500 maximum. Refus, erreur, accès révoqué ou résultat non vérifiable : médias conservés dans la corbeille. Seuls les identifiants vérifiés absents sont retirés, avec leur historique d’annulation. En accès limité, Android peut empêcher la vérification ; dans ce cas les références restent par prudence.
- Le dialogue de suppression est une vraie suppression MediaStore, pas une promesse de restauration dans l’album « Supprimés récemment » du téléphone.
- Les statistiques affichent le volume en corbeille, pas une estimation fictive d’espace libéré.

## Vérifications obligatoires sur Android

Après récupération des changements : `npm install`, `npm run build:native`, puis `npx cap sync android` et `npx cap open android` (ajouter la plateforme avec `npx cap add android` si elle n’existe pas). Le mode natif utilise le shell SPA TanStack, sans service Cloudflare dans l’APK. Capacitor prend `dist/client` ; vérifier que `dist/client/index.html` et les assets existent avant la synchronisation. Ce mode de compilation reste à valider sur votre ordinateur.

Tester sur Android 11/12, 13 et 14+ : refus initial, accès complet, accès sélectionné, photo et vidéo lisibles, swipe vers corbeille, refus du dialogue système (corbeille intacte), acceptation (originaux absents de la galerie), révocation de permission pendant le parcours, nouvelle ouverture de l’app et suppression par lots. Tester aussi rotation/retour arrière et interruption du processus pendant la confirmation. Ces vérifications physiques et la compilation Java ne sont pas exécutables dans l’environnement Lovable sans SDK Android/JDK.

---

## Important

- **Lovable ne peut pas compiler l'`.ipa`** — Apple oblige une compilation sur macOS avec Xcode et un certificat de signature lié à ton compte Apple Developer. Aucun service cloud (Codemagic, EAS Build…) ne contourne le compte Apple payant.
- La sélection, la lecture et la sauvegarde ont un parcours web testable ; la compilation native et les tests physiques iOS/Android restent nécessaires avant publication.

## Dossier android déjà prêt

Le dossier `android/` est inclus dans le projet avec les permissions galerie (photos, vidéos, accès sélectionné) et Android 11 minimum. Sur votre PC : `npm install`, `npm run android:prepare`, `npm run android:open`, puis Generate APKs. Ne pas relancer `npx cap add android`.
