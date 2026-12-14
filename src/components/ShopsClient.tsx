"use client";

import { useEffect, useRef, useState } from "react";
import PlacePicker from "@/components/PlacePicker";
import type { SelectedPlace } from "@/components/PlacePicker";
import type { NearbyOnlineStore } from "@/lib/places";
import { PUBLIC_CATALOGS } from "@/lib/places";
import { FOOD_PHOTOS } from "@/lib/photos";

const CHAIN_COLOR: Record<string, string> = { pyaterochka: "#d82027", magnit: "#b51e2b" };

type SelectedStore =
  | { kind: "nearby"; id: string; name: string; address: string; chain: string | null; lat: number; lng: number; distanceKm: number | null; displayLabel: string; catalogUrl: string | null }
  | { kind: "found"; id: string; name: string; address: string; chain: null; lat: number; lng: number; distanceKm: null; displayLabel: string; catalogUrl: null };

export default function ShopsClient({
  initialPlace,
}: {
  initialPlace: SelectedPlace;
}) {
  const [place, setPlace] = useState<SelectedPlace>(initialPlace);
  const [stores, setStores] = useState<NearbyOnlineStore[]>([]);
  const [radiusKm, setRadiusKm] = useState("6");
  const [loadingStores, setLoadingStores] = useState(false);
  const [storesLoaded, setStoresLoaded] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<SelectedStore | null>(null);
  const [storeQuery, setStoreQuery] = useState("");
  const [storeSuggestions, setStoreSuggestions] = useState<Array<{ id: string; name: string; displayName: string; lat: number; lng: number; kind: string }>>([]);
  const [storeSearchState, setStoreSearchState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [storeSearchError, setStoreSearchError] = useState<string | null>(null);
  const storeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nearbySelected = stores.find((store) => store.id === selectedId) ?? null;

  const searchStores = async () => {
    if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) {
      setStoreError("Сначала выберите населённый пункт.");
      return;
    }
    setLoadingStores(true);
    setStoresLoaded(false);
    setStoreError(null);
    setStores([]);
    setSelectedId(null);
    setSelectedStore(null);
    try {
      const response = await fetch("/api/places/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: place.lat, lng: place.lng, radiusKm: Number(radiusKm), city: place.name }),
      });
      const data = (await response.json()) as { stores?: NearbyOnlineStore[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось найти магазины.");
      setStores(data.stores ?? []);
      setStoresLoaded(true);
      if ((data.stores ?? []).length === 0) {
        setStoreError("В этом радиусе на открытой карте нет отмеченных Пятёрочек или Магнитов. Увеличьте радиус или проверьте каталог сети вручную.");
      }
    } catch (error) {
      setStoreError(error instanceof Error ? error.message : "Сервис карт временно недоступен.");
    } finally {
      setLoadingStores(false);
    }
  };

  const selectNearby = (store: NearbyOnlineStore) => {
    setSelectedId(store.id);
    setSelectedStore({
      kind: "nearby",
      id: store.id,
      name: store.name,
      address: store.address,
      chain: store.chain,
      lat: store.lat,
      lng: store.lng,
      distanceKm: store.distanceKm,
      displayLabel: store.city ? `${store.address} · ${store.city}` : store.address,
      catalogUrl: store.catalogUrl,
    });
  };

  const pickSuggestion = (item: { id: string; name: string; displayName: string; lat: number; lng: number; kind: string }) => {
    setStoreSuggestions([]);
    setStoreSearchState("idle");
    setStoreQuery(item.name);
    setSelectedStore({
      kind: "found",
      id: item.id,
      name: item.name,
      address: item.displayName,
      chain: null,
      lat: item.lat,
      lng: item.lng,
      distanceKm: null,
      displayLabel: item.displayName,
      catalogUrl: null,
    });
  };

  useEffect(() => {
    if (storeTimer.current) clearTimeout(storeTimer.current);
    const trimmed = storeQuery.trim();
    if (trimmed.length < 3) {
      setStoreSuggestions([]);
      setStoreSearchState("idle");
      setStoreSearchError(null);
      return;
    }
    setStoreSearchState("loading");
    storeTimer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/places/store-search?q=${encodeURIComponent(trimmed)}`);
        const data = (await response.json()) as { stores?: Array<{ id: string; name: string; displayName: string; lat: number; lng: number; kind: string }>; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Не удалось найти магазин.");
        setStoreSuggestions((data.stores ?? []).slice(0, 6));
        setStoreSearchState("done");
        setStoreSearchError(null);
      } catch (error) {
        setStoreSuggestions([]);
        setStoreSearchState("error");
        setStoreSearchError(error instanceof Error ? error.message : "Геопоиск временно недоступен.");
      }
    }, 450);
    return () => {
      if (storeTimer.current) clearTimeout(storeTimer.current);
    };
  }, [storeQuery]);

  const googleMapsEmbedSrc = (lat: number, lng: number) =>
    `https://www.google.com/maps?q=${lat},${lng}&output=embed`;
  const googleMapsLink = (name: string, lat: number, lng: number) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + " " + lat + "," + lng)}`;

  const selectedCatalog = selectedStore?.kind === "nearby" && selectedStore.chain
    ? PUBLIC_CATALOGS.find((item) => item.chain === selectedStore.chain) ?? null
    : null;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[26px] border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <div className="relative h-[44px] w-[44px] shrink-0 overflow-hidden rounded-[14px]">
            <img src={FOOD_PHOTOS.plant} alt="Продукты и магазины рядом" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[19px] leading-tight text-ink">Магазины рядом</h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              Населённый пункт — вверху; магазин можно найти по названию или адресу.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-[22px] bg-[#f7f6ee] p-3.5">
          <PlacePicker value={place} onChange={(next) => {
            setPlace(next);
            setStores([]);
            setStoresLoaded(false);
            setStoreError(null);
            setSelectedId(null);
            setSelectedStore(null);
          }} label="Населённый пункт" />
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <label className="min-w-0">
              <span className="mb-1 block text-[10.5px] font-semibold text-muted">Радиус поиска</span>
              <select value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)} className="field py-2.5 text-[12px]">
                <option value="3">3 км</option>
                <option value="6">6 км</option>
                <option value="10">10 км</option>
                <option value="12">12 км</option>
              </select>
            </label>
            <button type="button" onClick={() => void searchStores()} disabled={loadingStores} className="btn-primary self-end px-4 py-2.5 text-[12px]">
              {loadingStores ? "Ищем…" : "Найти магазины"}
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-[22px] border border-line bg-surface p-3.5">
          <p className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-muted">
            <span>Или найдите конкретный магазин</span>
            {storeSearchState === "loading" ? <span className="text-[10px] font-normal text-muted">ищем…</span> : null}
          </p>
          <div className="relative mt-1.5">
            <input
              value={storeQuery}
              onChange={(event) => setStoreQuery(event.target.value)}
              placeholder="Например: Пятёрочка, Магнит, ул. Тестовая 5"
              className="field"
              aria-label="Поиск магазина по названию или адресу"
            />
            {storeSuggestions.length > 0 ? (
              <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-2xl border border-line bg-surface shadow-lg">
                {storeSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pickSuggestion(item)}
                    className="flex w-full items-center gap-2 border-b border-line px-3 py-2.5 text-left last:border-0 hover:bg-moss-soft/40"
                  >
                    <span aria-hidden className="text-[14px]">🏬</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold text-ink">{item.name}</span>
                      <span className="block truncate text-[10px] text-muted">{item.displayName}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {storeSearchState === "done" && storeSuggestions.length === 0 ? (
              <p className="mt-1.5 rounded-xl bg-gold-soft/70 px-2.5 py-2 text-[10.5px] text-[#6f5a25]">
                Ничего не нашлось — проверьте написание или попробуйте адрес целиком.
              </p>
            ) : null}
            {storeSearchState === "error" ? (
              <p className="mt-1.5 rounded-xl bg-gold-soft/70 px-2.5 py-2 text-[10.5px] text-[#6f5a25]">
                {storeSearchError}
              </p>
            ) : null}
          </div>
        </div>

        {selectedStore ? (
          <div className="mt-3 rounded-[22px] border border-moss/40 bg-[#fdfcf8] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {selectedStore.kind === "nearby" ? "Выбранный ближайший" : "Найденный магазин"}
                </p>
                <h3 className="mt-0.5 truncate font-display text-[18px] text-ink">{selectedStore.name}</h3>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">{selectedStore.displayLabel}</p>
                {selectedStore.distanceKm !== null ? (
                  <p className="mt-1 text-[11px] font-semibold text-moss">{selectedStore.distanceKm} км от центра</p>
                ) : null}
              </div>
              {selectedStore.kind === "nearby" && selectedStore.chain ? (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[12px] font-bold text-white" style={{ backgroundColor: CHAIN_COLOR[selectedStore.chain] }}>
                  {selectedStore.chain === "pyaterochka" ? "5" : "М"}
                </span>
              ) : null}
            </div>
            <div className="mt-3 h-44 overflow-hidden rounded-2xl border border-line bg-[#e8e6db]">
              <iframe
                title="Карта магазина"
                src={googleMapsEmbedSrc(selectedStore.lat, selectedStore.lng)}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <p className="mt-1.5 text-[9px] text-muted">© OpenStreetMap contributors · карта показывает точку магазина</p>
            <div className="mt-2 flex gap-2">
              <a href={googleMapsLink(selectedStore.name, selectedStore.lat, selectedStore.lng)} target="_blank" rel="noreferrer" className="btn-ghost flex-1 py-2 text-[11px]">
                Карта ↗
              </a>
              {selectedCatalog ? (
                <a href={selectedCatalog.url} target="_blank" rel="noreferrer" className="btn-primary flex-1 py-2 text-[11px]">
                  {selectedCatalog.label}: проверить ↗
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        <p className="mt-2 text-[9.5px] leading-snug text-muted">
          Магазины отмечены участниками OpenStreetMap, а карта и поиск по названию работают через Google Maps.
          Список загружается только после нажатия кнопки; данные могут быть неполными.
        </p>
      </section>

      {storesLoaded || storeError ? (
        <section className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] text-ink">Точки рядом с вами</h2>
              <p className="mt-0.5 text-[11px] text-muted">{place.displayName} · радиус {radiusKm} км</p>
            </div>
            <span className="shrink-0 rounded-full bg-moss px-2.5 py-1 text-[10.5px] font-semibold text-[#fbfaf2]">{stores.length} найдено</span>
          </div>
          {stores.length === 0 ? (
            <div className="mt-2.5 rounded-2xl border border-[#e8d8b7] bg-gold-soft/60 px-3 py-3">
              <p className="text-[11.5px] font-semibold text-[#6f5a25]">Магазины не найдены или не отвечают</p>
              <p className="mt-1 text-[10.5px] leading-snug text-[#8a7440]">
                Поишите вручную: открытые каталоги сетей дают проверить ассортимент и цену предмета.
                Карты и близкие магазины требуют сети; проверяйте цены на сайте сети.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {PUBLIC_CATALOGS.map((catalog) => (
                  <a
                    key={catalog.chain}
                    href={catalog.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-3 py-2.5 text-center transition-colors hover:border-moss"
                  >
                    <span className="text-[12.5px] font-semibold text-ink">{catalog.label}</span>
                    <span className="mt-0.5 text-[10px] text-moss">Открыть каталог ↗</span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}
          {stores.length > 0 ? (
            <div className="mt-2.5 space-y-2">
              {stores.map((store) => {
                const isSelected = nearbySelected?.id === store.id;
                const catalog = PUBLIC_CATALOGS.find((item) => item.chain === store.chain);
                return (
                  <div
                    key={store.id}
                    className={`w-full rounded-2xl border p-3 transition-colors ${isSelected ? "border-moss bg-moss-soft/40" : "border-line bg-[#fdfcf8]"}`}
                  >
                    <button
                      type="button"
                      onClick={() => selectNearby(store)}
                      aria-pressed={isSelected}
                      className="flex w-full items-start gap-2.5 text-left"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[12px] font-bold text-white" style={{ backgroundColor: CHAIN_COLOR[store.chain] }}>
                        {store.chain === "pyaterochka" ? "5" : "М"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-ink">{store.name}</p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                          {store.address}{store.city ? ` · ${store.city}` : ""}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="font-semibold text-moss">{store.distanceKm} км</span>
                          {store.openingHours ? <span className="text-muted">· {store.openingHours}</span> : null}
                          {isSelected ? <span className="rounded-full bg-moss px-1.5 py-0.5 font-semibold text-[#fbfaf2]">выбран</span> : null}
                        </p>
                      </div>
                    </button>
                    <div className="mt-2 flex gap-2">
                      {catalog ? (
                        <a href={catalog.url} target="_blank" rel="noreferrer" className="btn-primary flex-1 py-2 text-center text-[11px]">
                          {catalog.label}: проверить товар ↗
                        </a>
                      ) : null}
                      <a href={googleMapsLink(store.name, store.lat, store.lng)} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-[11px]">
                        Карта ↗
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
          {storeError ? <p className="mt-2 rounded-xl bg-gold-soft/70 px-3 py-2 text-[11px] leading-snug text-[#6f5a25]">{storeError}</p> : null}
          <p className="mt-2 text-[9.5px] text-muted">
            Данные магазинов: © OpenStreetMap contributors и Google Maps ·{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">ODbL</a>
          </p>
        </section>
      ) : null}

      <section className="rounded-[22px] border border-line bg-[#f7f6ee] p-3.5">
        <p className="text-[11.5px] font-semibold text-ink">Что означает «открытый каталог»</p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
          Магазины находятся по картам Google и OpenStreetMap; ссылка «Карта ↗» открывает магазин в
          Google Maps, а «проверить товар ↗» — официальный каталог сети.
          Мы не показываем неподтверждённые цены или складские остатки: ассортимент, цена и доставка
          зависят от конкретного адреса и проверяются на сайте Пятёрочки или Магнита.
        </p>
      </section>
    </div>
  );
}
