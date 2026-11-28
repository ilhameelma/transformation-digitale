import React, { useState, useEffect, useMemo, useRef } from 'react';
import { GeoJsonLayer, ScatterplotLayer } from '@deck.gl/layers';
import { TripsLayer } from '@deck.gl/geo-layers';
import { Link, useSearchParams } from 'react-router-dom';
import ComparePage, { Section, Ligne, fetchJson, prepareTrips, COLOR_NEUTRAL, COLOR_BAD, COLOR_GOOD } from './ComparePage.jsx';

// URL de l'API du chatbot (service chat-api). Peut être changée au build : VITE_API_URL=...
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const BASE = { id: 'actuel_ref', label: 'Situation actuelle', hex: '#3cd2ff' };
const SIM = { id: 'rue_fermee', label: 'Rue fermée', hex: '#ff4b4b' };

const POLL_MS = 3000;                 // la vue interroge l'état toutes les 3 s
const ATTENTE_DEMARRAGE_MS = 30000;   // "missing" toléré 30 s après le lancement (le DAG n'a pas encore écrit "running")
const SEUIL_FIABLE_PCT = 2;           // même règle que le chatbot (règle 13)

const SUGGESTIONS = [
  "Et si l'avenue Moulay Youssef est fermée ?",
  'Pourquoi les bus attendent autant ?',
];

// ---------- géométrie ----------
const flatCoords = (c) => (typeof c[0] === 'number' ? [c] : c.flatMap(flatCoords));
const pointsOf = (fc) =>
  fc && fc.features ? fc.features.flatMap((f) => (f.geometry ? flatCoords(f.geometry.coordinates) : [])) : [];
const estTransversale = (f) => !!(f.properties && f.properties.type === 'transversale');
const avenueFeatures = (fc) => fc.features.filter((f) => !estTransversale(f));

// ---------- état affiché à l'utilisateur ----------
function texteEtat(rue) {
  if (!rue) return null;
  switch (rue.statut) {
    case 'running':
      return `Calcul en cours${rue.etape ? ` (étape : ${rue.etape})` : ''}. Compte environ une minute.`;
    case 'failed':
      return `Le calcul a échoué${rue.erreur ? ` : ${rue.erreur}` : '.'}`;
    case 'missing':
      return "Ce scénario n'est pas encore calculé.";
    case 'ready':
      return 'Scénario prêt.';
    default:
      return null;
  }
}

// ---------- panneau de chat ----------
function ChatPanel({ messages, chargement, onSend, rue, ouvert, setOuvert }) {
  const [saisie, setSaisie] = useState('');
  const finRef = useRef(null);

  useEffect(() => {
    if (finRef.current) finRef.current.scrollIntoView({ block: 'end' });
  }, [messages.length, chargement, ouvert]);

  const soumettre = () => {
    if (!saisie.trim() || chargement) return;
    onSend(saisie);
    setSaisie('');
  };

  if (!ouvert) {
    return (
      <button
        onClick={() => setOuvert(true)}
        style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 2000, background: '#3cd2ff', color: '#000', border: 'none', borderRadius: 24, padding: '12px 20px', fontWeight: 'bold', fontSize: 14, cursor: 'pointer' }}
      >
        Poser une question
      </button>
    );
  }

  const etat = texteEtat(rue);
  const bulle = (m) => {
    if (m.role === 'user') return { alignSelf: 'flex-end', background: '#1b3a4b', border: '1px solid #2b5a73' };
    if (m.role === 'erreur') return { alignSelf: 'flex-start', background: 'rgba(255,75,75,0.12)', border: `1px solid ${COLOR_BAD}` };
    return { alignSelf: 'flex-start', background: '#161a22', border: '1px solid #333' };
  };

  return (
    <div
      style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 2000, width: 380, maxWidth: 'calc(100vw - 32px)', height: '70vh', maxHeight: 620, display: 'flex', flexDirection: 'column', textAlign: 'left', background: 'rgba(10, 15, 25, 0.97)', border: '1px solid #3cd2ff55', borderRadius: 14, boxShadow: '0 12px 40px rgba(0,0,0,0.6)', color: 'white' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #333' }}>
        <div>
          <div style={{ fontWeight: 'bold', fontSize: 14 }}>Assistant du jumeau numérique</div>
          <div style={{ color: COLOR_NEUTRAL, fontSize: 11 }}>Données simulées (SUMO)</div>
        </div>
        <button onClick={() => setOuvert(false)} aria-label="Réduire le chat" style={{ background: 'transparent', color: COLOR_NEUTRAL, border: '1px solid #444', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}>
          Réduire
        </button>
      </div>

      {etat && (
        <div style={{ padding: '8px 14px', fontSize: 12, borderBottom: '1px solid #222', color: rue.statut === 'failed' ? COLOR_BAD : rue.statut === 'ready' ? COLOR_GOOD : '#ffb347' }}>
          <b>{rue.street_id}</b> : {etat}
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {messages.length === 0 && (
          <div style={{ color: COLOR_NEUTRAL, fontSize: 13, lineHeight: 1.5 }}>
            Demande l'effet de la fermeture d'une rue, ou une explication sur les hypothèses et les limites.
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => onSend(s)} disabled={chargement}
                  style={{ textAlign: 'left', background: '#161a22', color: '#cfd8e3', border: '1px solid #3cd2ff55', borderRadius: 10, padding: '8px 12px', cursor: 'pointer', fontSize: 13 }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ ...bulle(m), maxWidth: '92%', borderRadius: 12, padding: '8px 12px', fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {m.content}
            {m.suspects && m.suspects.length > 0 && (
              <div style={{ marginTop: 6, fontSize: 11, color: '#ffb347' }}>
                Attention : ces nombres ne figurent pas dans les résultats des outils : {m.suspects.join(', ')}
              </div>
            )}
          </div>
        ))}
        {chargement && <div style={{ color: COLOR_NEUTRAL, fontSize: 12 }}>Le chatbot cherche la réponse (jusqu'à 40 s)...</div>}
        <div ref={finRef} />
      </div>

      <div style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #333' }}>
        <input
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') soumettre(); }}
          maxLength={500}
          placeholder="Ex. : et si la rue Souika est fermée ?"
          aria-label="Ta question"
          style={{ flex: 1, background: '#0f1115', color: 'white', border: '1px solid #444', borderRadius: 10, padding: '8px 12px', fontSize: 13 }}
        />
        <button onClick={soumettre} disabled={chargement || !saisie.trim()}
          style={{ background: chargement || !saisie.trim() ? '#2a3140' : '#3cd2ff', color: chargement || !saisie.trim() ? '#777' : '#000', border: 'none', borderRadius: 10, padding: '8px 14px', fontWeight: 'bold', cursor: 'pointer' }}>
          Envoyer
        </button>
      </div>
    </div>
  );
}

// ---------- page ----------
export default function AppChat() {
  const [messages, setMessages] = useState([]);
  const [chargement, setChargement] = useState(false);
  const [rue, setRue] = useState(null);       // { street_id, statut, etape, erreur, since }
  const [base, setBase] = useState(null);     // situation actuelle, chargée une seule fois
  const [data, setData] = useState(null);     // fichiers de la rue choisie
  const [chatOuvert, setChatOuvert] = useState(true);

  // fond sombre pleine largeur : on neutralise la règle #root de index.css (1126 px, bordures)
  useEffect(() => {
    const root = document.getElementById('root');
    const avant = {
      fond: document.body.style.background,
      largeur: root ? root.style.width : '',
      bord: root ? root.style.borderInline : '',
    };
    document.body.style.background = '#0f1115';
    if (root) { root.style.width = '100%'; root.style.borderInline = 'none'; }
    return () => {
      document.body.style.background = avant.fond;
      if (root) { root.style.width = avant.largeur; root.style.borderInline = avant.bord; }
    };
  }, []);

  // /chat?rue=<street_id> : ouvre directement le scénario d'une rue, sans passer par le chatbot
  const [params] = useSearchParams();
  const rueParam = params.get('rue');
  useEffect(() => {
    if (!rueParam) return undefined;
    let annule = false;
    fetch(`${API}/scenario/${encodeURIComponent(rueParam)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s && !annule) setRue({ street_id: s.street_id, statut: s.statut, etape: s.etape, erreur: s.erreur, since: Date.now() });
      })
      .catch(() => {});
    return () => { annule = true; };
  }, [rueParam]);

  // situation actuelle + bâtiments : une seule fois
  useEffect(() => {
    Promise.all([
      fetchJson('/data/buildings.geojson', null),
      fetchJson('/data/trajectories_actuel_ref.json', []),
      fetchJson('/data/kpi_actuel_ref.json', null),
    ]).then(([buildings, tA, kA]) => setBase({ buildings, tA: prepareTrips(tA), kA }));
  }, []);

  // envoi d'une question au chatbot
  const envoyer = async (texte) => {
    const q = texte.trim().slice(0, 500);
    if (!q || chargement) return;
    const historique = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    while (historique.length && historique[0].role !== 'user') historique.shift();

    setMessages((m) => [...m, { role: 'user', content: q }]);
    setChargement(true);
    try {
      const r = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, historique }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        if (r.status === 503) throw new Error(typeof d.detail === 'string' ? d.detail : 'Le modèle de langage est indisponible.');
        if (r.status === 422) throw new Error('Question refusée (vide ou trop longue).');
        throw new Error(`Erreur ${r.status} de l'API.`);
      }
      const d = await r.json();
      setMessages((m) => [...m, { role: 'assistant', content: d.reponse, suspects: d.suspects || [] }]);
      if (d.street_id) {
        setRue((cur) =>
          cur && cur.street_id === d.street_id && cur.statut === d.statut
            ? cur
            : { street_id: d.street_id, statut: d.statut, since: Date.now() });
      }
    } catch (e) {
      const msg = e.message === 'Failed to fetch'
        ? "API injoignable. Vérifie que le service chat-api tourne sur le port 8000."
        : e.message;
      setMessages((m) => [...m, { role: 'erreur', content: msg }]);
    } finally {
      setChargement(false);
    }
  };

  // suivi de l'état toutes les 3 s tant que le calcul est en cours
  const rueId = rue && rue.street_id;
  const rueStatut = rue && rue.statut;
  const rueSince = rue && rue.since;
  useEffect(() => {
    if (!rueId || rueStatut !== 'running') return undefined;
    const timer = setInterval(async () => {
      try {
        const r = await fetch(`${API}/scenario/${encodeURIComponent(rueId)}`);
        if (!r.ok) return;
        const s = await r.json();
        setRue((cur) => {
          if (!cur || cur.street_id !== rueId) return cur;
          // juste après le lancement, l'état peut rester "missing" 1 à 2 s : on attend
          if (s.statut === 'missing') {
            return Date.now() - rueSince > ATTENTE_DEMARRAGE_MS
              ? { ...cur, statut: 'failed', erreur: "le calcul n'a pas démarré (Airflow est-il lancé ?)" }
              : cur;
          }
          return { ...cur, statut: s.statut, etape: s.etape, erreur: s.erreur };
        });
      } catch {
        /* réseau coupé un instant : on réessaie au prochain tour */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [rueId, rueStatut, rueSince]);

  // chargement des fichiers de la rue quand elle est prête
  useEffect(() => {
    if (!rueId || rueStatut !== 'ready') return undefined;
    let annule = false;
    const dossier = `/data/scenarios/${rueId}`;
    const v = `?t=${Date.now()}`;   // évite un fichier mis en cache après un recalcul
    Promise.all([
      fetchJson(`${dossier}/trajectories_rue_fermee.json${v}`, []),
      fetchJson(`${dossier}/kpi_rue_fermee.json${v}`, null),
      fetchJson(`${dossier}/closed_edges.geojson${v}`, null),
      fetchJson(`${dossier}/meta.json${v}`, null),
    ]).then(([tF, kF, closure, meta]) => {
      if (!annule) setData({ street_id: rueId, tF: prepareTrips(tF), kF, closure, meta });
    });
    return () => { annule = true; };
  }, [rueId, rueStatut]);

  const pret = !!(base && data && rue && data.street_id === rue.street_id);

  // calculs dérivés (hooks avant tout return)
  const closure = pret ? data.closure : null;
  const center = useMemo(() => {
    const pts = pointsOf(closure && { features: avenueFeatures(closure) });
    if (!pts.length) return null;
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  }, [closure]);

  const extremites = useMemo(() => {
    const pts = pointsOf(closure && { features: avenueFeatures(closure) });
    if (pts.length < 2) return [];
    let best = [pts[0], pts[1]];
    let max = -1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2;
        if (d > max) { max = d; best = [pts[i], pts[j]]; }
      }
    }
    return best;
  }, [closure]);

  const concernees = useMemo(
    () => new Set(((pret && data.meta && data.meta.impact && data.meta.impact.ids_concernees) || []).map(String)),
    [pret, data]
  );

  const chat = (
    <ChatPanel messages={messages} chargement={chargement} onSend={envoyer} rue={rue}
      ouvert={chatOuvert} setOuvert={setChatOuvert} />
  );

  // ---------- écran d'accueil (aucune rue prête) ----------
  if (!pret) {
    const etat = texteEtat(rue);
    return (
      <div style={{ minHeight: '100vh', background: '#0f1115', color: 'white', padding: '30px 40px', boxSizing: 'border-box', textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 26, color: '#fff' }}>Jumeau numérique : et si on fermait cette rue ?</h1>
          <Link to="/" style={{ background: '#333', color: '#fff', padding: '10px 20px', textDecoration: 'none', borderRadius: 6, fontWeight: 'bold', border: '1px solid #555' }}>
            ← Vue principale
          </Link>
        </div>
        <p style={{ color: COLOR_NEUTRAL, fontSize: 14, maxWidth: 640, lineHeight: 1.6 }}>
          Écris le nom d'une rue dans le chat. Si son scénario existe déjà, la comparaison s'affiche ici. Sinon, le calcul est lancé et la page se met à jour toute seule. Données de trafic simulées (SUMO), pas observées.
        </p>
        {!base && <p style={{ color: COLOR_NEUTRAL }}>Chargement de la situation actuelle...</p>}
        {etat && rue.statut !== 'ready' && (
          <p style={{ fontSize: 15, color: rue.statut === 'failed' ? COLOR_BAD : '#ffb347' }}>
            <b>{rue.street_id}</b> : {etat}
          </p>
        )}
        {rue && rue.statut === 'ready' && <p style={{ color: COLOR_GOOD }}>Chargement des fichiers de {rue.street_id}...</p>}
        {chat}
      </div>
    );
  }

  // ---------- comparaison ----------
  const { kA, tA, buildings } = base;
  const { kF, tF, meta } = data;
  const impact = (meta && meta.impact) || null;
  const nomRue = (meta && meta.street_name) || data.street_id;

  const ecartTrajets = kA && kF && kA.trajets_termines
    ? (100 * Math.abs(kA.trajets_termines - kF.trajets_termines)) / kA.trajets_termines
    : null;
  const fiable = ecartTrajets !== null && ecartTrajets <= SEUIL_FIABLE_PCT;
  const aTransv = closure && closure.features.some(estTransversale);

  const makeLayers = (isSim, time) => {
    const layers = [];
    if (closure) {
      layers.push(new GeoJsonLayer({
        id: 'closure', data: closure, stroked: true, filled: false,
        getLineColor: (f) => (isSim ? (estTransversale(f) ? [255, 90, 170, 255] : [255, 40, 40, 255]) : [255, 215, 0, 160]),
        lineWidthUnits: 'meters',
        getLineWidth: (f) => (isSim ? (estTransversale(f) ? 5 : 7) : 3),
        lineWidthMinPixels: isSim ? 5 : 2,
        parameters: { depthCompare: 'always' },
        updateTriggers: { getLineColor: [isSim], getLineWidth: [isSim], lineWidthMinPixels: [isSim] },
      }));
      if (isSim) {
        layers.push(new ScatterplotLayer({
          id: 'closure-ends', data: extremites, getPosition: (d) => d, getFillColor: [255, 40, 40],
          getLineColor: [255, 255, 255], stroked: true, lineWidthMinPixels: 2,
          radiusUnits: 'pixels', getRadius: 8, parameters: { depthCompare: 'always' },
        }));
      }
    }
    layers.push(new TripsLayer({
      id: 'cars', data: isSim ? tF : tA, getPath: (d) => d.path, getTimestamps: (d) => d.timestamps,
      getColor: (d) => (concernees.has(d.id) ? [255, 159, 67] : [60, 210, 255]),
      widthUnits: 'meters', getWidth: (d) => (concernees.has(d.id) ? 2.6 : 1.8), widthMinPixels: 3, rounded: true,
      trailLength: 60, currentTime: time,
    }));
    return layers;
  };

  const legend = (
    <>
      <span><span style={{ color: '#3cd2ff' }}>●</span> Voitures</span>
      <span><span style={{ color: '#ff9f43' }}>●</span> Voitures qui passaient par la rue ({concernees.size})</span>
      <span><span style={{ color: '#ff2828' }}>━</span> Rue fermée (jaune = ouverte, à gauche)</span>
      {aTransv && <span><span style={{ color: '#ff5aaa' }}>━</span> Transversales fermées aux carrefours</span>}
    </>
  );

  const carte = { background: 'rgba(10, 15, 25, 0.85)', border: '1px solid #333', borderRadius: 12, padding: 14, fontSize: 13, lineHeight: 1.6 };
  const extra = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 12 }}>
      {impact && (
        <Section titre="Voitures de la rue (tirage 1)" cols={['Actuel', 'Rue fermée']}
          note={`${impact.voitures_concernees} voitures passent par la rue : ${impact.deviees} déviées, ${impact.sans_itineraire} sans itinéraire possible (retirées de la comparaison). Durée comparée sur les ${impact.comparables} voitures terminées dans les deux cas.`}>
          <Ligne label="Durée moyenne" a={impact.duree_moyenne_actuel_s} b={impact.duree_moyenne_rue_fermee_s} unite=" s" />
        </Section>
      )}
      <div style={carte}>
        <div style={{ color: '#3cd2ff', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 6 }}>Fiabilité</div>
        <div>
          Résultat indicatif : un seul tirage (graine 1).
        </div>
        {ecartTrajets !== null && (
          <div style={{ color: fiable ? COLOR_GOOD : '#ffb347', marginTop: 4 }}>
            Trajets terminés : {kF.trajets_termines} contre {kA.trajets_termines} ({ecartTrajets.toFixed(1).replace('.', ',')} % d'écart).{' '}
            {fiable
              ? 'Écart sous 2 % : la comparaison sur le réseau entier est possible.'
              : "Écart de plus de 2 % : ne tire aucune conclusion sur le réseau entier (tableau et « Impact Temps » ci-dessus). Les voitures sans itinéraire sont retirées, ce qui crée un biais."}
          </div>
        )}
      </div>
    </div>
  );

  const largeEcran = typeof window !== 'undefined' && window.innerWidth >= 1100;
  return (
    <>
      <div style={{ paddingRight: chatOuvert && largeEcran ? 400 : 0, transition: 'padding 0.2s' }}>
      <ComparePage
        key={data.street_id}
        title="Scénario : rue fermée"
        subtitle={`${nomRue}. Données de trafic simulées (SUMO), pas observées. Animation : tirage 1.`}
        base={{ scenario: BASE, trips: tA, kpi: kA }}
        sim={{ scenario: { ...SIM, label: `Rue fermée : ${nomRue}` }, trips: tF, kpi: kF }}
        buildings={buildings} center={center} makeLayers={makeLayers}
        legend={legend} extra={extra} zoomLabel="🔍 Zoom sur la rue"
        impactNonFiable={ecartTrajets !== null && !fiable}
      />
      </div>
      {chat}
    </>
  );
}