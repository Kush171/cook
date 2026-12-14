"use client";

import { useState } from "react";
import type { PlaceResult } from "@/lib/places";
import { SETTLEMENTS, searchSettlements } from "@/lib/settlements";
import type { Settlement } from "@/lib/settlements";

export type SelectedPlace = {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
};

export default function PlacePicker({
  value,
  onChange,
  label = "Населённый пункт",
  compact = false,
}: {
  value: SelectedPlace | null;
  onChange: (place: SelectedPlace) => void;
  label?: string;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [localResults, setLocalResults] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const search = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (query.trim().length < 3) {
      setMessage("Введите не менее 3 символов: подойдёт город, станица, село или посёлок.");
      return;
    }
    setLoading(true);
    setMessage(null);
    setResults([]);
    setLocalResults(searchSettlements(query));
    try {
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(query.trim())}`);
      const data = (await response.json()) as { places?: PlaceResult[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось найти место.");
      setResults(data.places ?? []);
      if ((data.places ?? []).length === 0 && searchSettlements(query).length === 0) {
        setMessage("Не нашлось точного совпадения. Попробуйте добавить район или область.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Геопоиск временно недоступен.");
    } finally {
      setLoading(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage("Браузер не поддерживает геолокацию. Введите название места вручную.");
      return;
    }
    setLocating(true);
    setMessage("Запрашиваем разрешение на местоположение…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `/api/places/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
          );
          const data = (await response.json()) as { place?: PlaceResult; error?: string };
          if (!response.ok || !data.place) throw new Error(data.error ?? "Не удалось определить место.");
          onChange({
            name: data.place.name,
            displayName: data.place.displayName,
            lat: latitude,
            lng: longitude,
          });
          setMessage("Место выбрано по геопозиции устройства.");
          setResults([]);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Не удалось определить место.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setMessage("Доступ к геолокации не предоставлен. Можно найти место по названию.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const chooseSettlement = (settlement: Settlement) => {
    onChange({ name: settlement.name, displayName: `${settlement.name}, ${settlement.region}`, lat: settlement.lat, lng: settlement.lng });
    setQuery("");
    setResults([]);
    setLocalResults([]);
    setMessage(`Выбрано: ${settlement.name}, ${settlement.region}`);
  };

  const choose = (place: PlaceResult) => {
    onChange({ name: place.name, displayName: place.displayName, lat: place.lat, lng: place.lng });
    setQuery("");
    setResults([]);
    setMessage(`Выбрано: ${place.displayName}`);
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-ink">{label}</span>
        {value ? (
          <span className="max-w-[65%] truncate rounded-full bg-moss-soft px-2.5 py-1 text-[10.5px] font-semibold text-moss">
            {value.name}
          </span>
        ) : null}
      </div>
      <form onSubmit={(event) => void search(event)} className="grid grid-cols-[1fr_auto] gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Село, станица, посёлок, город…"
          className="field min-w-0"
          aria-label={label}
        />
        <button type="submit" disabled={loading} className="btn-primary px-3.5 py-2.5 text-[12px]">
          {loading ? "Ищем…" : "Найти"}
        </button>
      </form>
      <button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-moss"
      >
        <span aria-hidden>⌖</span>
        {locating ? "Определяем…" : "Использовать моё местоположение"}
      </button>

      {localResults.length > 0 ? (
        <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          <p className="border-b border-line bg-[#f7f5ee] px-3 py-2 text-[10.5px] text-muted">
            Из списка населённых пунктов — работает и без интернета
          </p>
          <div className="max-h-56 overflow-y-auto">
            {localResults.map((settlement) => (
              <button
                key={`${settlement.kind}-${settlement.name}-${settlement.region}`}
                type="button"
                onClick={() => chooseSettlement(settlement)}
                className="flex w-full items-start gap-2 border-b border-line/70 px-3 py-2.5 text-left last:border-b-0 hover:bg-moss-soft/50"
              >
                <span className="mt-0.5 text-[14px]" aria-hidden>
                  {settlement.kind === "станица" ? "🌾" : settlement.kind === "село" ? "🏡" : settlement.kind === "посёлок" ? "🏘️" : "🏙️"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-ink">{settlement.name}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">
                    {settlement.kind} · {settlement.region}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {results.length > 0 ? (
        <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          <p className="border-b border-line bg-[#f7f5ee] px-3 py-2 text-[10.5px] text-muted">
            Выберите совпадение — поддерживаются станицы, сёла и посёлки
          </p>
          <div className="max-h-56 overflow-y-auto">
            {results.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => choose(place)}
                className="flex w-full items-start gap-2 border-b border-line/70 px-3 py-2.5 text-left last:border-b-0 hover:bg-moss-soft/50"
              >
                <span className="mt-0.5 text-[14px]" aria-hidden>
                  {place.kind === "village" || place.kind === "hamlet" ? "🌾" : "📍"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-ink">{place.name}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{place.displayName}</span>
                  <span className="mt-0.5 block text-[9.5px] text-muted">{place.kind} · OpenStreetMap</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {message ? (
        <p className={`mt-1.5 text-[10.5px] leading-snug ${message.startsWith("Не") ? "text-clay" : "text-muted"}`}>
          {message}
        </p>
      ) : null}
      {!compact ? (
        <p className="mt-2 text-[9.5px] leading-snug text-muted">
          Встроенный список: {SETTLEMENTS.length} населённых пунктов России, включая станицы, сёла и посёлки.
          Расширенный поиск выполняется по кнопке «Найти» — по умолчанию через открытую карту OpenStreetMap, а при наличии ключа — через Google Maps.
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="ml-1 font-semibold text-moss underline"
          >
            Источник и условия
          </a>
        </p>
      ) : null}
    </div>
  );
}
