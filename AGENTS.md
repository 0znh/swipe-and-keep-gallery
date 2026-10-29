# Architecture
- Personal media and sorting state stay device-local in IndexedDB; never upload private gallery files or replace them with hosted assets.
- Use a shared system file selector for photos and videos on web and Capacitor; selection grants access to copies, not permission to delete originals.
- The sorting queue contains only undecided media; decisions remove one item, and undo restores its exact position so filters cannot skip other media.