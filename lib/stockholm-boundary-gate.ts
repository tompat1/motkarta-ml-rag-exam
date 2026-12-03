/** Stockholms stad polygon & outer-ring corroboration gate (mirrors motkarta/stockholm_boundary.py). */

const STOCKHOLM_CENTER = { lat: 59.3326, lon: 18.0649 };
export const MAX_METRO_CURATED_KM = 17.5;
export const OUTER_SUBURB_CORROBORATION_KM = 9.0;

export const STOCKHOLM_MUNICIPALITY_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [59.4260, 17.8850],
  [59.4240, 17.9580],
  [59.3920, 17.9620],
  [59.3760, 18.0150],
  [59.3730, 18.0950],
  [59.3540, 18.1400],
  [59.3310, 18.1800],
  [59.3210, 18.1850],
  [59.3190, 18.1400],
  [59.3090, 18.1280],
  [59.2860, 18.1520],
  [59.2600, 18.1550],
  [59.2330, 18.1250],
  [59.2250, 18.0750],
  [59.2450, 18.0200],
  [59.2580, 17.9600],
  [59.2620, 17.8780],
  [59.2880, 17.8700],
  [59.3180, 17.9050],
  [59.3580, 17.8250],
  [59.3930, 17.7680],
  [59.4100, 17.8250],
];

const CURATED_SOURCE_TAGS = new Set([
  "michelin",
  "guide michelin",
  "white guide",
  "white guide nordic",
  "burgerdudes",
  "anders husa",
  "spotted by locals",
  "visit stockholm",
  "thatsup",
  "stockholm city break",
  "dn",
  "dagens nyheter",
  "svd",
  "svenska dagbladet",
  "allt om mat",
  "vagabond",
  "stora restaurangpriset",
  "sveriges bästa",
  "specialty coffee",
  "specialkaffe",
  "curated",
]);

const EXURBAN_HARD_EXCLUDE_RE = /\b(?:åkersberga|akersberga|österskär|osterskar|älta|alta)\b/i;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6371.0;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

export function pointInStockholmPolygon(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  let inside = false;
  const poly = STOCKHOLM_MUNICIPALITY_POLYGON;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect = (yi > latitude) !== (yj > latitude)
      && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export type GateablePlace = {
  latitude?: number | null;
  longitude?: number | null;
  area?: string | null;
  address?: string | null;
  cuisine?: string | null;
  tags?: string[] | null;
  evidence?: {
    specialistGuide?: number;
    independentEditorial?: number;
  } | null;
  sourceFacts?: Array<{ source?: string | null }> | null;
};

export function hasCuratedCorroboration(place: GateablePlace): boolean {
  if ((place.evidence?.specialistGuide ?? 0) > 0 || (place.evidence?.independentEditorial ?? 0) > 0) {
    return true;
  }
  if ((place.tags ?? []).some((tag) => CURATED_SOURCE_TAGS.has(String(tag).trim().toLowerCase()))) {
    return true;
  }
  if ((place.sourceFacts ?? []).some((fact) => {
    const src = String(fact?.source ?? "").trim().toLowerCase();
    return Boolean(src) && !src.includes("openstreetmap");
  })) {
    return true;
  }
  return false;
}

export function passesMapPublicationGate(place: GateablePlace): boolean {
  const lat = place.latitude;
  const lon = place.longitude;
  if (typeof lat !== "number" || typeof lon !== "number") return true;

  const distKm = haversineKm(STOCKHOLM_CENTER.lat, STOCKHOLM_CENTER.lon, lat, lon);
  if (distKm > MAX_METRO_CURATED_KM) return false;

  const locationText = `${place.area ?? ""} ${place.address ?? ""}`;
  if (EXURBAN_HARD_EXCLUDE_RE.test(locationText)) return false;

  const curated = hasCuratedCorroboration(place);
  if (!pointInStockholmPolygon(lat, lon)) {
    return curated;
  }

  if (distKm > OUTER_SUBURB_CORROBORATION_KM && !curated) {
    const hasFacts = (place.sourceFacts?.length ?? 0) > 0;
    const hasCuisine = Boolean(String(place.cuisine ?? "").trim());
    return hasFacts && hasCuisine;
  }

  return true;
}
