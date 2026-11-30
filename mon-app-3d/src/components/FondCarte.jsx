import React, { useEffect, useRef, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import { TripsLayer } from '@deck.gl/geo-layers';
import Map from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

// CAMÉRA DÉCALÉE VERS LA GAUCHE
const VUE = { longitude: -6.835, latitude: 34.0215, zoom: 15.5, pitch: 60, bearing: 30, maxPitch: 85 };
const STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const BOUCLE_S = 300;

const lireJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);

const COULEURS_TRAFIC = [
  [0, 255, 255],   // Cyan néon
  [0, 255, 100],   // Vert néon
  [255, 0, 200],   // Rose flashy
  [150, 50, 255],  // Violet
  [255, 200, 0],   // Jaune
];

export default function FondCarte() {
  const [batiments, setBatiments] = useState(null);
  const [reseau, setReseau] = useState(null);
  const [trajets, setTrajets] = useState([]);
  const [temps, setTemps] = useState(0);
  const horloge = useRef(0);

  useEffect(() => {
    let actif = true;

    lireJson('/data/buildings.geojson').then((d) => { if (actif) setBatiments(d); });
    lireJson('/data/network_edges.geojson').then((d) => { if (actif) setReseau(d); });

    lireJson('/data/trajectories_actuel.json').then((raw) => {
      if (!actif || !Array.isArray(raw)) return;

      const trajetsColores = raw.map((v) => ({
        path: v.path.map((p) => [p[0], p[1]]),
        timestamps: v.timestamps || v.path.map((p) => p[2]),
        color: COULEURS_TRAFIC[Math.floor(Math.random() * COULEURS_TRAFIC.length)]
      })).filter((t) => t.path.length > 1);

      setTrajets(trajetsColores);
    });

    return () => { actif = false; };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTemps(60);
      return undefined;
    }

    let animationFrameId;
    const tick = () => {
      horloge.current = (horloge.current + 0.4) % BOUCLE_S;
      setTemps(horloge.current);
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  const cap = 30 + Math.sin(Date.now() / 30000) * 15;

  const layers = [
    batiments && new GeoJsonLayer({
      id: 'batiments', data: batiments, extruded: true, pickable: false,
      getElevation: (f) => f.properties.height || 10,
      getFillColor: [45, 50, 60], // Légèrement éclairci
      material: { ambient: 0.4, diffuse: 0.6, shininess: 32 },
    }),

    reseau && new GeoJsonLayer({
      id: 'reseau', data: reseau, stroked: true, filled: false,
      getLineColor: (f) => {
        const colors = [
          [0, 255, 255, 150],
          [150, 50, 255, 150],
          [0, 255, 100, 150],
        ];
        return colors[Math.abs(f.properties.id || 0) % colors.length];
      },
      lineWidthUnits: 'pixels',
      getLineWidth: 2,
      parameters: { depthCompare: 'always' },
    }),

    trajets.length > 0 && new TripsLayer({
      id: 'trajets',
      data: trajets,
      getPath: (d) => d.path,
      getTimestamps: (d) => d.timestamps,
      getColor: (d) => d.color,
      widthMinPixels: 4,
      rounded: true,
      trailLength: 150,
      currentTime: temps,
    }),
  ].filter(Boolean);

  return (
    <DeckGL
      viewState={{ ...VUE, bearing: cap }}
      controller={false}
      layers={layers}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <Map mapStyle={STYLE} attributionControl={false} style={{ width: '100%', height: '100%' }} />
    </DeckGL>
  );
}