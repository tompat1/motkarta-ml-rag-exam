from __future__ import annotations

import math
import re
import unicodedata
from typing import Any


STOCKHOLM_CENTER = (59.3326, 18.0649)
STOCKHOLM_MUNICIPALITY_BBOX = (59.20, 17.75, 59.47, 18.25)
MAX_METRO_CURATED_KM = 17.5
OUTER_SUBURB_CORROBORATION_KM = 9.0

# Polygon approximating Stockholms stad municipality boundaries (lat, lon).
# Covers Innerstan, Bromma, Hässelby-Vällingby, Spånga-Tensta, Rinkeby-Kista,
# Hägersten-Älvsjö, Skärholmen, Farsta, Enskede-Årsta-Vantör, Skarpnäck, Djurgården & Fjäderholmarna.
# Excludes Älta/Tyresö, Nacka, Åkersberga/Österåker, Danderyd, Täby, Sollentuna, Järfälla, Ekerö, Huddinge.
STOCKHOLM_MUNICIPALITY_POLYGON: tuple[tuple[float, float], ...] = (
    (59.4260, 17.8850),  # Akalla / Kista NW
    (59.4240, 17.9580),  # Kista / Husby NE
    (59.3920, 17.9620),  # Rinkeby / Tensta E
    (59.3760, 18.0150),  # Norra Djurgården / Bergianska NW
    (59.3730, 18.0950),  # Norra Djurgården NE
    (59.3540, 18.1400),  # Frihamnen / Hjorthagen E
    (59.3310, 18.1800),  # Djurgården / Fjäderholmarna NE
    (59.3210, 18.1850),  # Fjäderholmarna SE
    (59.3190, 18.1400),  # Saltsjön / Danvikstull E
    (59.3090, 18.1280),  # Hammarby Sjöstad / Sickla canal
    (59.2860, 18.1520),  # Bagarmossen / Skarpnäck NE
    (59.2600, 18.1550),  # Skarpnäck / Flaten E (west of Älta 18.192)
    (59.2330, 18.1250),  # Farsta Strand SE
    (59.2250, 18.0750),  # Farsta / Larsboda S
    (59.2450, 18.0200),  # Rågsved / Hagsätra S
    (59.2580, 17.9600),  # Älvsjö / Herrängen S
    (59.2620, 17.8780),  # Skärholmen / Vårberg SW
    (59.2880, 17.8700),  # Bredäng / Mälarhöjden W
    (59.3180, 17.9050),  # Nockeby / Bromma SW
    (59.3580, 17.8250),  # Hässelby Strand W
    (59.3930, 17.7680),  # Lövsta / Hässelby Villastad NW
    (59.4100, 17.8250),  # Vinsta / Spånga NW
)

CURATED_SOURCE_TAGS = {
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
}

STOCKHOLM_LOCALITIES = {
    "akalla",
    "alvik",
    "aspudden",
    "bagarmossen",
    "bandhagen",
    "birkastan",
    "blackeberg",
    "bredang",
    "bromma",
    "bromsten",
    "djurgarden",
    "enskede",
    "enskedefaltet",
    "farsta",
    "fjaderholmarna",
    "fredhall",
    "gamla stan",
    "gardet",
    "gubbangen",
    "gullmarsplan",
    "grimsta",
    "hagersten",
    "hagersten alvsjo",
    "hagsatra",
    "hammarby sjostad",
    "hasselby",
    "hasselby strand",
    "hjorthagen",
    "hokerangen",
    "hornstull",
    "husby",
    "johanneshov",
    "jarva",
    "kista",
    "kransen",
    "kristineberg",
    "kungsholmen",
    "ladugardsgardet",
    "liljeholmen",
    "lilla essingen",
    "mariehäll",
    "mariehall",
    "marieberg",
    "midsommarkransen",
    "norrmalm",
    "norra djurgarden",
    "ragsved",
    "riddarholmen",
    "rinkeby",
    "skarpnack",
    "skarholmen",
    "skeppsholmen",
    "skondal",
    "slussen",
    "sodermalm",
    "sodra hammarbyhamnen",
    "spanga",
    "stadshagen",
    "stockholm",
    "stora essingen",
    "svedmyra",
    "tensta",
    "vasastan",
    "vallingby",
    "vastberga",
    "vinsta",
    "arsta",
    "alvsjo",
    "ostermalm",
}

NON_STOCKHOLM_LOCALITIES = {
    "borgholm",
    "botkyrka",
    "barkarby",
    "danderyd",
    "ekero",
    "goteborg",
    "gothenburg",
    "haninge",
    "helenelund",
    "huddinge",
    "jarfalla",
    "jakobsberg",
    "kungens kurva",
    "lidingo",
    "lilla alby",
    "linkoping",
    "loviseberg",
    "malmo",
    "nacka",
    "nykvarn",
    "nynashamn",
    "salem",
    "sigtuna",
    "skytteholm",
    "skarsatra",
    "sollentuna",
    "solna",
    "sodertalje",
    "soderhojden",
    "sundbyberg",
    "taby",
    "tureberg",
    "tyreso",
    "umea",
    "upplands bro",
    "upplands vasby",
    "vallentuna",
    "varmdo",
    "vaxholm",
    "viksjo",
    "visinge",
    "vastra skogen",
    "osteraker",
    "akersberga",
    "osterskar",
    "alta",
    "saltsjobaden",
    "gustavsberg",
    "boo",
    "orminge",
    "handen",
    "jordbro",
    "tumba",
    "vasterhaninge",
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2.0 * r * math.asin(math.sqrt(a))


def point_in_stockholm_polygon(latitude: Any, longitude: Any) -> bool:
    try:
        lat = float(latitude)
        lon = float(longitude)
    except (TypeError, ValueError):
        return False
    if lat != lat or lon != lon:
        return False
    inside = False
    poly = STOCKHOLM_MUNICIPALITY_POLYGON
    j = len(poly) - 1
    for i in range(len(poly)):
        yi, xi = poly[i]
        yj, xj = poly[j]
        if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def is_stockholm_municipality_place(
    latitude: Any = None,
    longitude: Any = None,
    *,
    area: Any = "",
    address: Any = "",
    source_url: Any = "",
    name: Any = "",
) -> bool:
    """Return true when place signals fit Stockholm municipality scope."""
    location_text = normalized_boundary_text(" ".join(str(part or "") for part in [area, address, source_url]))
    all_text = normalized_boundary_text(" ".join(str(part or "") for part in [area, address, source_url, name]))
    if any(contains_boundary_token(location_text, token) for token in NON_STOCKHOLM_LOCALITIES):
        return False
    # When coordinates are present, validate strictly against the Stockholms stad polygon
    # rather than short-circuiting on generic "Stockholm" text.
    if latitude is not None and longitude is not None:
        return point_in_stockholm_polygon(latitude, longitude)
    if any(contains_boundary_token(all_text, token) for token in STOCKHOLM_LOCALITIES):
        return True
    return False


def has_curated_corroboration(place: dict[str, Any]) -> bool:
    ev = place.get("evidence") if isinstance(place.get("evidence"), dict) else {}
    if float(ev.get("specialistGuide") or 0) > 0 or float(ev.get("independentEditorial") or 0) > 0:
        return True
    tags_lower = {str(t).strip().lower() for t in (place.get("tags") or [])}
    if tags_lower & CURATED_SOURCE_TAGS:
        return True
    for fact in place.get("sourceFacts") or []:
        src = str((fact or {}).get("source") or "").strip().lower()
        if src and "openstreetmap" not in src:
            return True
    return False


def passes_map_publication_gate(place: dict[str, Any]) -> bool:
    """Gatekeep live map publication using Stockholms stad polygon + outer-ring corroboration."""
    lat = place.get("latitude")
    lon = place.get("longitude")
    if lat is None or lon is None:
        return True
    try:
        lat_f, lon_f = float(lat), float(lon)
    except (TypeError, ValueError):
        return False

    dist_km = haversine_km(STOCKHOLM_CENTER[0], STOCKHOLM_CENTER[1], lat_f, lon_f)
    # Hard cap: never publish exurban venues > 17.5 km from central Stockholm (e.g. Åkersberga, Österskär)
    if dist_km > MAX_METRO_CURATED_KM:
        return False

    location_text = normalized_boundary_text(
        " ".join(str(place.get(k) or "") for k in ("area", "address"))
    )
    if any(contains_boundary_token(location_text, token) for token in ("akersberga", "osterskar", "alta")):
        return False

    curated = has_curated_corroboration(place)
    in_polygon = point_in_stockholm_polygon(lat_f, lon_f)

    # Layer 1: Outside Stockholms stad polygon requires explicit curated corroboration
    if not in_polygon:
        return curated

    # Layer 2: Outer suburbs (> 9 km from central Stockholm) require curated source OR verified profile facts
    if dist_km > OUTER_SUBURB_CORROBORATION_KM and not curated:
        has_facts = bool(place.get("sourceFacts"))
        has_cuisine = bool(str(place.get("cuisine") or "").strip())
        return has_facts and has_cuisine

    return True


def coordinates_in_stockholm_municipality_bbox(latitude: Any, longitude: Any) -> bool:
    try:
        lat = float(latitude)
        lon = float(longitude)
    except (TypeError, ValueError):
        return False
    if lat != lat or lon != lon:
        return False
    min_lat, min_lon, max_lat, max_lon = STOCKHOLM_MUNICIPALITY_BBOX
    return min_lat <= lat <= max_lat and min_lon <= lon <= max_lon


def normalized_boundary_text(value: Any) -> str:
    text = unicodedata.normalize("NFKD", str(value or "").lower())
    text = "".join(char for char in text if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def contains_boundary_token(text: str, token: str) -> bool:
    normalized_token = normalized_boundary_text(token)
    if not normalized_token:
        return False
    pattern = rf"(?<![a-z0-9]){re.escape(normalized_token)}(?![a-z0-9])"
    return re.search(pattern, text) is not None
