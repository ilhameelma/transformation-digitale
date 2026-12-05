import React, { useState, useEffect, useMemo, useRef, useContext } from 'react';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import { TripsLayer } from '@deck.gl/geo-layers';
import Map from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import FondCarte from '../components/FondCarte';
import { CirclePlay } from 'lucide-react';
const INITIAL_VIEW_STATE = { longitude: -6.8416, latitude: 34.0209, zoom: 15.3, pitch: 60, bearing: 20, maxPitch: 85 };
const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const LOOP_SECONDS = 300;

const KPIS = [
    { key: 'temps_trajet_moyen_s', label: 'Temps de trajet moyen', unit: ' s', digits: 0 },
    { key: 'vitesse_moyenne_kmh', label: 'Vitesse moyenne', unit: ' km/h', digits: 1 },
    { key: 'congestion_moyenne', label: 'Congestion moyenne', unit: ' %', digits: 0, factor: 100 },
    { key: 'co2_total_g', label: 'CO₂ total', unit: ' kg', digits: 0, factor: 0.001 },
];

const COLOR_BAD = '#ff4b4b';
const COLOR_NEUTRAL = '#8a9bb0';

const getJson = (url, fallback) => fetch(url).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);

async function loadScenario(id) {
    const [kpi, raw] = await Promise.all([
        getJson(`/data/kpi_${id}.json`, null),
        getJson(`/data/trajectories_${id}.json`, [])
    ]);
    const trips = (Array.isArray(raw) ? raw : []).map((v) => ({
        path: v.path.map((p) => [p[0], p[1]]),
        timestamps: v.timestamps || v.path.map((p) => p[2])
    })).filter((t) => t.path.length > 1);
    return { kpi, trips, missing: !kpi && trips.length === 0 };
}

function buildLabels(kpi, networkEdges, max) {
    if (!kpi || !kpi.congestion_par_rue || !networkEdges) return [];
    const edgeInfo = {};
    networkEdges.features.forEach((f) => {
        const rawId = f.properties.osmid || f.properties.id;
        if (!rawId) return;
        const idMatches = String(rawId).match(/\d+/g);
        if (idMatches && f.geometry && f.geometry.type === 'LineString') {
            const coords = f.geometry.coordinates;
            const mid = coords[Math.floor(coords.length / 2)];
            let name = String(f.properties.name || 'Rue');
            if (name.startsWith('[')) {
                const m = name.match(/'([^']+)'|"([^"]+)"/);
                name = m ? (m[1] || m[2]) : name.replace(/[[\]]/g, '');
            }
            name = name.replace(/[\u0600-\u06FF]/g, '').replace(/\s+/g, ' ').trim();
            if (name === '') name = 'Rue sans nom';
            idMatches.forEach((id) => { edgeInfo[id] = { name, position: [mid[0], mid[1], 20] }; });
        }
    });
    const sorted = Object.entries(kpi.congestion_par_rue).sort((a, b) => b[1] - a[1]);
    const out = [];
    for (const [edgeId, rate] of sorted) {
        if (out.length >= max) break;
        const info = edgeInfo[edgeId];
        if (!info) continue;
        const tooClose = out.some((e) => Math.hypot(info.position[0] - e.position[0], info.position[1] - e.position[1]) < 0.003);
        if (tooClose) continue;
        out.push({ name: info.name, position: info.position, rate, label: rate > 0.75 ? 'Sévère' : rate > 0.5 ? 'Élevée' : 'Modérée' });
    }
    return out;
}

const fmt = (v, digits) => Number(v).toFixed(digits);

function MapPanel({ viewState, onViewStateChange, buildings, scenario, data, labels, time, height, kpiOverlay, droneButton, cesiumButton }) {
    const layers = [];
    if (buildings) layers.push(new GeoJsonLayer({ id: 'buildings', data: buildings, extruded: true, getElevation: (f) => f.properties.height || 10, getFillColor: [40, 45, 55], pickable: false, material: { ambient: 0.4, diffuse: 0.6, shininess: 32 } }));
    if (data && data.trips.length > 0) layers.push(new TripsLayer({ id: 'trips', data: data.trips, getPath: (d) => d.path, getTimestamps: (d) => d.timestamps, getColor: scenario.color, widthMinPixels: 4, rounded: true, trailLength: 150, currentTime: time }));
    if (labels && labels.length > 0) layers.push(new TextLayer({ id: 'street-labels', data: labels, getPosition: (d) => d.position, getText: (d) => `${d.name}\n${d.label}`, getSize: 12, characterSet: 'auto', getColor: [255, 255, 255, 255], getBackgroundColor: [20, 25, 35, 220], backgroundPadding: [4, 2], getTextAnchor: 'middle', getAlignmentBaseline: 'bottom', getPixelOffset: [0, -15], billboard: true }));

    return (
        <div style={{ position: 'relative', width: '100%', height, borderRadius: 12, overflow: 'hidden', border: `1px solid ${scenario.hex}55`, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', background: '#000' }}>
            <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 1000 }}>
                {cesiumButton}
            </div>
            {kpiOverlay}
            {droneButton}
            <DeckGL viewState={viewState} onViewStateChange={({ viewState: vs }) => onViewStateChange(vs)} controller={true} layers={layers} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                <Map mapStyle={MAP_STYLE} style={{ width: '100%', height: '100%' }} />
            </DeckGL>
        </div>
    );
}

function KpiOverlay({ kpi, scenario }) {
    if (!kpi) return null;
    const rows = KPIS.filter((d) => kpi[d.key] != null).slice(0, 4);
    return (
        <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 1000, background: 'rgba(10, 15, 25, 0.85)', color: 'white', padding: 20, borderRadius: 8, border: `1px solid ${scenario.hex}44`, backdropFilter: 'blur(8px)', width: 260 }}>
            <h4 style={{ margin: '0 0 12px', color: scenario.hex, fontSize: 11, textTransform: 'uppercase', letterSpacing: '1.5px' }}>{scenario.label}</h4>
            {rows.map((d) => {
                const isCongestion = d.key === 'congestion_moyenne';
                const value = kpi[d.key] * (d.factor || 1);
                const color = isCongestion && value > 20 ? COLOR_BAD : 'white';
                return (
                    <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', margin: '8px 0', fontSize: 13 }}>
                        <span style={{ color: COLOR_NEUTRAL }}>{d.label}</span>
                        <span style={{ fontWeight: 'bold', color }}>{fmt(value, d.digits)}{d.unit}</span>
                    </div>
                );
            })}
        </div>
    );
}

function DroneButton({ onClick, isDroneMode }) {
    return (
        <button onClick={onClick} disabled={isDroneMode} style={{ position: 'absolute', bottom: 20, right: 20, zIndex: 1000, background: isDroneMode ? COLOR_BAD : '#3cd2ff', color: isDroneMode ? 'white' : '#000', border: 'none', padding: '12px 20px', borderRadius: 30, fontWeight: 'bold', cursor: isDroneMode ? 'not-allowed' : 'pointer', fontSize: 14, boxShadow: '0 4px 15px rgba(60, 210, 255, 0.4)' }}>
            {isDroneMode ? (
                <>⏹ Vol en cours...</>
            ) : (
                <>
                    <CirclePlay size={20} strokeWidth={2} />

                </>
            )}
        </button>
    );
}

export default function AccueilPublic() {
    const { user } = useContext(AuthContext);
    const isDecider = user?.role === 'decider';

    const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
    const [time, setTime] = useState(0);
    const [common, setCommon] = useState({ loaded: false, buildings: null, networkEdges: null });
    const [scenarioData, setScenarioData] = useState({});
    const [isDroneMode, setIsDroneMode] = useState(false);
    const timeRef = useRef(0);

    useEffect(() => {
        Promise.all([getJson('/data/buildings.geojson', null), getJson('/data/network_edges.geojson', null)]).then(
            ([buildings, networkEdges]) => setCommon({ loaded: true, buildings, networkEdges })
        );
    }, []);

    useEffect(() => {
        if (!scenarioData['actuel']) {
            loadScenario('actuel').then((d) => setScenarioData((prev) => ({ ...prev, 'actuel': d })));
        }
    }, []);

    const labels = useMemo(() => {
        const out = {};
        Object.entries(scenarioData).forEach(([id, d]) => { out[id] = buildLabels(d.kpi, common.networkEdges, 3); });
        return out;
    }, [scenarioData, common.networkEdges]);

    useEffect(() => {
        let animationFrameId;
        const animate = () => { timeRef.current = (timeRef.current + 0.2) % LOOP_SECONDS; setTime(timeRef.current); animationFrameId = requestAnimationFrame(animate); };
        animationFrameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationFrameId);
    }, []);

    const handleDroneFlight = () => {
        setIsDroneMode(true);
        setViewState(prev => ({ ...prev, longitude: prev.longitude + 0.002, latitude: prev.latitude - 0.002, zoom: 17.5, pitch: 50, bearing: 0, transitionDuration: 3000 }));
        setTimeout(() => { setViewState((prev) => ({ ...prev, zoom: 16.5, pitch: 65, bearing: 30, transitionDuration: 3000 })); }, 3500);
        setTimeout(() => { setViewState({ ...INITIAL_VIEW_STATE, transitionDuration: 4000 }); setIsDroneMode(false); }, 7000);
    };

    const ready = common.loaded && scenarioData['actuel'];
    if (!ready) return <div style={{ color: 'white', padding: 50, background: '#0f1115', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Chargement des données...</div>;

    const selectedScenario = { id: 'actuel', label: 'Situation actuelle', color: [60, 210, 255], hex: '#3cd2ff' };

    const cesiumButton = (
        <Link
            to="/cesium?scenario=actuel"
            style={{
                background: '#333',
                color: '#fff',
                border: '1px solid #555',
                padding: '10px 20px',
                borderRadius: 6,
                textDecoration: 'none',
                fontWeight: 'bold',
                fontSize: 14,
                display: 'inline-block'
            }}
        >
            Voir la vue réaliste  ↗
        </Link>
    );

    return (
        // Ajout de flex: 1 pour que la page prenne toute la hauteur avant le footer
        <div style={{ flex: 1, background: '#0f1115', color: 'white', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>

            {/* SECTION 1 : COUVERTURE */}
            <section style={{ position: 'relative', height: '85vh', width: '100%', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                    <FondCarte />
                </div>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to bottom, rgba(15,17,21,0.2) 0%, rgba(15,17,21,0.5) 50%, rgba(15,17,21,0.95) 100%)', zIndex: 1 }} />
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', padding: '0 20px' }}>
                    <h1 style={{ fontSize: 'clamp(40px, 6vw, 64px)', fontWeight: 800, margin: '0 0 20px', lineHeight: 1.1, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.9)' }}>
                        Explorez la mobilité de <br />
                        <span style={{ color: '#3cd2ff' }}>Rabat Hassan</span>
                    </h1>
                    <p style={{ fontSize: 'clamp(16px, 2vw, 22px)', color: '#f0f0f0', marginBottom: 40, maxWidth: 700, textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}>
                        Découvrez la situation actuelle du trafic dans la zone Hassan.
                    </p>
                    <a href="#situation" style={{ display: 'inline-block', background: '#3cd2ff', color: '#000', padding: '16px 36px', borderRadius: 30, fontWeight: 'bold', fontSize: 18, textDecoration: 'none', boxShadow: '0 4px 20px rgba(60,210,255,0.6)' }}>
                        Voir la situation en 3D ↓
                    </a>
                </div>
            </section>

            {/* SECTION 2 : LA CARTE 3D */}
            <section
                id="situation"
                style={{
                    paddingTop: 40,
                    paddingBottom: 40,
                    paddingLeft: 20,
                    paddingRight: 20,
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    maxWidth: 1400,
                    margin: '0 auto',
                    width: '100%'
                }}
            >
                <div style={{ width: '100%', height: '75vh' }}>
                    <MapPanel
                        viewState={viewState}
                        onViewStateChange={setViewState}
                        buildings={common.buildings}
                        scenario={selectedScenario}
                        data={scenarioData['actuel']}
                        labels={labels['actuel']}
                        time={time}
                        height="100%"
                        kpiOverlay={<KpiOverlay kpi={scenarioData['actuel'].kpi} scenario={selectedScenario} />}
                        droneButton={<DroneButton onClick={handleDroneFlight} isDroneMode={isDroneMode} />}
                        cesiumButton={cesiumButton}
                    />
                </div>
            </section>

            {/* =========================================
                SECTION 5 : À PROPOS DE LA ZONE (CARTE OSM SOMBRE)
            ========================================= */}
            <section style={{ padding: '80px 20px', background: '#161a22' }}>
                <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 50, alignItems: 'center' }}>

                    {/* Colonne de gauche : Texte et chiffres */}
                    <div style={{ flex: '1 1 400px' }}>
                        <h2 style={{ fontSize: 36, color: '#fff', marginBottom: 20 }}>
                            À propos de la <span style={{ color: '#3cd2ff' }}>Zone Hassan</span>
                        </h2>
                        <p style={{ color: '#8a9bb0', fontSize: 18, lineHeight: 1.6, marginBottom: 30 }}>
                            Le quartier Hassan est un carrefour stratégique de la capitale.
                            Notre jumeau numérique se concentre sur cette zone pour analyser les flux de mobilité,
                            la congestion et les impacts environnementaux.
                        </p>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 12, border: '1px solid #333' }}>
                                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#3cd2ff' }}>2.5 km²</div>
                                <div style={{ fontSize: 14, color: '#8a9bb0' }}>Superficie de la zone</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 12, border: '1px solid #333' }}>
                                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#3cd2ff' }}>+150</div>
                                <div style={{ fontSize: 14, color: '#8a9bb0' }}>Rues modélisées</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 12, border: '1px solid #333' }}>
                                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#3cd2ff' }}>15 min</div>
                                <div style={{ fontSize: 14, color: '#8a9bb0' }}>Durée de la simulation</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 12, border: '1px solid #333' }}>
                                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#3cd2ff' }}>SUMO</div>
                                <div style={{ fontSize: 14, color: '#8a9bb0' }}>Logiciel de simulation</div>
                            </div>
                        </div>
                    </div>

                    {/* Colonne de droite : La carte OSM Sombre */}
                    <div style={{ flex: '1 1 400px' }}>
                        <div style={{
                            borderRadius: 16,
                            overflow: 'hidden',
                            border: '1px solid #3cd2ff55', // Bordure bleue
                            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                            position: 'relative',
                            height: 420
                        }}>

                            {/* L'iframe OSM avec le filtre sombre et bleu */}
                            <iframe
                                width="100%"
                                height="100%"
                                frameBorder="0"
                                scrolling="no"
                                marginHeight="0"
                                marginWidth="0"
                                src="https://www.openstreetmap.org/export/embed.html?bbox=-6.855%2C34.010%2C-6.825%2C34.030&amp;layer=mapnik&amp;marker=34.0209%2C-6.8416"
                                style={{
                                    border: 'none',
                                    filter: 'grayscale(100%) invert(92%) contrast(120%) hue-rotate(180deg) brightness(0.8)', // Filtre magique ici
                                    opacity: 0.9
                                }}
                            />

                            {/* Badge sur la carte */}
                            <div style={{
                                position: 'absolute',
                                bottom: 20,
                                left: 20,
                                background: 'rgba(10, 15, 25, 0.9)',
                                color: '#fff',
                                padding: '8px 16px',
                                borderRadius: 8,
                                border: '1px solid #3cd2ff',
                                fontWeight: 'bold',
                                fontSize: 14,
                                pointerEvents: 'none',
                                boxShadow: '0 4px 10px rgba(0,0,0,0.5)'
                            }}>
                                📍 Quartier Hassan, Rabat
                            </div>
                        </div>
                    </div>

                </div>
            </section>

        </div>
    );
}