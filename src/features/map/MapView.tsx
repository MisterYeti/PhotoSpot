import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { BoothView } from '../../filters/specs';
import { BORDEAUX, formatDistance } from '../../services/geo';
import { useActions, useApp, useSelectedView } from '../../store/hooks';
import { Icon } from '../../ui/Icon';
import { boothIcon } from './markerIcon';
import { TILES } from './tiles';


interface Props {
  views: BoothView[];
  active: boolean;
}

export function MapView({ views, active }: Props) {
  const selectedId = useApp((s) => s.selectedId);
  const { select } = useActions();
  const nearest = views[0]?.distanceKm != null ? views[0] : undefined;

  return (
    <div className="map-view">
      <MapContainer
        center={[BORDEAUX.lat, BORDEAUX.lon]}
        zoom={12}
        zoomControl={false}
        attributionControl
        className="map"
      >
        <TileLayer url={TILES.url} attribution={TILES.attribution} maxZoom={TILES.maxZoom} />
        <MapController active={active} />
        <UserLocation />
        {views.map((v) => (
          <Marker
            key={v.booth.id}
            position={[v.booth.location.lat, v.booth.location.lon]}
            icon={boothIcon(v.booth.kind, {
              done: Boolean(v.state?.doneAt),
              favorite: Boolean(v.state?.favorite),
              selected: v.booth.id === selectedId,
            })}
            zIndexOffset={v.booth.id === selectedId ? 1000 : 0}
            eventHandlers={{ click: () => select(v.booth.id) }}
          />
        ))}
      </MapContainer>

      {!selectedId && nearest && (
        <button type="button" className="nearest-chip" onClick={() => select(nearest.booth.id)}>
          <span className="mono">La plus proche</span>
          <strong>{nearest.booth.name}</strong>
          <span className="mono">{formatDistance(nearest.distanceKm!)}</span>
        </button>
      )}
    </div>
  );
}

/** Imperative bridge between store state and the Leaflet map instance. */
function MapController({ active }: { active: boolean }) {
  const map = useMap();
  const { select } = useActions();
  useMapEvents({ click: () => select(null) });
  const position = useApp((s) => s.geo.position);
  const geoStatus = useApp((s) => s.geo.status);
  const selected = useSelectedView();
  const { retryGeolocation, showToast } = useActions();
  const centeredOnUser = useRef(false);
  const locateBtn = useRef<HTMLButtonElement>(null);

  // The button lives inside the Leaflet container: keep its taps away from the map.
  useEffect(() => {
    if (locateBtn.current) L.DomEvent.disableClickPropagation(locateBtn.current);
  }, []);

  // Leaflet must re-measure when its container goes from hidden to visible.
  useEffect(() => {
    if (active) setTimeout(() => map.invalidateSize(), 0);
  }, [active, map]);

  // Center on the user once, the first time we get a fix.
  useEffect(() => {
    if (position && !centeredOnUser.current) {
      centeredOnUser.current = true;
      map.setView([position.lat, position.lon], 14);
    }
  }, [position, map]);

  // Bring the selected booth into view (above the bottom sheet). Keyed on primitive coordinates
  // so that distance updates (new view objects on every GPS tick) don't re-trigger the fly.
  const selLat = selected?.booth.location.lat;
  const selLon = selected?.booth.location.lon;
  useEffect(() => {
    if (selLat == null || selLon == null || !active) return;
    const zoom = Math.max(map.getZoom(), 15);
    const target = map.project([selLat, selLon], zoom).add([0, map.getSize().y * 0.22]);
    map.flyTo(map.unproject(target, zoom), zoom, { duration: 0.6 });
  }, [selLat, selLon, active, map]);

  const locate = () => {
    if (position) map.flyTo([position.lat, position.lon], Math.max(map.getZoom(), 14), { duration: 0.6 });
    else {
      retryGeolocation();
      if (geoStatus === 'denied')
        showToast('Localisation refusée : Réglages › Confidentialité › Service de localisation › Safari');
    }
  };

  return (
    <button ref={locateBtn} type="button" className="icon-btn map-locate" aria-label="Me localiser" onClick={locate}>
      <Icon name="locate" />
    </button>
  );
}

function UserLocation() {
  const geo = useApp((s) => s.geo);
  if (!geo.position) return null;
  const center: [number, number] = [geo.position.lat, geo.position.lon];
  return (
    <>
      {geo.accuracyM && geo.accuracyM < 500 && (
        <Circle center={center} radius={geo.accuracyM} pathOptions={{ className: 'user-accuracy' }} interactive={false} />
      )}
      <CircleMarker center={center} radius={8} pathOptions={{ className: 'user-dot' }} interactive={false} />
    </>
  );
}
