import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer'; // <--- Ajout de l'import
import { C } from '../theme';

export default function Layout() {
    return (
        <div style={{
            background: C.bg,
            minHeight: '100vh',
            color: C.text,
            fontFamily: 'system-ui, "Segoe UI", sans-serif',
            width: '100%',
            margin: 0,
            padding: 0,
            display: 'flex',
            flexDirection: 'column' // <--- Pour pousser le footer en bas
        }}>
            <Navbar />

            {/* Le contenu principal prend tout l'espace disponible */}
            <div style={{ flex: 1 }}>
                <Outlet />
            </div>

            <Footer /> {/* <--- Ajout du Footer ici */}
        </div>
    );
}