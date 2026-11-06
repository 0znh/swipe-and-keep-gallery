import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { createBackStack } from "./back-stack";

// Stack of open windows: the Android back button closes the most recent one
// instead of quitting the app.
const stack = createBackStack();
let installed = false;

function install() {
  if (installed || Capacitor.getPlatform() !== "android") return;
  installed = true;
  window.addEventListener("swipephoto-back", () => stack.back());
}

export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    void install();
    if (!open) return;
    return stack.push(() => ref.current());
  }, [open]);
}

export function useBackButtonSetup() {
  useEffect(() => { void install(); }, []);
}
