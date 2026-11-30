import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import { C } from '../theme';

export default function Layout() {
    return (
        <div style={{ background: C.bg, minHeight: '100vh', color: C.text, fontFamily: 'system-ui, "Segoe UI", sans-serif', width: '100%', margin: 0, padding: 0 }}>
            <Navbar />
            <Outlet />
        </div>
    );
}