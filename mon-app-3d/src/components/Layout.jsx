import React, { useContext } from 'react';
import { Outlet, useLocation } from 'react-router-dom'; // <-- IMPORT useLocation
import Navbar from './Navbar';
import Footer from './Footer';
import ChatWidget from './ChatWidget';
import { AuthContext } from '../context/AuthContext';
import { ScenarioProvider } from '../context/ScenarioContext';
import { C } from '../theme';

export default function Layout() {
    const { isDecider } = useContext(AuthContext);
    const location = useLocation(); // <-- RÉCUPÉRATION DE LA ROUTE

    // On définit sur quelles pages le chat doit apparaître
    const pagesAvecChat = ['/simulation', '/rue-fermee', '/voie-reservee', '/chat'];
    const afficherChat = isDecider && pagesAvecChat.includes(location.pathname);

    return (
        <ScenarioProvider>
            <div style={{
                background: C.bg,
                minHeight: '100vh',
                color: C.text,
                fontFamily: 'system-ui, "Segoe UI", sans-serif',
                width: '100%',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column'
            }}>
                <Navbar />

                <div style={{ flex: 1 }}>
                    <Outlet />
                </div>

                <Footer />

                {/* Le chat n'apparaît que si l'utilisateur est décideur ET qu'il est sur une page de scénario */}
                {afficherChat && <ChatWidget />}
            </div>
        </ScenarioProvider>
    );
}