import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RutaProtegida from './components/RutaProtegida';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Inicio from './pages/Inicio';
import Clientes from './pages/Clientes';
import Servicios from './pages/Servicios';
import Consumos from './pages/Consumos';
import Facturas from './pages/Facturas';
import Pqrs from './pages/Pqrs';
import Reportes from './pages/Reportes';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route element={<RutaProtegida><Layout /></RutaProtegida>}>
        <Route index element={<Inicio />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="servicios" element={<Servicios />} />
        <Route path="consumos" element={<Consumos />} />
        <Route path="facturas" element={<Facturas />} />
        <Route path="pqrs" element={<Pqrs />} />
        <Route path="reportes" element={<Reportes />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
