import React, { useState, useEffect } from 'react';
import Map, { Source, Layer } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

// Coordonnées approximatives d'un polygone entourant la zone Hassan
// (On utilisera les vraies données buildings.geojson plus tard, mais pour l'effet visuel c'est parfait)
const zoneHassan = {
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [[
            [-6.855, 34.030], // Coin haut gauche
            [-6.825, 34.030], // Coin haut droit
            [-6.825, 34.010], // Coin bas droit
            [-6.855, 34.010], // Coin bas gauche
            [-6.855, 34.030]  // Fermeture
        ]]
    }
};

const STYLE_PLAN = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'; // Fond clair

export default function MiniCarteRabat({ onClick }) {
    const [viewState, setViewState] = useState({
        longitude: -6.8416,
        latitude: 34.0209,
        zoom: 12.5, // Vue large sur Rabat
        pitch: 0,
        bearing: 0,
    });

    // Animation de zoom au survol
    const handleMouseEnter = () => {
        setViewState(prev => ({ ...prev, zoom: 13.5, transitionDuration: 1000 }));
    };

    const handleMouseLeave = () => {
        setViewState(prev => ({ ...prev, zoom: 12.5, transitionDuration: 1000 }));
    };

    return (
        <div
            onClick={onClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
                width: '100%',
                height: '100%',
                minHeight: 300,
                borderRadius: 12,
                overflow: 'hidden',
                cursor: 'pointer',
                border: '1px solid #333',
                position: 'relative'
            }}
        >
            <Map
                {...viewState}
                onMove={evt => setViewState(evt.viewState)}
                mapStyle={STYLE_PLAN}
                interactive={false} // Désactivé pour que ce soit juste un visuel
            >
                {/* Polygone de la zone Hassan */}
                <Source id="zone-hassan" type="geojson" data={zoneHassan}>
                    <Layer
                        id="zone-fill"
                        type="fill"
                        paint={{
                            'fill-color': '#3cd2ff',
                            'fill-opacity': 0.2,
                        }}
                    />
                    <Layer
                        id="zone-outline"
                        type="line"
                        paint={{
                            'line-color': '#3cd2ff',
                            'line-width': 2,
                        }}
                    />
                </Source>
            </Map>

            {/* Overlay avec texte */}
            <div style={{
                position: 'absolute', bottom: 20, left: 20,
                background: 'rgba(10, 15, 25, 0.85)', padding: '10px 20px',
                borderRadius: 8, border: '1px solid #3cd2ff',
                color: 'white', fontWeight: 'bold', pointerEvents: 'none'
            }}>
                📍 Zone Hassan, Rabat
            </div>
        </div>
    );
}