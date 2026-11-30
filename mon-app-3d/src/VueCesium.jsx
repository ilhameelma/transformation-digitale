import React, { useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';

const NAVBAR_H = 96;

const COULEURS = {
  actuel: '#3cd2ff',
  pic: '#ffaa28',
  rue_fermee: '#ff4b4b',
  voie_reservee: '#4bd37b',
};

export default function VueCesium() {
  const [params] = useSearchParams();
  const demande = params.get('scenario');
  const compare = params.get('compare') === '1';
  const scenario = COULEURS[demande] ? demande : 'actuel';

  const { isDecider } = useContext(AuthContext);
  const scenarioAffiche = isDecider ? scenario : 'actuel';
  const couleur = COULEURS[scenarioAffiche] || COULEURS.actuel;

  const navigate = useNavigate();

  const handleRetour = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      // Fallback avec le bon scénario et mode comparaison
      let url = '/simulation';
      if (scenarioAffiche === 'rue_fermee') url = '/rue-fermee';
      else if (scenarioAffiche === 'voie_reservee') url = '/voie-reservee';
      else if (scenarioAffiche === 'pic') url = '/simulation?scenario=pic';

      const separator = url.includes('?') ? '&' : '?';
      navigate(`${url}${separator}compare=${compare ? 1 : 0}`);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0f1115',
      paddingTop: NAVBAR_H + 24,
      paddingBottom: 24,
      paddingLeft: 20,
      paddingRight: 20,
      boxSizing: 'border-box',
    }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%' }}>
        <div style={{
          position: 'relative',
          width: '100%',
          height: `calc(100vh - ${NAVBAR_H + 48}px)`,
          minHeight: 420,
          borderRadius: 12,
          overflow: 'hidden',
          border: `1px solid ${couleur}55`,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          background: '#000',
        }}>

          <div style={{ position: 'absolute', top: 8, right: 200, zIndex: 1000 }}>
            <button
              onClick={handleRetour}
              style={{
                background: 'rgba(51, 51, 51, 0.9)',
                color: '#fff',
                padding: '6px 16px',
                textDecoration: 'none',
                borderRadius: 6,
                fontWeight: 'bold',
                border: '1px solid #555',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                height: 32,
                boxSizing: 'border-box',
                backdropFilter: 'blur(4px)',
                cursor: 'pointer',
              }}
            >
              ← Retour
            </button>
          </div>

          <iframe
            key={scenarioAffiche}
            src={`/test_cesium_final.html?scenario=${scenarioAffiche}`}
            style={{ width: '100%', height: '100%', border: 'none' }}
            title="Vue Cesium 3D"
          />
        </div>
      </div>
    </div>
  );
}