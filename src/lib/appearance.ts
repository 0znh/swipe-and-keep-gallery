import { translate } from "./i18n";
import { create } from "zustand";
import { readAppearance, saveAppearance } from "./gallery-storage";
import { toast } from "sonner";

export const useAppearance = create<{ theme: "light" | "dark"; setTheme: (theme: "light" | "dark") => void }>((set) => ({
  theme: "dark",
  setTheme: (theme) => {
    set({ theme });
    void saveAppearance(theme).catch(() => toast.error(translate("Le thème n’a pas pu être enregistré sur cet appareil.")));
  },
}));

export async function initializeAppearance() {
  try { useAppearance.setState({ theme: await readAppearance() }); } catch { /* Default remains dark when storage is unavailable. */ }
}