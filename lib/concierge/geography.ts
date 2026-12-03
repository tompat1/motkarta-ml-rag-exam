import type { ConciergePlace, Coordinates } from './contracts.ts';
import { includesPhrase, normalize } from './facts.ts';
import { coordinates, distanceKm } from './gates.ts';

export interface GeoLandmark {
  name: string;
  latitude: number;
  longitude: number;
  aliases: string[];
}

export type GeoExtreme = 'northernmost' | 'southernmost' | 'easternmost' | 'westernmost' | 'most_central';
export type GeoQuadrant = 'north' | 'south' | 'east' | 'west';

export interface GeoAnchor {
  name: string;
  latitude: number;
  longitude: number;
  source: 'landmark' | 'place';
  excludePlaceId?: number;
  matchedAliases: string[];
}

export const STOCKHOLM_CENTER: Coordinates = { latitude: 59.3326, longitude: 18.0649 };

export const STOCKHOLM_LANDMARKS: readonly GeoLandmark[] = [
  // Major stations & transit hubs
  { name: 'T-Centralen', latitude: 59.3310, longitude: 18.0604, aliases: ['t-centralen', 't centralen', 'tcentralen', 'centralen', 'stockholm central', 'stockholms central', 'centralstationen', 'central station', 'arlanda express'] },
  { name: 'Slussen', latitude: 59.3204, longitude: 18.0719, aliases: ['slussen'] },
  { name: 'Odenplan', latitude: 59.3428, longitude: 18.0500, aliases: ['odenplan'] },
  { name: 'Sankt Eriksplan', latitude: 59.3396, longitude: 18.0372, aliases: ['sankt eriksplan', 'st eriksplan', 's:t eriksplan'] },
  { name: 'Fridhemsplan', latitude: 59.3322, longitude: 18.0294, aliases: ['fridhemsplan'] },
  { name: 'Hötorget', latitude: 59.3352, longitude: 18.0630, aliases: ['hotorget', 'hötorget'] },
  { name: 'Östermalmstorg', latitude: 59.3350, longitude: 18.0740, aliases: ['ostermalmstorg', 'östermalmstorg'] },
  { name: 'Karlaplan', latitude: 59.3388, longitude: 18.0906, aliases: ['karlaplan'] },
  { name: 'Medborgarplatsen', latitude: 59.3144, longitude: 18.0725, aliases: ['medborgarplatsen', 'medis'] },
  { name: 'Mariatorget', latitude: 59.3170, longitude: 18.0634, aliases: ['mariatorget'] },
  { name: 'Zinkensdamm', latitude: 59.3177, longitude: 18.0502, aliases: ['zinkensdamm', 'zinken'] },
  { name: 'Hornstull', latitude: 59.3159, longitude: 18.0342, aliases: ['hornstull'] },
  { name: 'Skanstull', latitude: 59.3079, longitude: 18.0762, aliases: ['skanstull'] },
  { name: 'Tekniska Högskolan', latitude: 59.3456, longitude: 18.0715, aliases: ['tekniska hogskolan', 'tekniska högskolan', 'kth'] },
  { name: 'Rådmansgatan', latitude: 59.3404, longitude: 18.0585, aliases: ['radmansgatan', 'rådmansgatan'] },
  { name: 'Stadion', latitude: 59.3428, longitude: 18.0815, aliases: ['stadion', 'stockholms stadion'] },
  { name: 'Ropsten', latitude: 59.3573, longitude: 18.1021, aliases: ['ropsten'] },
  { name: 'Liljeholmen', latitude: 59.3106, longitude: 18.0229, aliases: ['liljeholmen'] },
  { name: 'Gullmarsplan', latitude: 59.2989, longitude: 18.0810, aliases: ['gullmarsplan'] },
  { name: 'Avicii Arena / Globen', latitude: 59.2936, longitude: 18.0835, aliases: ['globen', 'avicii arena', 'tele2 arena', '3arena'] },
  { name: 'Telefonplan', latitude: 59.2984, longitude: 17.9972, aliases: ['telefonplan'] },
  { name: 'Midsommarkransen', latitude: 59.3019, longitude: 18.0120, aliases: ['midsommarkransen'] },
  { name: 'Universitetet', latitude: 59.3656, longitude: 18.0550, aliases: ['universitetet', 'stockholms universitet'] },
  { name: 'Alvik', latitude: 59.3335, longitude: 17.9800, aliases: ['alvik'] },
  { name: 'Kista', latitude: 59.4032, longitude: 17.9425, aliases: ['kista', 'kista galleria'] },
  { name: 'Farsta', latitude: 59.2435, longitude: 18.0933, aliases: ['farsta', 'farsta centrum'] },

  // Squares, landmarks, museums & cultural venues
  { name: 'Sergels Torg', latitude: 59.3326, longitude: 18.0649, aliases: ['sergels torg', 'plattan', 'kulturhuset'] },
  { name: 'Stureplan', latitude: 59.3362, longitude: 18.0731, aliases: ['stureplan'] },
  { name: 'Kungsträdgården', latitude: 59.3310, longitude: 18.0717, aliases: ['kungstradgarden', 'kungsträdgården', 'kungsan'] },
  { name: 'Nytorget', latitude: 59.3121, longitude: 18.0835, aliases: ['nytorget'] },
  { name: 'Stadshuset', latitude: 59.3275, longitude: 18.0549, aliases: ['stadshuset', 'stockholms stadshus', 'city hall', 'stockholm city hall'] },
  { name: 'Kungliga Slottet', latitude: 59.3268, longitude: 18.0717, aliases: ['kungliga slottet', 'slottet', 'royal palace', 'stockholm palace'] },
  { name: 'Stortorget', latitude: 59.3250, longitude: 18.0708, aliases: ['stortorget'] },
  { name: 'Dramaten', latitude: 59.3333, longitude: 18.0770, aliases: ['dramaten', 'nybroplan'] },
  { name: 'Nationalmuseum', latitude: 59.3285, longitude: 18.0783, aliases: ['nationalmuseum'] },
  { name: 'Moderna Museet', latitude: 59.3261, longitude: 18.0846, aliases: ['moderna museet'] },
  { name: 'Fotografiska', latitude: 59.3171, longitude: 18.0849, aliases: ['fotografiska'] },
  { name: 'Skansen', latitude: 59.3271, longitude: 18.1037, aliases: ['skansen'] },
  { name: 'Gröna Lund', latitude: 59.3234, longitude: 18.0964, aliases: ['grona lund', 'gröna lund', 'gronan'] },
  { name: 'Vasamuseet', latitude: 59.3280, longitude: 18.0914, aliases: ['vasamuseet', 'vasa museum'] },
  { name: 'ABBA The Museum', latitude: 59.3249, longitude: 18.0966, aliases: ['abba museum', 'abba the museum', 'abbamuseet'] },
  { name: 'Karolinska', latitude: 59.3489, longitude: 18.0315, aliases: ['karolinska', 'karolinska institutet', 'karolinska sjukhuset'] },
  { name: 'Strawberry Arena / Mall of Scandinavia', latitude: 59.3726, longitude: 18.0002, aliases: ['friends arena', 'strawberry arena', 'mall of scandinavia'] },
  { name: 'Sickla', latitude: 59.3065, longitude: 18.1204, aliases: ['sickla', 'sickla kopkvarter'] },
  { name: 'Hammarby Sjöstad', latitude: 59.3048, longitude: 18.1035, aliases: ['hammarby sjostad', 'hammarby sjöstad'] },

  // Parks & major streets
  { name: 'Humlegården', latitude: 59.3396, longitude: 18.0728, aliases: ['humlegarden', 'humlegården'] },
  { name: 'Vasaparken', latitude: 59.3401, longitude: 18.0434, aliases: ['vasaparken'] },
  { name: 'Tantolunden', latitude: 59.3137, longitude: 18.0419, aliases: ['tantolunden', 'tanto'] },
  { name: 'Vitabergsparken', latitude: 59.3112, longitude: 18.0894, aliases: ['vitabergsparken'] },
  { name: 'Rålambshovsparken', latitude: 59.3275, longitude: 18.0235, aliases: ['ralambshovsparken', 'rålambshovsparken', 'ralis', 'rålis'] },
  { name: 'Hagaparken', latitude: 59.3605, longitude: 18.0385, aliases: ['hagaparken'] },
  { name: 'Rörstrandsgatan', latitude: 59.3400, longitude: 18.0338, aliases: ['rorstrandsgatan', 'rörstrandsgatan'] },
  { name: 'Götgatan', latitude: 59.3148, longitude: 18.0721, aliases: ['gotgatan', 'götgatan'] },
  { name: 'Drottninggatan', latitude: 59.3351, longitude: 18.0596, aliases: ['drottninggatan'] },
  { name: 'Sveavägen', latitude: 59.3393, longitude: 18.0592, aliases: ['sveavagen', 'sveavägen'] },
  { name: 'Biblioteksgatan', latitude: 59.3347, longitude: 18.0726, aliases: ['biblioteksgatan'] },
  { name: 'Strandvägen', latitude: 59.3322, longitude: 18.0825, aliases: ['strandvagen', 'strandvägen'] },
  { name: 'Norr Mälarstrand', latitude: 59.3274, longitude: 18.0355, aliases: ['norr malarstrand', 'norr mälarstrand'] },
  { name: 'Söder Mälarstrand', latitude: 59.3212, longitude: 18.0565, aliases: ['soder malarstrand', 'söder mälarstrand'] },
  { name: 'Hornsgatan', latitude: 59.3177, longitude: 18.0561, aliases: ['hornsgatan'] },
  { name: 'Odengatan', latitude: 59.3426, longitude: 18.0558, aliases: ['odengatan'] },
];

// Key Stockholm shoreline polylines (lat, lon) for coordinate-based waterfront / sjöutsikt matching.
const STOCKHOLM_SHORELINE_SEGMENTS: ReadonlyArray<readonly [[number, number], [number, number]]> = [
  // Norr Mälarstrand & Stadshuset
  [[59.3270, 18.0210], [59.3276, 18.0345]],
  [[59.3276, 18.0345], [59.3266, 18.0465]],
  [[59.3266, 18.0465], [59.3274, 18.0560]],
  // Söder Mälarstrand & Långholmen
  [[59.3208, 18.0330], [59.3215, 18.0510]],
  [[59.3215, 18.0510], [59.3206, 18.0695]],
  // Riddarholmen & Gamla Stan / Skeppsbron
  [[59.3248, 18.0622], [59.3228, 18.0645]],
  [[59.3269, 18.0748], [59.3215, 18.0746]],
  // Blasieholmen, Nybroviken & Strandvägen
  [[59.3282, 18.0772], [59.3324, 18.0762]],
  [[59.3324, 18.0762], [59.3318, 18.0915]],
  // Skeppsholmen & Kastellholmen
  [[59.3273, 18.0815], [59.3242, 18.0890]],
  // Djurgården south & Djurgårdsbrunnskanalen
  [[59.3292, 18.0920], [59.3225, 18.0965]],
  [[59.3225, 18.0965], [59.3218, 18.1060]],
  [[59.3304, 18.1160], [59.3305, 18.1360]],
  // Stadsgårdskajen / Fotografiska & Danvikstull
  [[59.3196, 18.0745], [59.3168, 18.0885]],
  [[59.3168, 18.0885], [59.3135, 18.1045]],
  // Hammarby Sjö & Barnängen / Henriksdal
  [[59.3082, 18.0870], [59.3050, 18.1010]],
  [[59.3050, 18.1010], [59.3042, 18.1145]],
  // Årstaviken & Tantolunden / Hornstulls Strand
  [[59.3155, 18.0290], [59.3112, 18.0430]],
  [[59.3112, 18.0430], [59.3065, 18.0660]],
  // Hornsbergs Strand & Karlbergskanalen
  [[59.3422, 18.0065], [59.3378, 18.0160]],
  [[59.3378, 18.0160], [59.3396, 18.0290]],
  // Brunnsviken / Stallmästaregården / Haga
  [[59.3510, 18.0455], [59.3595, 18.0430]],
  // Fjäderholmarna & Nacka Strand
  [[59.3250, 18.1650], [59.3230, 18.1720]],
  [[59.3172, 18.1580], [59.3165, 18.1700]],
];

function pointToSegmentKm(lat: number, lon: number, a: [number, number], b: [number, number]): number {
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const px = lon * cosLat;
  const py = lat;
  const ax = a[1] * cosLat;
  const ay = a[0];
  const bx = b[1] * cosLat;
  const by = b[0];
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  const projLat = a[0] + t * (b[0] - a[0]);
  const projLon = a[1] + t * (b[1] - a[1]);
  return distanceKm({ latitude: lat, longitude: lon }, { latitude: projLat, longitude: projLon });
}

export function distanceToStockholmShorelineKm(latitude: number, longitude: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const [a, b] of STOCKHOLM_SHORELINE_SEGMENTS) {
    const d = pointToSegmentKm(latitude, longitude, a, b);
    if (d < best) best = d;
  }
  return best;
}

export function isNearStockholmShoreline(place: ConciergePlace | import('../scoring.ts').PlaceInput, maxKm = 0.16): boolean {
  if (!coordinates(place)) return false;
  return distanceToStockholmShorelineKm(place.latitude, place.longitude) <= maxKm;
}

const PROXIMITY_CUE_RE = /\b(nara|nära|vid|intill|bredvid|runt|kring|i narheten av|gangavstand|gångavstånd|promenadavstand|promenadavstånd|near|close to|next to|around|walking distance|within \d+|inom \d+)\b/i;

export function parseGeoRadiusKm(query: string): number | null {
  const lower = query.toLowerCase();
  const kmMatch = lower.match(/(?:inom|within|under|max)\s+(\d+(?:[.,]\d+)?)\s*(?:km|kilometer|kilometers)\b/);
  if (kmMatch) {
    const val = Number(kmMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0 && val <= 20) return val;
  }
  const mMatch = lower.match(/(?:inom|within|under|max)\s+(\d{2,5})\s*(?:m|meter|meters)\b/);
  if (mMatch) {
    const val = Number(mMatch[1]) / 1000;
    if (Number.isFinite(val) && val >= 0.05 && val <= 20) return val;
  }
  const norm = normalize(query);
  if (/\b(gangavstand|promenadavstand|walking distance)\b/.test(norm)) {
    return 0.8;
  }
  return null;
}

export function parseGeoExtreme(query: string): GeoExtreme | null {
  const norm = normalize(query);
  if (/\b(nordligast\w*|langst norrut|northernmost|furthest north|farthest north)\b/.test(norm)) return 'northernmost';
  if (/\b(sydligast\w*|langst soderut|southernmost|furthest south|farthest south)\b/.test(norm)) return 'southernmost';
  if (/\b(ostligast\w*|langst osterut|easternmost|furthest east|farthest east)\b/.test(norm)) return 'easternmost';
  if (/\b(vastligast\w*|langst vasterut|westernmost|furthest west|farthest west)\b/.test(norm)) return 'westernmost';
  if (/\b(mest central\w*|mitt i stan|most central|closest to (?:the )?(?:city )?center|narmast centrum)\b/.test(norm)) return 'most_central';
  return null;
}

export function parseGeoQuadrant(query: string): GeoQuadrant | null {
  const norm = normalize(query);
  if (/\b(norra stockholm|north stockholm|northern stockholm)\b/.test(norm)) return 'north';
  if (/\b(sodra stockholm|south stockholm|southern stockholm)\b/.test(norm)) return 'south';
  if (/\b(ostra stockholm|east stockholm|eastern stockholm)\b/.test(norm)) return 'east';
  if (/\b(vastra stockholm|west stockholm|western stockholm)\b/.test(norm)) return 'west';
  return null;
}

export function matchesGeoQuadrant(place: ConciergePlace, quadrant: GeoQuadrant): boolean {
  if (!coordinates(place)) return false;
  switch (quadrant) {
    case 'north': return place.latitude >= 59.340;
    case 'south': return place.latitude <= 59.320;
    case 'east': return place.longitude >= 18.075;
    case 'west': return place.longitude <= 18.040;
  }
}

export function findLandmarkAnchor(query: string): GeoAnchor | null {
  const norm = normalize(query);
  const hasCue = PROXIMITY_CUE_RE.test(norm);
  let best: { landmark: GeoLandmark; alias: string } | null = null;

  for (const landmark of STOCKHOLM_LANDMARKS) {
    for (const alias of landmark.aliases) {
      const normAlias = normalize(alias);
      if (!includesPhrase(norm, normAlias)) continue;
      // Only treat bare landmark names as geo anchors when a proximity cue is present,
      // OR when the landmark is a specific station/park/monument (not a broad district).
      const isSpecificLandmark = !['liljeholmen', 'kista', 'farsta', 'alvik', 'midsommarkransen', 'telefonplan'].includes(normAlias);
      if (!hasCue && !isSpecificLandmark) continue;
      if (!best || normAlias.length > best.alias.length) {
        best = { landmark, alias: normAlias };
      }
    }
  }

  if (!best) return null;
  return {
    name: best.landmark.name,
    latitude: best.landmark.latitude,
    longitude: best.landmark.longitude,
    source: 'landmark',
    matchedAliases: best.landmark.aliases.flatMap((a) => normalize(a).split(' ')),
  };
}

/**
 * Resolves "bar nära Drop Coffee" / "coffee near Fotografiska" against actual
 * catalog places when no static landmark matched.
 */
export function resolveCatalogPlaceAnchor(query: string, places: ConciergePlace[]): GeoAnchor | null {
  const norm = normalize(query);
  if (!PROXIMITY_CUE_RE.test(norm)) return null;

  const afterCue = norm.match(/\b(?:nara|vid|intill|bredvid|runt|kring|fran|near|close to|next to|around|by|from|of)\s+([a-z0-9 ]{3,40})$/);
  if (!afterCue) return null;
  const target = afterCue[1].trim();
  if (!target || target === 'mig' || target === 'me' || target === 'stockholm') return null;

  let best: ConciergePlace | null = null;
  for (const place of places) {
    if (!coordinates(place) || !place.name) continue;
    const pNorm = normalize(place.name);
    if (pNorm === target || (target.length >= 5 && (pNorm.includes(target) || target.includes(pNorm)))) {
      if (!best || pNorm.length < normalize(best.name).length) {
        best = place;
      }
    }
  }

  if (!best || !coordinates(best)) return null;
  return {
    name: best.name,
    latitude: best.latitude,
    longitude: best.longitude,
    source: 'place',
    excludePlaceId: best.id,
    matchedAliases: normalize(best.name).split(' '),
  };
}

export function hasProximityCue(query: string): boolean {
  return PROXIMITY_CUE_RE.test(normalize(query));
}
