export type PlaceResult = {
  id: string;
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  kind: string;
  region: string;
};

export type PublicCatalog = {
  chain: "pyaterochka" | "magnit";
  label: string;
  url: string;
  note: string;
};

export const PUBLIC_CATALOGS: PublicCatalog[] = [
  {
    chain: "pyaterochka",
    label: "Пятёрочка",
    url: "https://5ka.ru/catalog",
    note: "Официальный каталог / доставка; ассортимент и цены проверяются после ввода адреса.",
  },
  {
    chain: "magnit",
    label: "Магнит",
    url: "https://magnit.ru/catalog",
    note: "Официальный каталог; ассортимент и цены зависят от выбранного адреса.",
  },
];

export type NearbyOnlineStore = {
  id: string;
  osmType: string;
  osmId: number | string;
  chain: "pyaterochka" | "magnit";
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  distanceKm: number;
  openingHours: string | null;
  onlineCatalog: true;
  catalogUrl: string;
  mapUrl: string;
  osmUpdated: string | null;
};

type NominatimResult = {
  place_id: number;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  class: string;
  type: string;
  addresstype?: string;
  address?: Record<string, string>;
};

const ACCEPTED_PLACE_TYPES = new Set([
  "city",
  "town",
  "village",
  "hamlet",
  "isolated_dwelling",
  "locality",
  "suburb",
  "municipality",
  "quarter",
  "neighbourhood",
]);

function localityName(address: Record<string, string> = {}, fallback = "") {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.hamlet ||
    address.municipality ||
    address.locality ||
    address.isolated_dwelling ||
    address.suburb ||
    fallback
  );
}

function mapPlace(row: NominatimResult): PlaceResult | null {
  const lat = Number(row.lat);
  const lng = Number(row.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const address = row.address ?? {};
  const name = localityName(address, row.name ?? row.display_name.split(",")[0] ?? "").trim();
  if (!name) return null;
  const region = address.state || address.region || address.county || address.state_district || "";
  const displayName = [name, region, address.country].filter(Boolean).join(", ");
  const kind = row.addresstype || row.type || "населённый пункт";
  return {
    id: `${row.osm_type}${row.osm_id || row.place_id}`,
    name,
    displayName,
    lat,
    lng,
    kind,
    region,
  };
}

const GOOGLE_MAPS_API_KEY = (process.env.GOOGLE_MAPS_API_KEY || "").trim();

type GooglePlace = {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  types?: string[];
};

async function fetchGooglePlaces(textQuery: string, location: { lat: number; lng: number } | null, radiusMeters: number, maxResults: number): Promise<GooglePlace[] | null> {
  if (!GOOGLE_MAPS_API_KEY) return null;
  try {
    const body: Record<string, unknown> = {
      textQuery,
      languageCode: "ru",
      maxResultCount: maxResults,
    };
    if (location) {
      body.locationBias = {
        circle: {
          center: { latitude: location.lat, longitude: location.lng },
          radius: radiusMeters,
        },
      };
    }
    const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.types",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { places?: GooglePlace[] };
    return Array.isArray(data.places) ? data.places : [];
  } catch {
    return null;
  }
}

const russianChainOf = (name: string): "pyaterochka" | "magnit" | null => {
  if (/пят[её]рочка|пятерочка/i.test(name)) return "pyaterochka";
  if (/магнит/i.test(name) && !/косметик|аптек|маркет|семейный/i.test(name)) return "magnit";
  return null;
};

async function findStoresViaGoogle(lat: number, lng: number, radiusMeters: number, cityHint?: string): Promise<NearbyOnlineStore[] | null> {
  const chains: Array<{ key: "pyaterochka" | "magnit"; name: string }> = [
    { key: "pyaterochka", name: "Пятёрочка" },
    { key: "magnit", name: "Магнит" },
  ];
  const stores: NearbyOnlineStore[] = [];
  const seen = new Set<string>();
  const hint = (cityHint ?? "").trim();
  for (const chain of chains) {
    const queries = hint ? [`${chain.name}, ${hint}`, chain.name] : [chain.name];
    for (const query of queries) {
      const hits = await fetchGooglePlaces(query, { lat, lng }, radiusMeters, 10);
      if (!hits) continue;
      for (const place of hits) {
        const pLat = Number(place.location?.latitude);
        const pLng = Number(place.location?.longitude);
        if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;
        const distance = distanceBetween(lat, lng, pLat, pLng);
        if (distance > radiusMeters / 1000 + 0.5) continue;
        const name = place.displayName?.text || chain.name;
        if (!russianChainOf(name)) continue;
        const id = `google-${place.id ?? name}-${pLat.toFixed(5)}-${pLng.toFixed(5)}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const address = place.formattedAddress || "Адрес не указан";
        const catalog = PUBLIC_CATALOGS.find((item) => item.chain === russianChainOf(name));
        stores.push({
          id,
          osmType: "google",
          osmId: place.id ?? id,
          chain: russianChainOf(name) ?? chain.key,
          name,
          address,
          city: hint,
          lat: pLat,
          lng: pLng,
          distanceKm: Math.round(distance * 10) / 10,
          openingHours: null,
          onlineCatalog: true,
          catalogUrl: catalog?.url ?? catalog?.url ?? "",
          mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ", " + address)}`,
          osmUpdated: null,
        });
      }
      if (stores.length >= 10) break;
    }
  }
  stores.sort((a, b) => a.distanceKm - b.distanceKm);
  return stores.length > 0 ? stores.slice(0, 60) : null;
}

async function searchStoresViaGoogle(query: string): Promise<PlaceResult[] | null> {
  const hits = await fetchGooglePlaces(query, null, 0, 6);
  if (!hits) return null;
  const mapped: PlaceResult[] = [];
  for (const place of hits) {
    const lat = Number(place.location?.latitude);
    const lng = Number(place.location?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const name = place.displayName?.text || "";
    if (!name) continue;
    const displayAddress = place.formattedAddress || "";
    mapped.push({
      id: `google-${place.id ?? name}`,
      name,
      displayName: displayAddress,
      lat,
      lng,
      kind: "shop",
      region: "",
    });
  }
  return mapped.length > 0 ? mapped : null;
}

function mapLoosePlace(row: NominatimResult): PlaceResult | null {
  const lat = Number(row.lat);
  const lng = Number(row.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const address = row.address ?? {};
  const name = (row.name || row.display_name.split(",")[0] || "").trim();
  if (!name) return null;
  const road = address.road || address.pedestrian || address.footway || "";
  const housenumber = address.house_number || "";
  const locality =
    address.city ||
    address.town ||
    address.village ||
    address.hamlet ||
    address.municipality ||
    address.locality ||
    address.suburb ||
    "";
  const region = address.state || address.region || address.county || "";
  const parts = [name, road, housenumber, locality, region, address.country].filter(Boolean);
  const displayName = parts.join(", ");
  const kind = row.addresstype || row.type || row.class || "место";
  return {
    id: `${row.osm_type}${row.osm_id || row.place_id}`,
    name,
    displayName,
    lat,
    lng,
    kind,
    region,
  };
}

const storeSearchCache = new Map<string, { expires: number; result: PlaceResult[] }>();

export async function searchStorePlaces(query: string): Promise<PlaceResult[]> {
  const normalized = query.trim().replace(/\s+/g, " ").toLowerCase();
  if (normalized.length < 3 || normalized.length > 160) return [];
  const cached = storeSearchCache.get(normalized);
  if (cached && cached.expires > Date.now()) return cached.result;

  // Prefer Google Maps when an API key is configured.
  const googleHits = await searchStoresViaGoogle(query);
  if (googleHits && googleHits.length > 0) {
    storeSearchCache.set(normalized, { expires: Date.now() + 86400000, result: googleHits });
    return googleHits;
  }

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "ru");
  url.searchParams.set("accept-language", "ru");
  url.searchParams.set("limit", "6");
  url.searchParams.set("q", query.trim());

  const response = await nominatimFetch(url);
  const data = (await response.json()) as NominatimResult[];
  const mapped = data
    .map(mapLoosePlace)
    .filter((item): item is PlaceResult => item !== null)
    .filter((item, index, all) => all.findIndex((other) => other.displayName === item.displayName) === index)
    .slice(0, 6);
  storeSearchCache.set(normalized, { expires: Date.now() + 86400000, result: mapped });
  return mapped;
}

const placeSearchCache = new Map<string, { expires: number; result: PlaceResult[] }>();
const reverseCache = new Map<string, { expires: number; result: PlaceResult | null }>();
let lastNominatimRequest = 0;

async function respectNominatimRate() {
  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimRequest));
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastNominatimRequest = Date.now();
}

const nominatimFetch = async (url: URL) => {
  await respectNominatimRate();
  const response = await fetch(url, {
    headers: {
      "User-Agent": "TrapezaHealthyKitchen/1.0 (user initiated settlement lookup; https://www.openstreetmap.org/copyright)",
      "Accept-Language": "ru-RU,ru;q=0.9",
    },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error("Сервис геопоиска просит подождать. Попробуйте через несколько секунд.");
    throw new Error("Не удалось получить данные населённого пункта.");
  }
  return response;
};

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const normalized = query.trim().replace(/\s+/g, " ").toLowerCase();
  if (normalized.length < 3 || normalized.length > 120) return [];
  const cached = placeSearchCache.get(normalized);
  if (cached && cached.expires > Date.now()) return cached.result;

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "ru");
  url.searchParams.set("accept-language", "ru");
  url.searchParams.set("limit", "12");
  url.searchParams.set("q", query.trim());

  const response = await nominatimFetch(url);
  const data = (await response.json()) as NominatimResult[];
  const mapped = data
    .filter((item) => item.class === "place" || ACCEPTED_PLACE_TYPES.has(item.addresstype ?? item.type))
    .map(mapPlace)
    .filter((item): item is PlaceResult => item !== null)
    .filter((item, index, all) => all.findIndex((other) => other.name === item.name && other.region === item.region) === index)
    .slice(0, 8);
  placeSearchCache.set(normalized, { expires: Date.now() + 86400000, result: mapped });
  return mapped;
}

export async function reversePlace(lat: number, lng: number): Promise<PlaceResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Некорректные координаты.");
  }
  const cacheKey = `${lat.toFixed(3)}:${lng.toFixed(3)}`;
  const cached = reverseCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.result;
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "10");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  const response = await nominatimFetch(url);
  const data = (await response.json()) as NominatimResult;
  const result = mapPlace(data);
  reverseCache.set(cacheKey, { expires: Date.now() + 86400000, result });
  return result;
}

const radians = (value: number) => (value * Math.PI) / 180;

const distanceBetween = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

type OverpassElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  timestamp?: string;
  tags?: Record<string, string>;
};

const storeCache = new Map<string, { expires: number; stores: NearbyOnlineStore[] }>();
let lastOverpassRequest = 0;

export async function findNearbyOnlineStores(
  lat: number,
  lng: number,
  requestedRadius = 6000,
  cityHint?: string,
): Promise<NearbyOnlineStore[]> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Некорректные координаты.");
  }
  const radius = Math.max(1000, Math.min(12000, Math.round(requestedRadius)));
  const cacheKey = `${lat.toFixed(3)}:${lng.toFixed(3)}:${radius}:${(cityHint ?? "").toLowerCase().slice(0, 30)}`;
  const cached = storeCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.stores;

  // Primary path: Google Maps (only when an API key is configured).
  const googleStores = await findStoresViaGoogle(lat, lng, radius, cityHint);
  if (googleStores && googleStores.length > 0) {
    storeCache.set(cacheKey, { expires: Date.now() + 21600000, stores: googleStores });
    return googleStores;
  }

  const wait = Math.max(0, 1200 - (Date.now() - lastOverpassRequest));
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastOverpassRequest = Date.now();

  const regex = "Пят[её]рочка|Пятерочка|Магнит";
  const query = `[out:json][timeout:15];(nwr["shop"~"supermarket|convenience|grocery",i]["brand"~"${regex}",i](around:${radius},${lat},${lng});nwr["shop"~"supermarket|convenience|grocery",i]["name"~"${regex}",i](around:${radius},${lat},${lng}););out center tags;`;
  const endpoints = [
    (process.env.OSM_OVERPASS_URL || "").trim(),
    "https://overpass-api.de/api/interpreter",
  ].filter(Boolean);

  let payload: { elements?: OverpassElement[] } | null = null;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "User-Agent": "TrapezaHealthyKitchen/1.0 (+https://www.openstreetmap.org/copyright)",
          Accept: "application/json",
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { elements?: OverpassElement[] };
      if (data && Array.isArray(data.elements)) {
        payload = data;
        break;
      }
    } catch {
      // try the next public endpoint
    }
  }

  if (payload) {
    const stores = (payload.elements ?? [])
      .map((element): NearbyOnlineStore | null => {
        const tags = element.tags ?? {};
        const brandName = `${tags.brand ?? ""} ${tags.name ?? ""}`;
        const chain = /пят[её]рочка|пятерочка/i.test(brandName)
          ? "pyaterochka"
          : /магнит/i.test(brandName) && !/косметик|аптек|маркет|семейный/i.test(brandName)
            ? "magnit"
            : null;
        if (!chain) return null;
        const point = element.center ?? (element.lat !== undefined && element.lon !== undefined ? { lat: element.lat, lon: element.lon } : null);
        if (!point) return null;
        const name = tags.name || tags.brand || (chain === "pyaterochka" ? "Пятёрочка" : "Магнит");
        const street = tags["addr:street"] || tags["addr:place"];
        const house = tags["addr:housenumber"];
        const address = [street, house].filter(Boolean).join(", ") || tags["addr:full"] || "Адрес не указан в OpenStreetMap";
        const city = tags["addr:city"] || tags["addr:town"] || tags["addr:village"] || tags["addr:hamlet"] || "";
        const mapType = element.type === "relation" ? "relation" : element.type;
        return {
          id: `${element.type}-${element.id}`,
          osmType: mapType,
          osmId: element.id,
          chain,
          name,
          address,
          city,
          lat: point.lat,
          lng: point.lon,
          distanceKm: Math.round(distanceBetween(lat, lng, point.lat, point.lon) * 10) / 10,
          openingHours: tags.opening_hours || null,
          onlineCatalog: true as const,
          catalogUrl: PUBLIC_CATALOGS.find((catalog) => catalog.chain === chain)?.url ?? "https://5ka.ru/catalog",
          mapUrl: `https://www.openstreetmap.org/${mapType}/${element.id}`,
          osmUpdated: element.timestamp ?? null,
        } satisfies NearbyOnlineStore;
      })
      .filter((store): store is NearbyOnlineStore => store !== null)
      .filter((store, index, all) => all.findIndex((other) => other.id === store.id) === index)
      .filter((store) => distanceBetween(lat, lng, store.lat, store.lng) <= radius / 1000 + 0.5)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 60);
    if (stores.length > 0) {
      storeCache.set(cacheKey, { expires: Date.now() + 21600000, stores });
      return stores;
    }
    // empty payload from overpass: try the Nominatim fallback below
  }

  // Fallback: search each supported chain via Nominatim (reliable), bounded to the search radius.
  // viewbox is the bounding box in the order: minLon,maxLat,maxLon,minLat; bounded=1 restricts
  // results to the box so distant stores are excluded.
  const latDelta = radius / 111320;
  const lngDelta = radius / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const viewbox = `${(lng - lngDelta).toFixed(5)},${(lat + latDelta).toFixed(5)},${(lng + lngDelta).toFixed(5)},${(lat - latDelta).toFixed(5)}`;
  const chainQueries: Array<{ key: "pyaterochka" | "magnit"; name: string }> = [
    { key: "pyaterochka", name: "Пятёрочка" },
    { key: "magnit", name: "Магнит" },
  ];
  const fallbackStores: NearbyOnlineStore[] = [];
  const seen = new Set<string>();
  for (const chain of chainQueries) {
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("countrycodes", "ru");
      url.searchParams.set("accept-language", "ru");
      url.searchParams.set("limit", "15");
      url.searchParams.set("q", chain.name);
      url.searchParams.set("viewbox", viewbox);
      url.searchParams.set("bounded", "1");
      const storeQueryResponse = await nominatimFetch(url);
        const rows = (await storeQueryResponse.json()) as NominatimResult[];
        const inRadius = rows
          .map((row): NearbyOnlineStore | null => {
            const pointLat = Number(row.lat);
            const pointLng = Number(row.lon);
            if (!Number.isFinite(pointLat) || !Number.isFinite(pointLng)) return null;
            const distance = distanceBetween(lat, lng, pointLat, pointLng);
            if (distance > radius / 1000 + 0.5) return null;
            const address = row.address ?? {};
            const road = address.road || address.pedestrian || "";
            const house = address.house_number || "";
            const addressText = [road, house].filter(Boolean).join(", ") || (row.display_name || "").split(",").slice(0, 2).join(",").trim();
            const locality = address.city || address.town || address.village || address.hamlet || address.locality || address.suburb || "";
            const displayCity = address.city || address.town || address.village || address.hamlet || locality || "";
            const osmType = row.osm_type || "way";
            const osmId = row.osm_id || row.place_id;
            const name = row.name || (chain.key === "pyaterochka" ? "Пятёрочка" : "Магнит");
            const storeId = `nominatim-${osmType}-${osmId}`;
            if (seen.has(storeId)) return null;
            seen.add(storeId);
            const chainLocal = /пят[её]рочка|пятерочка/i.test(name) || chain.key === "pyaterochka" ? "pyaterochka" : "magnit";
            return {
              id: storeId,
              osmType: osmType,
              osmId: osmId,
              chain: chainLocal as "pyaterochka" | "magnit",
              name,
              address: addressText || "Адрес не указан в OpenStreetMap",
              city: displayCity,
              lat: pointLat,
              lng: pointLng,
              distanceKm: Math.round(distance * 10) / 10,
              openingHours: null,
              onlineCatalog: true as const,
              catalogUrl: PUBLIC_CATALOGS.find((catalog) => catalog.chain === chainLocal)?.url ?? "https://5ka.ru/catalog",
              mapUrl: `https://www.openstreetmap.org/${osmType}/${osmId}`,
              osmUpdated: null,
            } satisfies NearbyOnlineStore;
          })
          .filter((store): store is NearbyOnlineStore => store !== null);
        if (inRadius.length > 0) {
          fallbackStores.push(...inRadius);
        }
      } catch {
        // continue with the next chain
      }
  }

  fallbackStores.sort((a, b) => a.distanceKm - b.distanceKm);
  if (fallbackStores.length > 0) {
    storeCache.set(cacheKey, { expires: Date.now() + 21600000, stores: fallbackStores });
    return fallbackStores;
  }

  throw new Error("Открытая карта временно недоступна. Попробуйте позже.");
}
