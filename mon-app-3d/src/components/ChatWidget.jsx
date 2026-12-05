import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom'; // <-- IMPORT
import { ScenarioContext } from '../context/ScenarioContext';

export default function ChatWidget() {
    const { setScenarioActif, setRueFermee } = useContext(ScenarioContext);
    const navigate = useNavigate(); // <-- AJOUT
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', text: 'Bonjour ! Je suis l\'assistant du jumeau numérique. Posez-moi une question sur les scénarios ou les KPI.' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const envoyer = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const question = input.trim();
        setMessages((prev) => [...prev, { role: 'user', text: question }]);
        setInput('');
        setLoading(true);

        try {
            const response = await fetch('http://localhost:8000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question }),
            });
            const data = await response.json();
            setMessages((prev) => [...prev, { role: 'assistant', text: data.reponse || data.error || 'Pas de réponse.' }]);

            if (data.street_id) {
                setRueFermee({ id: data.street_id, statut: data.statut || 'running' });
                setScenarioActif('rue_fermee');
                navigate(`/rue-fermee?street_id=${data.street_id}`); // <-- REDIRECTION
            }
        } catch (err) {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'Erreur : le modèle n\'est pas disponible.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed', bottom: 24, right: 24, width: 60, height: 60, borderRadius: '50%',
                    background: '#3cd2ff', color: '#000', border: 'none', fontSize: 28, cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(60, 210, 255, 0.5)', zIndex: 9999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 0.2s',
                }}
                onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
                onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
                {isOpen ? '✕' : '💬'}
            </button>

            {isOpen && (
                <div
                    style={{
                        position: 'fixed', bottom: 100, right: 24, width: 400, height: 550,
                        background: '#161a22', border: '1px solid #3cd2ff', borderRadius: 16,
                        boxShadow: '0 10px 40px rgba(0,0,0,0.5)', zIndex: 9999,
                        display: 'flex', flexDirection: 'column', overflow: 'hidden',
                    }}
                >
                    <div style={{ padding: 16, borderBottom: '1px solid #333', background: '#0f1115' }}>
                        <h3 style={{ margin: 0, color: '#3cd2ff', fontSize: 16 }}>💬 Assistant du jumeau numérique</h3>
                        <p style={{ margin: '4px 0 0', color: '#8a9bb0', fontSize: 12 }}>Données simulées (SUMO)</p>
                    </div>

                    <div style={{ flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {messages.map((m, i) => (
                            <div key={i} style={{
                                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                                background: m.role === 'user' ? '#3cd2ff' : 'rgba(255,255,255,0.05)',
                                color: m.role === 'user' ? '#000' : '#fff',
                                padding: '10px 14px', borderRadius: 12, maxWidth: '85%', fontSize: 13, lineHeight: 1.5,
                            }}>
                                {m.text}
                            </div>
                        ))}
                        {loading && <div style={{ color: '#8a9bb0', fontStyle: 'italic' }}>L'assistant réfléchit...</div>}
                    </div>

                    <form onSubmit={envoyer} style={{ padding: 12, borderTop: '1px solid #333', display: 'flex', gap: 8 }}>
                        <input
                            type="text" value={input} onChange={(e) => setInput(e.target.value)}
                            placeholder="Posez votre question..."
                            style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid #333', background: '#0f1115', color: '#fff', fontSize: 13 }}
                        />
                        <button type="submit" disabled={loading} style={{
                            padding: '10px 16px', borderRadius: 8, border: 'none', background: '#3cd2ff',
                            color: '#000', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 13,
                        }}>
                            Envoyer
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}