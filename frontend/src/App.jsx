import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { InvestigationProvider } from "@/contexts/InvestigationContext";
import Landing from "./pages/Landing";
import AdminDashboard from "./pages/AdminDashboard";
import AuthorityLogin from "./pages/AuthorityLogin";
import AuthorityRegister from "./pages/AuthorityRegister";
import InvestigationChat from "./pages/InvestigationChat";
import Upload from "./pages/Upload";
import Investigation from "./pages/Investigation";
import Manuals from "./pages/Manuals";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();


const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const AdminRoute = ({ children }) => (
  <ProtectedRoute requiredRole="admin">{children}</ProtectedRoute>
);
const AuthorityRoute = ({ children }) => (
  <ProtectedRoute requiredRole="authority">{children}</ProtectedRoute>
);

const AppRoutes = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route 
        path="/admin" 
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } 
      />
      <Route 
        path="/login" 
        element={
          isAuthenticated ? (
            <Navigate to={user?.role === "admin" ? "/admin" : "/chat"} replace />
          ) : (
            <AuthorityLogin />
          )
        } 
      />
      <Route 
        path="/register" 
        element={
          isAuthenticated ? (
            <Navigate to={user?.role === "admin" ? "/admin" : "/chat"} replace />
          ) : (
            <AuthorityRegister />
          )
        } 
      />
      <Route 
        path="/chat" 
        element={
          <AuthorityRoute>
            <InvestigationChat />
          </AuthorityRoute>
        } 
      />
      <Route 
        path="/chat/:id" 
        element={
          <AuthorityRoute>
            <InvestigationChat />
          </AuthorityRoute>
        } 
      />
      <Route 
        path="/upload" 
        element={
          <AuthorityRoute>
            <Upload />
          </AuthorityRoute>
        } 
      />
      <Route 
        path="/investigation/:id" 
        element={
          <AuthorityRoute>
            <Investigation />
          </AuthorityRoute>
        } 
      />
      <Route 
        path="/manuals" 
        element={
          <ProtectedRoute>
            <Manuals />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/settings" 
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        } 
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

import { ThemeProvider } from "./contexts/ThemeContext";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <AuthProvider>
        <InvestigationProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </TooltipProvider>
        </InvestigationProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
