import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";

// Stack of open windows: the Android back button closes the most recent one
// instead of quitting the app.
const stack: { close: () => void }[] = [];
let installed = false;

async function install() {
  if (installed || !Capacitor.isNativePlatform()) return;
  installed = true;
  const { App } = await import("@capacitor/app");
  await App.addListener("backButton", () => {
    const top = stack[stack.length - 1];
    if (top) top.close();
    else void App.minimizeApp();
  });
}

export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    void install();
    if (!open) return;
    const entry = { close: () => ref.current() };
    stack.push(entry);
    return () => { const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1); };
  }, [open]);
}

export function useBackButtonSetup() {
  useEffect(() => { void install(); }, []);
}
