// Day 25: Reusable Media Library (Saved Maps, Diagrams & Logos) stored cleanly in browser storage

export interface SavedMediaAsset {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

const STORAGE_KEY = "ostaz_motion_media_library_v1";
const MAX_ITEMS = 24;

export function loadMediaLibrary(): SavedMediaAsset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedMediaAsset[]) : [];
  } catch {
    return [];
  }
}

export function saveToMediaLibrary(
  name: string,
  dataUrl: string
): SavedMediaAsset[] {
  if (typeof window === "undefined" || !dataUrl) return [];
  const current = loadMediaLibrary();
  // Deduplicate by exact dataUrl
  const filtered = current.filter((item) => item.dataUrl !== dataUrl);
  const next: SavedMediaAsset[] = [
    {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: (name || "صورة / خريطة").slice(0, 42),
      dataUrl,
      createdAt: Date.now(),
    },
    ...filtered,
  ].slice(0, MAX_ITEMS);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // If quota is tight, keep latest 10 items
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 10)));
    } catch {
      // Ignore storage quota overflow gracefully
    }
  }
  return next;
}

export function removeFromMediaLibrary(id: string): SavedMediaAsset[] {
  if (typeof window === "undefined") return [];
  const next = loadMediaLibrary().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
