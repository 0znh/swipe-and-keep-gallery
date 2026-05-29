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

## Permissions pellicule

Capacitor ajoute automatiquement les permissions, mais vérifie :

**iOS — `ios/App/App/Info.plist`** (ajouter si absent) :
```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>SwipePhoto a besoin d'accéder à ta pellicule pour t'aider à la trier.</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>SwipePhoto a besoin d'enregistrer les modifications dans ta pellicule.</string>
```

**Android — `android/app/src/main/AndroidManifest.xml`** :
```xml
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES"/>
<uses-permission android:name="android.permission.READ_MEDIA_VIDEO"/>
```

---

## Important

- **Lovable ne peut pas compiler l'`.ipa`** — Apple oblige une compilation sur macOS avec Xcode et un certificat de signature lié à ton compte Apple Developer. Aucun service cloud (Codemagic, EAS Build…) ne contourne le compte Apple payant.
- Le picker actuel utilise `Camera.pickImages` : l'utilisateur sélectionne un lot (50 max) à la fois. Pour parcourir **toute** la pellicule sans picker, ajoute le plugin `@capacitor-community/media` (modèle de permission plus large).
