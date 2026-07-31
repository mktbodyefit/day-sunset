"use client";

import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { Navigation } from "lucide-react";
import { eventData } from "@/content/event";

/** Paleta Body&Fit — mapa editorial em tons de areia, rosa e lago. */
const MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f5efe7" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#6f625c" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#fffaf4" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#e8dfd4" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#fffaf4" }],
  },
  {
    featureType: "road.arterial",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#f2e6da" }],
  },
  {
    featureType: "road.local",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#b7d4e8" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6a8fa8" }],
  },
];

type Props = {
  className?: string;
};

/**
 * Mapa do local do evento, no visual da landing.
 * Usa lat/lng de content/event se existirem; senão geocodifica o endereço.
 */
export default function VenueMap({ className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState(false);

  const label = eventData.venueName || eventData.venueShort;
  const mapsHref =
    eventData.mapsUrl ||
    (eventData.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventData.address)}`
      : "");

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    const hasCoords =
      typeof eventData.venueLat === "number" &&
      typeof eventData.venueLng === "number";
    const hasAddress = eventData.address.length > 0;

    if (!key || !ref.current || (!hasCoords && !hasAddress)) {
      setErro(true);
      return;
    }

    let cancelado = false;
    setOptions({ key, v: "weekly" });

    (async () => {
      try {
        const [{ Map }, { Marker }, { Point }, { Geocoder }] = await Promise.all(
          [
            importLibrary("maps"),
            importLibrary("marker"),
            importLibrary("core"),
            importLibrary("geocoding"),
          ],
        );

        if (cancelado || !ref.current) return;

        let lat = eventData.venueLat;
        let lng = eventData.venueLng;

        if (
          (typeof lat !== "number" || typeof lng !== "number") &&
          eventData.address
        ) {
          const geocoder = new Geocoder();
          const { results } = await geocoder.geocode({
            address: eventData.address,
          });
          const loc = results[0]?.geometry.location;
          if (!loc) throw new Error("Geocode sem resultado");
          lat = loc.lat();
          lng = loc.lng();
        }

        if (typeof lat !== "number" || typeof lng !== "number") {
          throw new Error("Sem coordenadas");
        }

        const map = new Map(ref.current, {
          center: { lat, lng },
          zoom: 15,
          styles: MAP_STYLE,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
          keyboardShortcuts: false,
          backgroundColor: "#f5efe7",
        });

        new Marker({
          map,
          position: { lat, lng },
          title: label,
          icon: {
            path: "M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24c0-6.63-5.37-12-12-12z",
            fillColor: "#e588a0",
            fillOpacity: 1,
            strokeColor: "#fffaf4",
            strokeWeight: 2.5,
            scale: 1.35,
            anchor: new Point(12, 36),
          },
        });
      } catch (err) {
        console.error("[VenueMap] falha ao carregar Google Maps:", err);
        if (!cancelado) setErro(true);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [label]);

  if (erro) {
    if (!mapsHref) {
      return (
        <div
          className={`flex min-h-[280px] flex-col items-center justify-center gap-2 bg-cream/80 p-8 text-center ${className ?? ""}`}
        >
          <p className="font-display text-xl text-ink">{label}</p>
          <p className="text-sm text-muted">
            {eventData.city} · {eventData.state}
          </p>
        </div>
      );
    }

    return (
      <a
        href={mapsHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex min-h-[280px] flex-col items-center justify-center gap-3 bg-cream/80 p-8 text-center transition-colors hover:bg-pink-mist/50 ${className ?? ""}`}
      >
        <Navigation
          className="h-5 w-5 text-pink-deep"
          aria-hidden="true"
          strokeWidth={1.7}
        />
        <span className="font-display text-xl text-ink">{label}</span>
        {eventData.address && (
          <span className="max-w-[36ch] text-sm text-muted">
            {eventData.address}
          </span>
        )}
        <span className="mt-1 text-[0.75rem] font-semibold tracking-[0.16em] text-pink-deep uppercase">
          Abrir no Google Maps
        </span>
      </a>
    );
  }

  return (
    <div
      ref={ref}
      role="application"
      aria-label={`Mapa do local: ${label}`}
      className={`min-h-[280px] w-full bg-cream ${className ?? ""}`}
    />
  );
}
