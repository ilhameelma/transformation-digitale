import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import MiniCarteRabat from '../components/MiniCarteRabat';
import { C } from '../theme';

export default function AccueilPublic() {
    const { isDecider } = useContext(AuthContext);
    const navigate = useNavigate();

    return (
        <main style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 24px', color: '#e6edf5', background: '#0f1115', minHeight: '100vh' }}>

            {/* SECTION HERO */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'center', marginBottom: 60 }}>
                <div>
                    <h1 style={{ fontSize: 48, lineHeight: 1.1, margin: '0 0 20px', fontWeight: 800 }}>
                        Testez une décision de mobilité avant de l'appliquer
                    </h1>
                    <p style={{ fontSize: 18, color: '#8a9bb0', lineHeight: 1.6, marginBottom: 30 }}>
                        Un jumeau numérique de la zone Hassan, à Rabat, pour mesurer l'effet d'un aménagement avant les travaux.
                    </p>
                    <div style={{ display: 'flex', gap: 15 }}>
                        <button
                            onClick={() => navigate('/simulation')}
                            style={{ background: '#3cd2ff', color: '#000', padding: '14px 28px', borderRadius: 8, fontWeight: 'bold', fontSize: 16, border: 'none', cursor: 'pointer' }}
                        >
                            Voir la situation actuelle
                        </button>
                        {!isDecider && (
                            <Link
                                to="/login?mode=register"
                                style={{ background: 'transparent', color: '#3cd2ff', padding: '14px 28px', borderRadius: 8, fontWeight: 'bold', fontSize: 16, border: '1px solid #3cd2ff', textDecoration: 'none' }}
                            >
                                Créer un compte décideur
                            </Link>
                        )}
                    </div>
                </div>

                {/* LA MINI CARTE DE RABAT */}
                <div style={{ height: 350 }}>
                    <MiniCarteRabat onClick={() => navigate('/simulation')} />
                </div>
            </div>

            {/* SECTION EXPLICATION */}
            <section style={{ marginBottom: 60 }}>
                <h2 style={{ fontSize: 32, marginBottom: 20 }}>Comment lire la carte ?</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20 }}>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: 24, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                        <h3 style={{ margin: '0 0 10px', color: '#3cd2ff' }}>🔵 Points lumineux</h3>
                        <p style={{ margin: 0, color: '#8a9bb0' }}>Ce sont les véhicules simulés qui circulent dans la zone.</p>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: 24, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                        <h3 style={{ margin: '0 0 10px', color: '#ff4b4b' }}>🔴 Rues rouges</h3>
                        <p style={{ margin: 0, color: '#8a9bb0' }}>Les rues où le trafic est très congestionné.</p>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: 24, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                        <h3 style={{ margin: '0 0 10px', color: '#4bd37b' }}>🟢 Rues vertes</h3>
                        <p style={{ margin: 0, color: '#8a9bb0' }}>Les rues où la circulation est fluide.</p>
                    </div>
                </div>
            </section>

        </main>
    );
}