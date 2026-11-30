import React, { useContext } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Logo from './Logo';
import { C } from '../theme';

// Le lien « Scénarios » reste allumé sur la page de comparaison et sur les deux pages dédiées
const PAGES_SCENARIOS = ['/simulation', '/rue-fermee', '/voie-reservee'];

const lien = ({ isActive }) => ({
  color: isActive ? C.cyan : C.text,
  textDecoration: 'none',
  fontSize: 15,
  fontWeight: isActive ? 700 : 500,
  padding: '6px 2px',
  borderBottom: `2px solid ${isActive ? C.cyan : 'transparent'}`,
});

const bouton = (fond, texte, bordure = fond) => ({
  background: fond, color: texte, border: `1px solid ${bordure}`, padding: '8px 16px',
  borderRadius: 6, fontWeight: 'bold', fontSize: 14, textDecoration: 'none', cursor: 'pointer',
});

export default function Navbar() {
  const { user, isDecider, logout } = useContext(AuthContext);
  const { pathname } = useLocation();

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', gap: 28, padding: '15px 40px',
      borderBottom: `1px solid ${C.border}`, background: C.bg, width: '100%',
      boxSizing: 'border-box', position: 'sticky', top: 0, zIndex: 1000
    }}>

      {/* LOGO */}
      <Link to="/" style={{ textDecoration: 'none' }}>
        <Logo taille={30} sousTitre={true} />
      </Link>

      {/* LIENS DE NAVIGATION */}
      <div style={{ display: 'flex', gap: 22, marginLeft: 20 }}>
        <NavLink to="/" end style={lien}>Accueil</NavLink>

        {/* Visibles seulement pour un décideur */}
        {isDecider && (
          <>
            <NavLink
              to="/simulation"
              style={() => lien({ isActive: PAGES_SCENARIOS.includes(pathname) })}
            >
              Scénarios
            </NavLink>
            <NavLink to="/dashboard" style={lien}>Dashboard</NavLink>
          </>
        )}
      </div>

      {/* CONNEXION / INSCRIPTION */}
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 12, alignItems: 'center' }}>
        {!user ? (
          <>
            <Link to="/login" style={bouton('transparent', C.cyan, C.cyan)}>Se connecter</Link>
            <Link to="/login?mode=register" style={bouton(C.cyan, '#000')}>S'inscrire</Link>
          </>
        ) : (
          <>
            <span style={{ color: C.muted, fontSize: 13 }}>{user.email}</span>
            <button onClick={logout} style={bouton(C.red, '#fff')}>Déconnexion</button>
          </>
        )}
      </div>
    </nav>
  );
}