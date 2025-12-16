import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/login" element={<AuthorityLogin />} />
          <Route path="/register" element={<AuthorityRegister />} />
          <Route path="/chat" element={<InvestigationChat />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/investigation/:id" element={<Investigation />} />
          <Route path="/manuals" element={<Manuals />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
