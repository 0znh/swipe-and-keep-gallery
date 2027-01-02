# SwipePhoto : App

Triez vos photos et vidéos d'un geste : à droite on garde, à gauche on met à la corbeille. Rien n'est supprimé de la galerie sans votre confirmation.

**Développé par 0znh** · Discord : `0znh` · [Soutenir sur PayPal](https://paypal.me/zatyroxyt)

## Fonctions

- Galerie native sur Android (11 ou plus récent) et iOS (15 ou plus récent), y compris les médias stockés sur iCloud
- Filtres photos, vidéos, captures d'écran, favoris, annulation, mode rapide, statistiques
- Conversion de vidéos (MP4, MOV…) en MP3 sur le téléphone
- Français, English, Español, thème clair ou sombre
- Vérification des mises à jour

## Installer

Les fichiers sont publiés dans les [Releases](https://github.com/0znh/swipe-and-keep-gallery/releases).

- **Android** : ouvrir le fichier `.apk`. Une version de test déjà installée doit être désinstallée avant d'installer une nouvelle.
- **iPhone** : l'`.ipa` n'est pas signé. L'installer avec [Sideloadly](https://sideloadly.io) et votre identifiant Apple. Avec un compte gratuit, il faut le réinstaller tous les 7 jours.

## AltStore

Dans AltStore : **Sources → +**, puis collez cette adresse :

```
https://raw.githubusercontent.com/0znh/swipe-and-keep-gallery/main/altstore.json
```

## Compiler

| Version | Comment |
| --- | --- |
| Android (APK) | GitHub → Actions → **Build APK** → Run workflow |
| iOS (IPA) | [Codemagic](https://codemagic.io) avec `codemagic.yaml`, ou GitHub → Actions → **Build IPA** |

Les deux versions viennent du même code. Le projet Xcode est généré pendant la compilation par `scripts/setup-ios.sh`.

## Publier une mise à jour

1. Augmenter le numéro dans `src/lib/version.ts` (et `versionCode` / `versionName` dans `android/app/build.gradle`).
2. Compiler l'APK et l'IPA.
3. GitHub → Releases → **Draft a new release**, avec l'étiquette `v` + le numéro (exemple : `v1.1.0`), puis joindre les deux fichiers.

L'application compare son numéro à celui de la dernière release.

## Confidentialité

Vos photos et vidéos ne quittent jamais le téléphone (sauf le téléchargement depuis votre propre iCloud).

Des statistiques anonymes sont activées par défaut et se coupent dans **Paramètres → Aider à améliorer l'application**. Sont envoyés : le système (iOS ou Android), la version, la langue, l'indication « première ouverture / première ouverture du jour / du mois », et le nombre de médias gardés, mis à la corbeille, supprimés ou convertis. Aucun identifiant, aucun nom de fichier, aucun média. Le serveur ([`panel/worker.js`](panel/worker.js), hébergé chez Cloudflare) ne garde que des totaux par jour et n'enregistre pas l'adresse IP. Cloudflare la voit passer, comme tout hébergeur.

La vérification des mises à jour interroge GitHub. Elle se désactive aussi dans les paramètres.

## Développement

```sh
npm install
npm run dev
```

Application développée essentiellement avec [Claude](https://claude.ai) et [Lovable](https://lovable.dev).
