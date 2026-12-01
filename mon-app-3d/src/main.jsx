import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import App from './App.jsx';
import VueCesium from './VueCesium.jsx';
import AppVoieReservee from './AppVoieReservee.jsx';
import AppRueFermee from './AppRueFermee.jsx';
import AppChat from './AppChat.jsx'; // Ajout de la route Chat
import Login from './pages/Login.jsx';
import AccueilPublic from './pages/AccueilPublic.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Dashboard from './pages/Dashboard.jsx';
import './index.css';

const decideur = (page) => <ProtectedRoute allowedRoles={['decider']}>{page}</ProtectedRoute>;

const router = createBrowserRouter([
  // Routes AVEC la Navbar (englobées dans le Layout)
  {
    path: '/',
    element: <Layout />,
    children: [
      { path: '/', element: <AccueilPublic /> },
      { path: '/dashboard', element: decideur(<Dashboard />) },
      { path: '/decideur', element: <Navigate to="/simulation" replace /> },
      { path: '/simulation', element: decideur(<App />) },
      { path: '/cesium', element: <VueCesium /> },
      { path: '/voie-reservee', element: decideur(<AppVoieReservee />) },
      { path: '/rue-fermee', element: decideur(<AppRueFermee />) },
      { path: '/chat', element: <AppChat /> }, // Route ajoutée
    ],
  },
  // Routes SANS la Navbar (plein écran)
  { path: '/login', element: <Login /> },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);