import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import App from './App.jsx';
import VueCesium from './VueCesium.jsx';
import AppVoieReservee from './AppVoieReservee.jsx';
import AppRueFermee from './AppRueFermee.jsx';
import Login from './pages/Login.jsx';
import AccueilPublic from './pages/AccueilPublic.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';
import Dashboard from './pages/Dashboard.jsx';

// Même valeur de rôle que dans AuthContext.jsx
const decideur = (page) => <ProtectedRoute allowedRoles={['decider']}>{page}</ProtectedRoute>;

const router = createBrowserRouter([
  // 1. Routes AVEC la Navbar (englobées dans le Layout)
  {
    path: '/',
    element: <Layout />,
    children: [
      { path: '/', element: <AccueilPublic /> },
      // Dashboard : pas encore ajouté, on renvoie vers les scénarios en attendant
      { path: '/dashboard', element: decideur(<Dashboard />) },
      { path: '/decideur', element: <Navigate to="/simulation" replace /> },
      { path: '/simulation', element: decideur(<App />) },
      { path: '/cesium', element: <VueCesium /> },
      { path: '/voie-reservee', element: decideur(<AppVoieReservee />) },
      { path: '/rue-fermee', element: decideur(<AppRueFermee />) },
    ],
  },

  // 2. Routes SANS la Navbar (plein écran)
  { path: '/login', element: <Login /> },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>,
);