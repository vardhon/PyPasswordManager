import { AuthScreen } from './components/auth/AuthScreen';
import { ToastContainer } from './components/ui/ToastContainer';
import { VaultDashboard } from './components/vault/VaultDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

function AppShell() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <VaultDashboard /> : <AuthScreen />;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppShell />
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
