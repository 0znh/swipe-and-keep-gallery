export type MediaKind = "photo" | "video" | "screenshot";

export interface MediaItem {
  id: string;
  url: string;
  thumb?: string;
  kind: MediaKind;
  name: string;
  date: string; // ISO
  sizeMB: number;
}

// Curated Unsplash + sample videos. Stable, public, hotlinkable.
const photos = [
  { id: "p1", q: "1502082553048-f009c37129b9", name: "Forest_Path.jpg" },
  { id: "p2", q: "1500530855697-b586d89ba3ee", name: "Mountain_Lake.jpg" },
  { id: "p3", q: "1493558103817-58b2924bce98", name: "City_Lights.jpg" },
  { id: "p4", q: "1519682337058-a94d519337bc", name: "Desert_Dunes.jpg" },
  { id: "p5", q: "1469474968028-56623f02e42e", name: "Sunset_Field.jpg" },
  { id: "p6", q: "1470770841072-f978cf4d019e", name: "Cabin_Norway.jpg" },
  { id: "p7", q: "1518837695005-2083093ee35b", name: "Ocean_Waves.jpg" },
  { id: "p8", q: "1500964757637-c85e8a162699", name: "Iceberg.jpg" },
  { id: "p9", q: "1501785888041-af3ef285b470", name: "Lake_Reflection.jpg" },
  { id: "p10", q: "1444080748397-f442aa95c3e5", name: "Coastal_Cliffs.jpg" },
];

const screenshots = [
  { id: "s1", q: "1551288049-bebda4e38f71", name: "IMG_Chart_2025.png" },
  { id: "s2", q: "1460925895917-afdab827c52f", name: "IMG_Analytics.png" },
  { id: "s3", q: "1556761175-5973dc0f32e7", name: "IMG_Dashboard.png" },
];

const videos = [
  {
    id: "v1",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    thumb: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&q=70",
    name: "VID_Sunset_Hike.mp4",
  },
  {
    id: "v2",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    thumb: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&q=70",
    name: "VID_Coffee_Morning.mp4",
  },
];

function isoMinus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export const DEMO_MEDIA: MediaItem[] = [
  ...photos.map((p, i) => ({
    id: p.id,
    url: `https://images.unsplash.com/photo-${p.q}?w=1400&q=80&auto=format&fit=crop`,
    thumb: `https://images.unsplash.com/photo-${p.q}?w=400&q=60&auto=format&fit=crop`,
    kind: "photo" as MediaKind,
    name: p.name,
    date: isoMinus(i * 3 + 2),
    sizeMB: +(1.2 + Math.random() * 4).toFixed(1),
  })),
  ...screenshots.map((s, i) => ({
    id: s.id,
    url: `https://images.unsplash.com/photo-${s.q}?w=1400&q=80&auto=format&fit=crop`,
    thumb: `https://images.unsplash.com/photo-${s.q}?w=400&q=60&auto=format&fit=crop`,
    kind: "screenshot" as MediaKind,
    name: s.name,
    date: isoMinus(i * 5 + 1),
    sizeMB: +(0.4 + Math.random() * 1.2).toFixed(1),
  })),
  ...videos.map((v, i) => ({
    id: v.id,
    url: v.url,
    thumb: v.thumb,
    kind: "video" as MediaKind,
    name: v.name,
    date: isoMinus(i * 7 + 4),
    sizeMB: +(18 + Math.random() * 40).toFixed(1),
  })),
].sort(() => Math.random() - 0.5);
