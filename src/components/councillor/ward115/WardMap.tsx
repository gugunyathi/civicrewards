import { useEffect, useRef } from "react";
import type * as LeafletNS from "leaflet";
import {
  center as defaultCenter,
  outerRing as defaultOuterRing,
  type Coordinate,
} from "@/lib/ward115Data";

export default function WardMap({
  point,
  centerCoord = defaultCenter,
  ring = defaultOuterRing,
  wardLabel = "Ward 115",
}: {
  point: Coordinate | null;
  centerCoord?: Coordinate | undefined;
  ring?: Coordinate[] | undefined;
  wardLabel?: string | undefined;
}) {
  const host = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const map = useRef<LeafletNS.Map | null>(null);
  const marker = useRef<LeafletNS.CircleMarker | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let observer: ResizeObserver | null = null;
    let m: LeafletNS.Map | null = null;

    import("leaflet").then((mod) => {
      if (disposed || !host.current) return;
      const L = mod.default;
      leafletRef.current = L;

      m = L.map(host.current, { scrollWheelZoom: false }).setView(
        [centerCoord[1], centerCoord[0]],
        13,
      );
      map.current = m;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(m);

      const token = getComputedStyle(host.current);
      const strokeColor = token.getPropertyValue("--ward-royal").trim() || "#001993";
      const fillColor = token.getPropertyValue("--ward-sky").trim() || "#7cc4fa";

      const polygon = L.polygon(
        ring.map((p) => [p[1], p[0]] as LeafletNS.LatLngTuple),
        {
          color: strokeColor,
          fillColor,
          fillOpacity: 0.24,
          weight: 2.5,
        },
      ).addTo(m);

      m.fitBounds(polygon.getBounds(), { padding: [25, 25] });

      observer = new ResizeObserver(() => m?.invalidateSize());
      observer.observe(host.current);
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      m?.remove();
      map.current = null;
      marker.current = null;
    };
  }, [centerCoord, ring]);

  useEffect(() => {
    const m = map.current;
    const L = leafletRef.current;
    if (!m || !L || !point) return;
    marker.current?.remove();
    marker.current = L.circleMarker([point[1], point[0]], {
      radius: 7,
      className: "address-marker",
    })
      .addTo(m)
      .bindPopup("Address lookup location")
      .openPopup();
    m.setView([point[1], point[0]], 15);
  }, [point]);

  return (
    <div
      ref={host}
      className="ward-street-map"
      aria-label={`Interactive ${wardLabel} street map`}
    />
  );
}
