import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

// Chaque scénario ouvre la page déjà dessinée pour lui (App.jsx, AppRueFermee, AppVoieReservee)
const SCENARIOS = [
  { id: 'actuel', label: 'Situation actuelle', color: '#3cd2ff', icon: '📊', desc: 'Référence de base' },
  { id: 'pic', label: 'Pic de trafic +30%', color: '#ffaa28', icon: '📈', desc: 'Simule une augmentation soudaine.', to: '/simulation?scenario=pic&compare=1' },
  { id: 'rue_fermee', label: 'Rue fermée', color: '#ff4b4b', icon: '🚧', desc: 'Ferme une avenue principale.', to: '/rue-fermee' },
  { id: 'voie_reservee', label: 'Voie réservée aux bus', color: '#4bd37b', icon: '🚌', desc: 'Ajoute une voie de bus dédiée.', to: '/voie-reservee' },
];

const getJson = (url, fallback) => fetch(url).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);

export default function Decideur() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [kpiData, setKpiData] = useState({});

  // KPI pour les aperçus et la vue d'ensemble
  useEffect(() => {
    Promise.all(SCENARIOS.map((s) => getJson(`/data/kpi_${s.id}.json`, null))).then((results) => {
      const data = {};
      SCENARIOS.forEach((s, i) => { if (results[i]) data[s.id] = results[i]; });
      setKpiData(data);
    });
  }, []);

  const kpiCard = (label, value, unit, color) => (
    <div style={{ background: 'rgba(255,255,255,0.03)', padding: 15, borderRadius: 8, border: '1px solid #333', textAlign: 'center' }}>
      <div style={{ fontSize: 12, color: '#8a9bb0', marginBottom: 5 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 'bold', color: color || '#fff' }}>{value} <span style={{ fontSize: 12, color: '#8a9bb0' }}>{unit}</span></div>
    </div>
  );

  const prenom = user?.name || user?.email?.split('@')[0];

  return (
    <div style={{ minHeight: '100vh', background: '#0f1115', color: 'white', paddingBottom: 60 }}>

      {/* 1. HERO COURT */}
      <section style={{ padding: '60px 20px 40px', textAlign: 'center', background: 'linear-gradient(to bottom, #161a22, #0f1115)' }}>
        <h1 style={{ fontSize: 42, fontWeight: 800, margin: '0 0 10px' }}>Espace Décideur</h1>
        <p style={{ fontSize: 18, color: '#8a9bb0', maxWidth: 700, margin: '0 auto' }}>
          Bonjour {prenom} ! Explorez les scénarios et comparez-les à la situation actuelle.
        </p>
      </section>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 20px' }}>

        {/* 2. SCÉNARIOS */}
        <section style={{ marginBottom: 60 }}>
          <h2 style={{ fontSize: 28, marginBottom: 30, textAlign: 'center' }}>Choisissez un scénario à comparer</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 20, alignItems: 'stretch' }}>

            {/* GAUCHE : référence */}
            <div style={{ background: 'rgba(60, 210, 255, 0.05)', border: '1px solid #3cd2ff55', borderRadius: 16, padding: 30, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24 }}>
              <div>
                <div style={{ fontSize: 40, marginBottom: 15 }}>📊</div>
                <h3 style={{ fontSize: 22, color: '#3cd2ff', margin: '0 0 10px' }}>Situation actuelle</h3>
                <p style={{ color: '#cfd8e3', fontSize: 14, margin: 0 }}>La référence fixe pour toutes les comparaisons.</p>
              </div>

              {kpiData['actuel'] && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {kpiCard('Temps trajet', kpiData['actuel'].temps_trajet_moyen_s?.toFixed(0), 's')}
                  {kpiCard('Vitesse', kpiData['actuel'].vitesse_moyenne_kmh?.toFixed(1), 'km/h')}
                  {kpiCard('Congestion', (kpiData['actuel'].congestion_moyenne * 100).toFixed(0), '%', '#ff4b4b')}
                  {kpiCard('CO₂', (kpiData['actuel'].co2_total_g * 0.001).toFixed(0), 'kg')}
                </div>
              )}
            </div>

            {/* DROITE : les 3 scénarios */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {SCENARIOS.filter((s) => s.id !== 'actuel').map((s) => (
                <div key={s.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #333', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 15, marginBottom: 15 }}>
                    <div style={{ fontSize: 30 }}>{s.icon}</div>
                    <div>
                      <h3 style={{ fontSize: 18, color: s.color, margin: 0 }}>{s.label}</h3>
                      <p style={{ color: '#8a9bb0', fontSize: 13, margin: '5px 0 0' }}>{s.desc}</p>
                    </div>
                  </div>

                  {kpiData[s.id] && kpiData['actuel'] && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#cfd8e3', marginBottom: 15, borderTop: '1px solid #333', paddingTop: 10 }}>
                      <span>Aperçu :</span>
                      <span style={{ color: s.color, fontWeight: 'bold' }}>
                        Temps : {((kpiData[s.id].temps_trajet_moyen_s - kpiData['actuel'].temps_trajet_moyen_s) / kpiData['actuel'].temps_trajet_moyen_s * 100).toFixed(1)}%
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => navigate(s.to)}
                    style={{ width: '100%', background: s.color, color: '#000', border: 'none', padding: '10px', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer', fontSize: 14 }}
                  >
                    Lancer la comparaison
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. VUE D'ENSEMBLE */}
        <section style={{ marginBottom: 60 }}>
          <h2 style={{ fontSize: 28, marginBottom: 30, textAlign: 'center' }}>Vue d'ensemble des scénarios</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 30 }}>
            {[
              { titre: 'Temps de trajet moyen (s)', key: 'temps_trajet_moyen_s', facteur: 1, unite: ' s' },
              { titre: 'Congestion moyenne (%)', key: 'congestion_moyenne', facteur: 100, unite: ' %' },
            ].map((m) => {
              const max = Math.max(...SCENARIOS.map((x) => (kpiData[x.id]?.[m.key] || 0) * m.facteur));
              return (
                <div key={m.key} style={{ background: '#161a22', padding: 20, borderRadius: 12, border: '1px solid #333' }}>
                  <h3 style={{ fontSize: 18, marginBottom: 15 }}>{m.titre}</h3>
                  {SCENARIOS.map((s) => {
                    if (!kpiData[s.id]) return null;
                    const val = kpiData[s.id][m.key] * m.facteur;
                    return (
                      <div key={s.id} style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3 }}>
                          <span style={{ color: s.color }}>{s.label}</span>
                          <span style={{ fontWeight: 'bold' }}>{val.toFixed(0)}{m.unite}</span>
                        </div>
                        <div style={{ height: 8, background: '#333', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ width: `${max ? (val / max) * 100 : 0}%`, height: '100%', background: s.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. À PROPOS */}
        <section style={{ padding: '80px 20px', background: '#161a22', borderRadius: 16, marginTop: 40 }}>
          <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 50, alignItems: 'center' }}>
            <div style={{ flex: '1 1 400px' }}>
              <h2 style={{ fontSize: 36, color: '#fff', marginBottom: 20 }}>
                À propos de la <span style={{ color: '#3cd2ff' }}>Zone Hassan</span>
              </h2>
              <p style={{ color: '#8a9bb0', fontSize: 18, lineHeight: 1.6, marginBottom: 30 }}>
                Le jumeau numérique se concentre sur le quartier Hassan, à Rabat, pour analyser les flux de mobilité.
              </p>
            </div>
            <div style={{ flex: '1 1 400px', height: 300, borderRadius: 16, overflow: 'hidden', border: '1px solid #333' }}>
              <iframe
                title="Carte OpenStreetMap du quartier Hassan"
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-6.855%2C34.010%2C-6.825%2C34.030&layer=mapnik&marker=34.0209%2C-6.8416"
                style={{ border: 'none', filter: 'grayscale(100%) contrast(1.1) brightness(0.9)' }}
              />
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}