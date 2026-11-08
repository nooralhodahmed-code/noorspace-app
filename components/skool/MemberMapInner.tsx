"use client";

import { useEffect, useMemo } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap } from "react-leaflet";
import { COUNTRY_BY_CODE } from "@/lib/countries";
import type { CountryCount } from "./MemberMap";

function bubbleSize(count: number) {
  if (count >= 50) return 58;
  if (count >= 20) return 50;
  if (count >= 10) return 44;
  if (count >= 4) return 38;
  return 32;
}

function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    const timer = window.setTimeout(() => map.invalidateSize(), 250);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [map]);
  return null;
}

function FitBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 4);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [70, 70], maxZoom: 5 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function MemberMapInner({ countries }: { countries: CountryCount[] }) {
  const points = useMemo(
    () =>
      countries
        .map((row) => {
          const country = COUNTRY_BY_CODE.get(row.code.toUpperCase());
          if (!country) return null;
          return { ...row, name: country.name, latlng: [country.lat, country.lng] as [number, number] };
        })
        .filter((row): row is NonNullable<typeof row> => Boolean(row)),
    [countries]
  );

  return (
    <MapContainer
      center={[26, 40]}
      zoom={3}
      zoomControl={false}
      scrollWheelZoom
      className="h-full w-full"
      style={{ background: "#e8e2d8" }}
      attributionControl
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ZoomControl position="bottomright" />
      <AutoResize />
      <FitBounds points={points.map((point) => point.latlng)} />

      {points.map((point) => {
        const size = bubbleSize(point.count);
        const html = `<div style="width:${size}px;height:${size}px;border-radius:9999px;display:flex;align-items:center;justify-content:center;background:#191919;color:#fff;font:600 ${Math.max(
          12,
          Math.round(size / 2.8)
        )}px Roboto,Arial,sans-serif;border:2px solid rgba(255,255,255,.9);box-shadow:0 3px 10px rgba(0,0,0,.35)">${point.count}</div>`;

        return (
          <Marker
            key={point.code}
            position={point.latlng}
            icon={L.divIcon({ html, className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2] })}
          >
            <Tooltip direction="top" offset={[0, -size / 2]} opacity={1}>
              {point.name} · {point.count} member{point.count === 1 ? "" : "s"}
            </Tooltip>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
