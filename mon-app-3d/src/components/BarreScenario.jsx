import { Link } from 'react-router-dom';

export default function BarreScenario({ label, hex, scenarioId, showCesium = true, compare = false }) {
    const base = {
        height: 34, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center',
        whiteSpace: 'nowrap', padding: '0 14px', borderRadius: 20, fontSize: 12, fontWeight: 'bold',
        background: 'rgba(10, 15, 25, 0.85)', border: `1px solid ${hex}`, backdropFilter: 'blur(4px)',
        pointerEvents: 'auto'
    };
    return (
        <div style={{
            position: 'absolute', top: 12, left: 12, right: 12, zIndex: 1000,
            display: 'flex', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: 10,
            pointerEvents: 'none'
        }}>
            <div style={{ ...base, color: hex }}>{label} · données simulées (SUMO)</div>
            {showCesium && (
                <Link
                    to={`/cesium?scenario=${scenarioId}&compare=${compare ? 1 : 0}`}
                    style={{ ...base, color: '#fff', textDecoration: 'none' }}
                >
                    Voir la vue réaliste (Cesium) ↗
                </Link>
            )}
        </div>
    );
}