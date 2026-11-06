// A root-level Back is deliberately consumed without leaving the app.
export function createBackStack() {
  const entries: { close: () => void }[] = [];
  return {
    push(close: () => void) {
      const entry = { close };
      entries.push(entry);
      return () => {
        const index = entries.indexOf(entry);
        if (index >= 0) entries.splice(index, 1);
      };
    },
    back() {
      entries.at(-1)?.close();
    },
  };
}