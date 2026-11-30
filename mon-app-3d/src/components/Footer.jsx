import React from 'react';

export default function Footer() {
    return (
        <footer style={{
            background: '#0a0d14',
            borderTop: '1px solid #222',
            padding: '30px 20px',
            textAlign: 'center',
            color: '#8a9bb0',
            fontSize: '14px',
            width: '100%',
            boxSizing: 'border-box'
        }}>
            {/* Ligne 1 : Le nom du projet en bleu */}
            <div style={{ marginBottom: '10px', fontWeight: 'bold', fontSize: '16px', color: '#fff' }}>
                ♊ Rabat Jumeau <span style={{ color: '#3cd2ff' }}>| Jumeau numérique de mobilité urbaine</span>
            </div>

            {/* Ligne 2 : Copyright et infos */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                <span>© {new Date().getFullYear()} Tous droits réservés.</span>
                <span style={{ color: '#444' }}>|</span>
                <a href="#" style={{ color: '#8a9bb0', textDecoration: 'none' }}>Mentions légales</a>
                <span style={{ color: '#444' }}>|</span>
                <span>Données simulées via SUMO</span>
            </div>
        </footer>
    );
}