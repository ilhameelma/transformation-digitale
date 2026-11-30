import React from 'react';

// Logo « Rabat Jumeau » : deux carrés décalés (le jumeau numérique et son modèle)
// avec un point bleu au croisement (un véhicule). Réutilisable dans toute l'application.
export default function Logo({ taille = 30, sousTitre = false }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, lineHeight: 1 }}>
      <svg width={taille} height={taille} viewBox="0 0 32 32" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="2.5" y="2.5" width="18" height="18" rx="4" stroke="#3cd2ff" strokeWidth="2" />
        <rect x="11.5" y="11.5" width="18" height="18" rx="4" fill="rgba(60,210,255,0.22)" stroke="#3cd2ff" strokeWidth="2" />
        <circle cx="20.5" cy="20.5" r="2.4" fill="#3cd2ff" />
      </svg>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <span style={{ fontSize: Math.round(taille * 0.62), fontWeight: 700, letterSpacing: '-0.3px', color: '#fff' }}>
          Rabat <span style={{ color: '#3cd2ff' }}>Jumeau</span>
        </span>
        {sousTitre && (
          <span style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.4px', color: '#8a9bb0' }}>
            Jumeau numérique de mobilité urbaine
          </span>
        )}
      </span>
    </span>
  );
}
