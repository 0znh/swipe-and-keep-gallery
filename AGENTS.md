# Architecture
- Personal media and sorting state stay device-local in IndexedDB; never upload private gallery files or replace them with hosted assets.
- Web and iOS use a system file selector for local copies; Android uses a local Capacitor MediaStore plugin with durable content URI references, so originals can be removed only through system confirmation.
- The sorting queue contains only undecided media; decisions remove one item, and undo restores its exact position so filters cannot skip other media.
- Only verified native deletions leave Android app trash; refused, inaccessible and failed items remain, and native trash never auto-expires because destructive operations require confirmation.
- Appearance is stored separately from sorting state in IndexedDB and applied via semantic CSS theme tokens; this preserves device-local preferences without uploading gallery data.
- Capacitor packages the TanStack SPA shell from dist/client via build:native, with Nitro disabled only in native mode; hosted preview and production retain their existing server configuration.
- Android preparation must package CDN asset pointers into matching paths under dist/client before Capacitor sync, so bundled support imagery works on the device without the hosted asset proxy; scripts under scripts/ run locally with Node, never inside the app server.
- MainActivity consumes Android Back through its lifecycle-bound dispatcher and forwards swipephoto-back to the shared useBackClose stack; an empty stack does nothing, preventing exit even before hydration.
- Sorting controls add bottom safe-area insets to their normal spacing so Android system navigation never covers touch targets.
