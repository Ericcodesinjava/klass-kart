import ChatWidget from "./components/ChatWidget";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Classes from "./pages/Classes";
import ClassDetail from "./pages/ClassDetail";
import Dashboard from "./pages/Dashboard";
import InstructorDashboard from "./pages/InstructorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";
import HowItWorks from "./pages/HowItWorks";
import SelectInterests from "./pages/SelectInterests";
import BecomeTeacher from "./pages/BecomeTeacher";
import TeacherAdmin from "./pages/TeacherAdmin";

const queryClient = new QueryClient();

const App = () => {
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/class/:id" element={<ClassDetail />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/dashboard/instructor" element={<ProtectedRoute allowedRoles={["INSTRUCTOR"]}><InstructorDashboard /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/interests" element={<SelectInterests />} />
            <Route path="/teach" element={<ProtectedRoute><BecomeTeacher /></ProtectedRoute>} />
            <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TeacherAdmin /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>

          {/* ✅ Chatbot mounted once, globally — hidden on /login and /register */}
          {
            // small wrapper to access location inside BrowserRouter without changing routing
          }
          <ConditionalChatWidget />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

};

export default App;

// Minimal in-file component to conditionally render the ChatWidget based on pathname
function ConditionalChatWidget(): JSX.Element | null {
  const { pathname } = useLocation();
  // Do not render on login or register pages.
  // Match /login, /login/anything, /login?query, etc.
  // Normalize pathname and hide for any route starting with /login or /register
  const base = pathname.split('?')[0].replace(/\/+/g, '/');
  if (base.startsWith('/login') || base.startsWith('/register')) return null;
  return <ChatWidget />;
}
