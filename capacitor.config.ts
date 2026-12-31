import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.swipephoto",
  appName: "SwipePhoto",
  webDir: "dist/client",
  ios: {
    contentInset: "never",
    backgroundColor: "#0a0a0a",
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: "#0a0a0a",
      showSpinner: false,
    },
  },
};

export default config;
