import React, { createContext, useState } from 'react';

export const AuthContext = createContext();

// Lecture synchrone du localStorage : l'utilisateur est connu dès le premier rendu,
// donc un rechargement de page sur /decideur ne renvoie plus vers /login.
const lireUtilisateur = () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    return token && role ? { role, email: localStorage.getItem('email') } : null;
};

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(() => localStorage.getItem('token'));
    const [user, setUser] = useState(lireUtilisateur);

    const login = (newToken, role, email) => {
        localStorage.setItem('token', newToken);
        localStorage.setItem('role', role);
        localStorage.setItem('email', email);
        setToken(newToken);
        setUser({ role, email });
    };

    const logout = () => {
        ['token', 'role', 'email'].forEach((k) => localStorage.removeItem(k));
        setToken(null);
        setUser(null);
        window.location.href = '/';
    };

    return (
        <AuthContext.Provider value={{ user, token, isDecider: user?.role === 'decider', login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};