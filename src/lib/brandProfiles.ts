// Day 31: Multi-Client Brand Profiles for Personal Production Factory
// Switch between channels / client teachers in 1 tap (zero DB migration)

export interface BrandProfilePreset {
  id: string;
  brandName: string;
  fontId: string;
  paletteId: string;
  surface: string;
}

const STORAGE_KEY = "ostaz_motion_brand_profiles_v1";
const MAX_PRESETS = 12;

export function loadBrandProfiles(): BrandProfilePreset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BrandProfilePreset[]) : [];
  } catch {
    return [];
  }
}

export function saveBrandProfile(
  preset: Omit<BrandProfilePreset, "id">
): BrandProfilePreset[] {
  if (typeof window === "undefined") return [];
  const name = (preset.brandName || "").trim();
  if (!name) return loadBrandProfiles();

  const current = loadBrandProfiles();
  const existingIdx = current.findIndex(
    (p) => p.brandName.toLowerCase() === name.toLowerCase()
  );

  const entry: BrandProfilePreset = {
    id:
      existingIdx >= 0
        ? current[existingIdx].id
        : `bp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: name,
    fontId: preset.fontId || "cairo",
    paletteId: preset.paletteId || "auto",
    surface: preset.surface || "whiteboard",
  };

  const next =
    existingIdx >= 0
      ? current.map((p, i) => (i === existingIdx ? entry : p))
      : [entry, ...current].slice(0, MAX_PRESETS);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteBrandProfile(id: string): BrandProfilePreset[] {
  if (typeof window === "undefined") return [];
  const next = loadBrandProfiles().filter((p) => p.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
