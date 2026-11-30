import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import FondCarte from '../components/FondCarte';
import Logo from '../components/Logo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Login() {
    const [params] = useSearchParams();
    const estInscription = params.get('mode') === 'register';
    const location = useLocation();
    const compteCree = Boolean(location.state && location.state.compteCree);

    const [email, setEmail] = useState((location.state && location.state.email) || '');
    const [motDePasse, setMotDePasse] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [afficher, setAfficher] = useState(false);
    const [erreur, setErreur] = useState('');
    const [chargement, setChargement] = useState(false);

    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    useEffect(() => {
        setErreur('');
        setMotDePasse('');
        setConfirmation('');
        setAfficher(false);
    }, [estInscription]);

    const soumettre = async (e) => {
        e.preventDefault();
        setErreur('');

        if (estInscription) {
            if (motDePasse.length < 8) return setErreur('Le mot de passe doit contenir au moins 8 caractères.');
            if (motDePasse !== confirmation) return setErreur('Les deux mots de passe ne sont pas identiques.');
        }

        setChargement(true);
        try {
            const reponse = await fetch(`${API_URL}/api/auth/${estInscription ? 'register' : 'login'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password: motDePasse }),
            });
            const data = await reponse.json().catch(() => ({}));
            if (!reponse.ok) throw new Error(data.error || 'Une erreur est survenue. Réessayez.');

            if (estInscription) {
                navigate('/login', { state: { compteCree: true, email } });
            } else {
                login(data.token, data.role, data.email);
                navigate('/');
            }
        } catch (err) {
            setErreur(
                err instanceof TypeError
                    ? "Impossible de joindre le serveur. Vérifiez qu'il est démarré."
                    : err.message
            );
        } finally {
            setChargement(false);
        }
    };

    return (
        <div className="auth">
            <style>{CSS}</style>

            <div className="auth-bg" aria-hidden="true"><FondCarte /></div>
            <div className="auth-veil" aria-hidden="true" />

            <section className="auth-brand">
                <Link to="/" className="auth-logo" aria-label="Rabat Jumeau, accueil"><Logo taille={36} sousTitre /></Link>

                <div>
                    <h2>Testez une décision de mobilité avant de l'appliquer</h2>
                    <p className="auth-lead">
                        Un jumeau numérique de la zone Hassan, à Rabat, pour mesurer l'effet d'un aménagement avant les travaux.
                    </p>
                    <ul className="auth-points">
                        <li><strong>Quatre scénarios</strong><span>Situation actuelle, pic de trafic +30 %, rue fermée et voie réservée aux bus.</span></li>
                        <li><strong>Des indicateurs chiffrés</strong><span>Temps de trajet, vitesse, congestion et émissions de CO₂.</span></li>
                        <li><strong>Une comparaison visuelle</strong><span>Situation actuelle et situation simulée côte à côte, en 3D.</span></li>
                    </ul>
                </div>

                <p className="auth-credit">Fond de carte © OpenStreetMap, © CARTO</p>
            </section>

            <main className="auth-side">
                <form onSubmit={soumettre} className="auth-form">
                    <Link to="/" className="auth-logo auth-logo-mobile" aria-label="Rabat Jumeau, accueil"><Logo taille={30} /></Link>

                    <h1>{estInscription ? 'Créer un compte' : 'Se connecter'}</h1>
                    <p className="auth-sub">
                        {estInscription
                            ? 'Réservé aux décideurs : accédez aux quatre scénarios et à la comparaison.'
                            : 'Connectez-vous pour accéder à votre espace décideur.'}
                    </p>

                    {compteCree && !estInscription && (
                        <div className="auth-ok" role="status">Compte créé. Connectez-vous avec votre adresse e-mail.</div>
                    )}
                    {erreur && <div className="auth-err" role="alert">{erreur}</div>}

                    <label htmlFor="email">Adresse e-mail</label>
                    <input id="email" type="email" autoComplete="email" placeholder="prenom.nom@commune.ma"
                        value={email} onChange={(e) => setEmail(e.target.value)} required />

                    <label htmlFor="mdp">Mot de passe</label>
                    <div className="auth-pw">
                        <input id="mdp" type={afficher ? 'text' : 'password'} value={motDePasse}
                            autoComplete={estInscription ? 'new-password' : 'current-password'}
                            onChange={(e) => setMotDePasse(e.target.value)} required minLength={estInscription ? 8 : undefined} />
                        <button type="button" onClick={() => setAfficher((a) => !a)} aria-pressed={afficher}>
                            {afficher ? 'Masquer' : 'Afficher'}
                        </button>
                    </div>
                    {estInscription && <span className="auth-hint">8 caractères minimum.</span>}

                    {estInscription && (
                        <>
                            <label htmlFor="mdp2">Confirmer le mot de passe</label>
                            <input id="mdp2" type={afficher ? 'text' : 'password'} autoComplete="new-password"
                                value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
                        </>
                    )}

                    <button type="submit" className="auth-submit" disabled={chargement}>
                        {chargement
                            ? (estInscription ? 'Création en cours…' : 'Connexion en cours…')
                            : (estInscription ? 'Créer mon compte' : 'Se connecter')}
                    </button>

                    <p className="auth-switch">
                        {estInscription ? (
                            <>Déjà un compte ? <Link to="/login">Se connecter</Link></>
                        ) : (
                            <>Pas encore de compte ? <Link to="/login?mode=register">Créer un compte</Link></>
                        )}
                    </p>
                </form>
            </main>
        </div>
    );
}

const CSS = `
.auth { position: fixed; inset: 0; display: grid; grid-template-columns: 6fr 5fr; overflow: hidden;
  background: #0f1115; color: #e6edf5; text-align: left; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.auth *, .auth *::before, .auth *::after { box-sizing: border-box; }

.auth-bg { position: absolute; inset: 0; pointer-events: none; }

/* Le voile : transparent à gauche pour la carte, sombre à droite pour le formulaire */
.auth-veil { position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, rgba(15,17,21,0.0) 0%, rgba(15,17,21,0.2) 40%, rgba(15,17,21,0.85) 100%); }

/* Gauche */
.auth-brand { position: relative; padding: 40px 56px; display: flex; flex-direction: column; justify-content: space-between; gap: 28px; overflow-y: auto; }
.auth-logo { font-size: 18px; font-weight: 700; color: #3cd2ff; text-decoration: none; align-self: flex-start; }
.auth-logo-mobile { display: none; margin-bottom: 24px; }
.auth-brand h2 { margin: 0 0 14px; font-size: 38px; line-height: 1.1; letter-spacing: -1px; color: #fff; max-width: 540px; text-shadow: 0 2px 10px rgba(0,0,0,0.8); }
.auth-lead { margin: 0 0 26px; max-width: 480px; color: #d0d8e3; font-size: 16px; line-height: 1.6; text-shadow: 0 1px 5px rgba(0,0,0,0.8); }
.auth-points { list-style: none; margin: 0; padding: 0; max-width: 480px; display: flex; flex-direction: column; gap: 18px; }
.auth-points li { padding-left: 16px; border-left: 2px solid rgba(60,210,255,0.55); display: flex; flex-direction: column; gap: 3px; text-shadow: 0 1px 5px rgba(0,0,0,0.8); }
.auth-points strong { color: #fff; font-size: 15px; font-weight: 600; }
.auth-points span { color: #aab6c6; font-size: 14px; line-height: 1.5; }
.auth-credit { margin: 0; font-size: 11px; color: #5d6b7e; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }

/* Droite */
.auth-side { position: relative; display: flex; justify-content: center; align-items: center; padding: 32px 48px; overflow-y: auto; }
.auth-form { width: 100%; max-width: 420px; display: flex; flex-direction: column; padding: 36px; border-radius: 14px;
  background: rgba(20,22,27,0.86); border: 1px solid rgba(255,255,255,0.08);
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 20px 60px rgba(0,0,0,0.45); }
.auth-form h1 { margin: 0; font-size: 28px; color: #fff; letter-spacing: -0.5px; }
.auth-sub { margin: 8px 0 22px; color: #8a9bb0; font-size: 14px; line-height: 1.5; }

.auth-form label { margin: 14px 0 6px; font-size: 13px; font-weight: 600; color: #cfd8e3; }
.auth-form input { width: 100%; height: 44px; padding: 0 14px; border-radius: 8px; border: 1px solid #333;
  background: #0f1115; color: #fff; font-size: 15px; font-family: inherit; }
.auth-form input::placeholder { color: #5d6b7e; }
.auth-form input:focus { outline: none; border-color: #3cd2ff; box-shadow: 0 0 0 3px rgba(60,210,255,0.18); }

.auth-pw { position: relative; }
.auth-pw input { padding-right: 90px; }
.auth-pw button { position: absolute; right: 6px; top: 6px; height: 32px; padding: 0 10px; border: 0; border-radius: 6px;
  background: transparent; color: #3cd2ff; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
.auth-pw button:hover { background: rgba(60,210,255,0.1); }
.auth-hint { margin-top: 6px; font-size: 12px; color: #8a9bb0; }

.auth-submit { margin-top: 24px; height: 46px; border: 0; border-radius: 8px; background: #3cd2ff; color: #000;
  font-weight: 700; font-size: 15px; cursor: pointer; font-family: inherit; }
.auth-submit:hover:not(:disabled) { background: #62dcff; }
.auth-submit:disabled { opacity: 0.6; cursor: not-allowed; }
.auth-submit:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

.auth-switch { margin: 20px 0 0; text-align: center; font-size: 14px; color: #8a9bb0; }
.auth-switch a { color: #3cd2ff; font-weight: 600; text-decoration: none; }
.auth-switch a:hover { text-decoration: underline; }

.auth-err { margin-bottom: 4px; padding: 10px 12px; border-radius: 8px; font-size: 13px; background: rgba(255,75,75,0.15); color: #ff6b6b; }
.auth-ok { margin-bottom: 4px; padding: 10px 12px; border-radius: 8px; font-size: 13px; background: rgba(75,211,123,0.15); color: #4bd37b; }

@media (max-width: 900px) {
  .auth { grid-template-columns: 1fr; }
  .auth-veil { background: rgba(15,17,21,0.82); }
  .auth-brand { display: none; }
  .auth-logo-mobile { display: inline-block; }
  .auth-side { padding: 20px; align-items: center; }
  .auth-form { padding: 26px; }
}
`;