import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine
} from 'recharts';

const SCENARIOS = [
  { id: 'actuel', label: 'Actuel', hex: '#3cd2ff', kpi: 'kpi_actuel.json' },
  { id: 'pic', label: 'Pic +30%', hex: '#ffaa28', kpi: 'kpi_pic.json' },
  { id: 'rue_fermee', label: 'Rue fermée', hex: '#ff4b4b', kpi: 'kpi_rue_fermee.json' },
  { id: 'voie_reservee', label: 'Voie réservée', hex: '#4bd37b', kpi: 'kpi_voie_reservee.json' },
];

const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all(SCENARIOS.map(async (s) => ({
      id: s.id,
      kpi: await getJson(`/data/${s.kpi}`),
    }))).then((res) => {
      const d = {};
      res.forEach((r) => { d[r.id] = r.kpi; });
      setData(d);
    });
  }, []);

  if (!data) return <div style={{ color: 'white', padding: 50, background: '#0f1115', height: '100vh' }}>Chargement...</div>;

  // --- GRAPHIQUE 1 : VALEURS ABSOLUES (Chiffres bruts) ---
  const barData = [
    {
      name: 'Temps de trajet (s)',
      Actuel: data.actuel?.temps_trajet_moyen_s || 0,
      'Pic +30%': data.pic?.temps_trajet_moyen_s || 0,
      'Rue fermée': data.rue_fermee?.temps_trajet_moyen_s || 0,
      'Voie réservée': data.voie_reservee?.temps_trajet_moyen_s || 0,
    },
    {
      name: 'Vitesse (km/h)',
      Actuel: data.actuel?.vitesse_moyenne_kmh || 0,
      'Pic +30%': data.pic?.vitesse_moyenne_kmh || 0,
      'Rue fermée': data.rue_fermee?.vitesse_moyenne_kmh || 0,
      'Voie réservée': data.voie_reservee?.vitesse_moyenne_kmh || 0,
    },
    {
      name: 'Congestion (%)',
      Actuel: (data.actuel?.congestion_moyenne || 0) * 100,
      'Pic +30%': (data.pic?.congestion_moyenne || 0) * 100,
      'Rue fermée': (data.rue_fermee?.congestion_moyenne || 0) * 100,
      'Voie réservée': (data.voie_reservee?.congestion_moyenne || 0) * 100,
    },
    {
      name: 'CO2 total (kg)',
      Actuel: (data.actuel?.co2_total_g || 0) / 1000,
      'Pic +30%': (data.pic?.co2_total_g || 0) / 1000,
      'Rue fermée': (data.rue_fermee?.co2_total_g || 0) / 1000,
      'Voie réservée': (data.voie_reservee?.co2_total_g || 0) / 1000,
    }
  ];

  // --- GRAPHIQUE 2 : ÉCARTS VS ACTUEL (Gains et Pertes en %) ---
  const calculEcart = (valeurScenario, valeurActuel) => {
    if (!valeurActuel || valeurActuel === 0) return 0;
    return ((valeurScenario - valeurActuel) / valeurActuel) * 100;
  };

  const ecartData = [
    {
      name: 'Temps',
      'Pic +30%': -calculEcart(data.pic?.temps_trajet_moyen_s, data.actuel?.temps_trajet_moyen_s),
      'Rue fermée': -calculEcart(data.rue_fermee?.temps_trajet_moyen_s, data.actuel?.temps_trajet_moyen_s),
      'Voie réservée': -calculEcart(data.voie_reservee?.temps_trajet_moyen_s, data.actuel?.temps_trajet_moyen_s),
    },
    {
      name: 'Vitesse',
      'Pic +30%': calculEcart(data.pic?.vitesse_moyenne_kmh, data.actuel?.vitesse_moyenne_kmh),
      'Rue fermée': calculEcart(data.rue_fermee?.vitesse_moyenne_kmh, data.actuel?.vitesse_moyenne_kmh),
      'Voie réservée': calculEcart(data.voie_reservee?.vitesse_moyenne_kmh, data.actuel?.vitesse_moyenne_kmh),
    },
    {
      name: 'Congestion',
      'Pic +30%': -calculEcart(data.pic?.congestion_moyenne, data.actuel?.congestion_moyenne),
      'Rue fermée': -calculEcart(data.rue_fermee?.congestion_moyenne, data.actuel?.congestion_moyenne),
      'Voie réservée': -calculEcart(data.voie_reservee?.congestion_moyenne, data.actuel?.congestion_moyenne),
    },
    {
      name: 'CO2',
      'Pic +30%': -calculEcart(data.pic?.co2_total_g, data.actuel?.co2_total_g),
      'Rue fermée': -calculEcart(data.rue_fermee?.co2_total_g, data.actuel?.co2_total_g),
      'Voie réservée': -calculEcart(data.voie_reservee?.co2_total_g, data.actuel?.co2_total_g),
    }
  ];

  // Style commun pour les titres
  const titleStyle = { color: '#3cd2ff', fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' };

  return (
    <div style={{ background: '#0f1115', minHeight: '100vh', padding: '40px', color: 'white', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* Titre Principal en Bleu */}
        <h1 style={{
          fontSize: '36px',
          marginBottom: '40px',
          textAlign: 'center',
          color: '#3cd2ff',
          textShadow: '0 0 20px rgba(60, 210, 255, 0.4)'
        }}>
          Tableau de Bord Analytique
        </h1>

        {/* GRAPHIQUE 1 : BARRES MULTIPLES */}
        <div style={{ background: 'rgba(20, 25, 35, 0.8)', padding: '20px', borderRadius: '12px', marginBottom: '40px', border: '1px solid #333' }}>
          <h2 style={titleStyle}>Valeurs absolues des KPI</h2>
          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer>
              <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="name" stroke="#aaa" />
                <YAxis stroke="#aaa" />
                <Tooltip contentStyle={{ backgroundColor: '#1a1f2b', border: '1px solid #444', borderRadius: '8px' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="Actuel" fill="#3cd2ff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Pic +30%" fill="#ffaa28" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Rue fermée" fill="#ff4b4b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Voie réservée" fill="#4bd37b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRAPHIQUE 2 : ÉCARTS VS ACTUEL */}
        <div style={{ background: 'rgba(20, 25, 35, 0.8)', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <h2 style={titleStyle}>Impact réel : Gains et Pertes vs Situation Actuelle</h2>
          <p style={{ color: '#8a9bb0', fontSize: '14px', marginBottom: '20px' }}>
            Les barres vers le haut (positives) indiquent une <b>amélioration</b>. Les barres vers le bas (négatives) indiquent une <b>dégradation</b>.
          </p>
          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer>
              <BarChart
                data={ecartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="name" stroke="#aaa" />
                <YAxis stroke="#aaa" tickFormatter={(val) => `${val}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1f2b', border: '1px solid #444', borderRadius: '8px' }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  formatter={(value) => [`${value.toFixed(1)}%`, 'Impact']}
                />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <ReferenceLine y={0} stroke="#fff" strokeWidth={1} />

                <Bar dataKey="Pic +30%" fill="#ffaa28" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Rue fermée" fill="#ff4b4b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Voie réservée" fill="#4bd37b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ textAlign: 'center', color: '#8a9bb0', fontSize: '13px', marginTop: '15px', backgroundColor: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '8px' }}>
            <b>Exemple :</b> Si la barre "Rue fermée" est vers le haut pour le Temps, cela signifie que le temps de trajet a diminué (c'est une bonne nouvelle). Si elle est vers le bas, le temps a augmenté (mauvaise nouvelle).
          </div>
        </div>

      </div>
    </div>
  );
}