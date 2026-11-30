import React from 'react';
import { Link } from 'react-router-dom';

// Barre des scénarios, identique à celle de la page principale.
// À utiliser dans la barre d'outils de chaque page de scénario, à la place du libellé « SCÉNARIO : ... ».
//
//   <ScenarioNav current="rue_fermee" showSimBadge />
//
// Props :
//   current       scénario affiché sur la page : 'actuel' | 'pic' | 'rue_fermee' | 'voie_reservee'
//   mainPath      adresse de la page principale (défaut '/simulation')
//   showSimBadge  affiche « Données simulées (SUMO) » (à garder sur les pages sans en-tête)
//   onSelect      page principale uniquement : choix de 'actuel' / 'pic' sans changer de page

const NAV = [
  { id: 'actuel', label: 'Situation actuelle', hex: '#3cd2ff' },
  { id: 'pic', label: 'Pic de trafic +30 %', hex: '#ffaa28' },
  { id: 'rue_fermee', label: 'Rue Fermée', hex: '#ff4b4b', path: '/rue-fermee' },
  { id: 'voie_reservee', label: 'Voie Réservée', hex: '#4bd37b', path: '/voie-reservee' }
];

const COLOR_NEUTRAL = '#8a9bb0';

const chipStyle = (active, hex) => ({
  background: active ? hex : 'transparent',
  color: active ? '#000' : '#fff',
  border: `1px solid ${hex}`,
  padding: '8px 16px',
  borderRadius: 20,
  fontWeight: 'bold',
  fontSize: 13,
  cursor: active ? 'default' : 'pointer',
  textDecoration: 'none',
  transition: 'all 0.2s ease'
});

export default function ScenarioNav({ current, mainPath = '/simulation', showSimBadge = false, onSelect }) {
  return (
    <>
      <span style={{ color: COLOR_NEUTRAL, fontSize: 13, fontWeight: 'bold', letterSpacing: 1 }}>SCÉNARIOS :</span>

      {NAV.map((s) => {
        const active = s.id === current;
        const style = chipStyle(active, s.hex);

        if (active) {
          return <span key={s.id} aria-current="page" style={style}>{s.label}</span>;
        }
        if (s.path) {
          // scénario qui a sa propre page ; la flèche indique un changement de page depuis la vue principale
          return <Link key={s.id} to={s.path} style={style}>{s.label}{onSelect ? ' ↗' : ''}</Link>;
        }
        if (onSelect) {
          return <button key={s.id} onClick={() => onSelect(s.id)} style={style}>{s.label}</button>;
        }
        return <Link key={s.id} to={`${mainPath}?scenario=${s.id}`} style={style}>{s.label}</Link>;
      })}

      {showSimBadge && (
        <span style={{ color: COLOR_NEUTRAL, fontSize: 12, border: '1px dashed #444', borderRadius: 20, padding: '6px 12px' }}>
          Données simulées (SUMO)
        </span>
      )}
    </>
  );
}
