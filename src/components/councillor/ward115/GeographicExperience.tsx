import { lazy, Suspense, useState, type FormEvent } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ArrowUpRight, Search, Plus, LoaderCircle, Map, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BoundaryArt } from "./BoundaryArt";
import { ward } from "@/lib/ward115Data";
import { getWardGeometry, type WardGeometrySpec } from "@/lib/wardGeometry";
import type { Coordinate } from "@/lib/ward115Data";

const WardMap = lazy(() => import("./WardMap"));

type Place = { display_name: string; lon: string; lat: string };

export interface GeographicExperienceProps {
  wardNumber?: string | undefined;
  municipalityId?: string | undefined;
  municipalityName?: string | undefined;
  shortMunicipality?: string | undefined;
  suburbs?: string[] | undefined;
  geometry?: WardGeometrySpec | undefined;
  mapCenter?: { lat: number; lng: number } | undefined;
}

export function GeographicExperience({
  wardNumber = "115",
  municipalityId = "coj",
  municipalityName = "City of Johannesburg",
  shortMunicipality = "Johannesburg",
  suburbs = ward.neighbourhoods,
  geometry: providedGeometry,
  mapCenter,
}: GeographicExperienceProps) {
  const geo = providedGeometry ?? getWardGeometry(municipalityId, wardNumber, mapCenter ?? null);
  const center = geo.center;
  const displaySuburbs = suburbs.length > 0 ? suburbs.slice(0, 6) : ward.neighbourhoods;

  const [active, setActive] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [point, setPoint] = useState<Coordinate | null>(null);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!query.trim() || loading) return;
    setLoading(true);
    setPlaces([]);
    setResult("");
    setError("");
    setPoint(null);
    try {
      const params = new URLSearchParams({
        q: `${query.trim()}, ${shortMunicipality}, South Africa`,
        format: "jsonv2",
        countrycodes: "za",
        limit: "5",
        addressdetails: "1",
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Lookup unavailable");
      const data: unknown = await response.json();
      const options = Array.isArray(data)
        ? data.filter(
            (p): p is Place =>
              typeof p === "object" &&
              p !== null &&
              typeof p["display_name"] === "string" &&
              typeof p["lat"] === "string" &&
              typeof p["lon"] === "string",
          )
        : [];
      setPlaces(options);
      if (!options.length) {
        setError(
          "No matching address found. Try a street number, street name and suburb, or use the official ward finder.",
        );
      }
    } catch {
      setError(
        "Address lookup is unavailable right now. You can still check your address with the official ward finder.",
      );
    } finally {
      setLoading(false);
    }
  }

  function select(place: Place) {
    const coordinate: Coordinate = [Number(place.lon), Number(place.lat)];
    if (!coordinate.every(Number.isFinite)) return;
    setPoint(coordinate);
    setActive(true);
    setPlaces([]);
    setResult(
      geo.isInWard(coordinate)
        ? `This location falls within the Ward ${wardNumber} (${shortMunicipality}) boundary study.`
        : `This location falls outside the Ward ${wardNumber} (${shortMunicipality}) boundary study.`,
    );
  }

  return (
    <section id="ward115-explore" className="geography-section light-section ward115-editorial">
      <div className="section-shell">
        <div className="section-heading reveal">
          <div>
            <span className="eyebrow">01 / A sense of place</span>
            <h2>
              Your neighbourhood.
              <br />
              <em>A new perspective.</em>
            </h2>
          </div>
          <p>
            {displaySuburbs.length}{" "}
            {displaySuburbs.length === 1 ? "neighbourhood" : "neighbourhoods"}. One shared
            connection.
            <br />
            Explore the geography that brings {shortMunicipality} together.
          </p>
        </div>

        <div className="geography-layout reveal">
          <div className={`geographic-map ${active ? "is-active" : ""}`} data-no-swipe="true">
            {active ? (
              <ClientOnly
                fallback={
                  <BoundaryArt
                    path={geo.boundaryPath}
                    ariaLabel={`Ward ${wardNumber} boundary outline`}
                  />
                }
              >
                <Suspense
                  fallback={
                    <BoundaryArt
                      path={geo.boundaryPath}
                      ariaLabel={`Ward ${wardNumber} boundary outline`}
                    />
                  }
                >
                  <WardMap
                    point={point}
                    centerCoord={geo.center}
                    ring={geo.outerRing}
                    wardLabel={`Ward ${wardNumber}`}
                  />
                </Suspense>
              </ClientOnly>
            ) : (
              <>
                <BoundaryArt
                  path={geo.boundaryPath}
                  ariaLabel={`Ward ${wardNumber} boundary outline`}
                />
                <div className="map-wordmark">
                  {wardNumber}
                  <span>{shortMunicipality.toUpperCase()}</span>
                </div>
                <div className="map-coordinate mono">
                  {Math.abs(center[1]).toFixed(4)}° S / {center[0].toFixed(4)}° E
                </div>
              </>
            )}
            <div className="map-controls">
              <span className="mono">
                {geo.isOfficialBoundary
                  ? "MDB / WARD 79800115"
                  : `WARD ${wardNumber} · ${shortMunicipality.toUpperCase()}`}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[40px] sm:min-h-[36px] active:scale-[0.98]"
                onClick={() => setActive(!active)}
              >
                {active ? <X /> : <Plus />}
                {active ? "Boundary view" : "Explore street map"}
              </Button>
            </div>
          </div>

          <div className="address-panel">
            <span className="eyebrow">Find your connection</span>
            <h3>
              Are you in
              <br />
              <em>Ward {wardNumber}?</em>
            </h3>
            <form onSubmit={search}>
              <label htmlFor={`ward-${wardNumber}-address`}>Street address &amp; suburb</label>
              <div className="address-input">
                <Map size={18} />
                <input
                  id={`ward-${wardNumber}-address`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. 10 Main Road, a suburb"
                  required
                  autoComplete="street-address"
                  className="text-base sm:text-xs"
                />
              </div>
              <p className="fine-print">
                Street and suburb only. Your lookup is sent to OpenStreetMap. Don’t include your
                name or unit number.
              </p>
              <Button
                type="submit"
                className="civic-button w-full min-h-[44px] active:scale-[0.98]"
                disabled={loading}
              >
                {loading ? <LoaderCircle className="animate-spin" /> : <Search />}
                {loading ? "Checking address…" : "Check my address"}
              </Button>
            </form>

            <div aria-live="polite">
              {error && <p className="lookup-message">{error}</p>}
              {result && <p className="lookup-message">{result}</p>}
            </div>

            {places.length > 0 && (
              <ul className="address-results overscroll-contain">
                {places.map((place, i) => (
                  <li key={`${place.lat}-${place.lon}-${i}`}>
                    <Button
                      variant="ghost"
                      className="min-h-[44px] active:scale-[0.99]"
                      onClick={() => select(place)}
                    >
                      {place.display_name}
                      <ArrowUpRight />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <p className="fine-print">
              Geographic guide for {municipalityName}. Boundary source: Municipal Demarcation Board,
              Wards 2026.
            </p>
            <Button variant="link" asChild className="text-link">
              <a href={ward.finder} target="_blank" rel="noreferrer">
                Official ward finder <ArrowUpRight />
              </a>
            </Button>
          </div>
        </div>

        <div className="map-bottom">
          <span className="mono">BOUNDARY DATA © MUNICIPAL DEMARCATION BOARD</span>
          <div>
            <a href={ward.boundarySource} target="_blank" rel="noreferrer">
              MDB Wards 2026 <ArrowUpRight size={14} />
            </a>
            <a href={ward.boundaryPdf} target="_blank" rel="noreferrer">
              Official boundary PDF <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="neighbourhood-index">
          {displaySuburbs.map((name, i) => (
            <span key={name}>
              <small className="mono">0{i + 1}</small>
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
