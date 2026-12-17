export default function MapPlaceholder({ lat, lon, label }) {
  if (!lat || !lon) return null;

  const bbox = `${lon - 0.3},${lat - 0.3},${lon + 0.3},${lat + 0.3}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
  const fullUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=12/${lat}/${lon}`;

  return (
    /* Replace iframe with <GoogleMap /> when integrating Google Maps */
    <div
      className="map-card map-card-live"
      data-lat={lat}
      data-lon={lon}
    >
      <div className="mini-label" style={{ marginBottom: 10 }}>📍 Location</div>
      <iframe
        title={`Map of ${label}`}
        src={src}
        className="osm-map"
        loading="lazy"
        allowFullScreen
      />
      <a
        className="map-open-link"
        href={fullUrl}
        target="_blank"
        rel="noreferrer"
      >
        Open in OpenStreetMap ↗
      </a>
    </div>
  );
}
