import { Button } from "@/components/ui/button";
import { useNavigate, Link } from "react-router-dom";
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

const Header = () => {
  const navigate = useNavigate();
  const { user, token, logout, loading } = useAuth();
  const role = user?.role || null;
  // Treat as logged in only when we have both a user and a token to avoid showing
  // authenticated UI when a stale `user` exists in localStorage without a token.
  const isLoggedIn = Boolean(user && token);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div 
          className="flex items-center space-x-2 cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">K</span>
          </div>
          <span className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
            KlassKart
          </span>
        </div>

        <nav className="hidden md:flex items-center space-x-8">
          <Link to="/classes" className="text-muted-foreground hover:text-foreground transition-smooth">
            Browse Classes
          </Link>
          {role !== 'ADMIN' && (
            <Link to="/teach" className="text-muted-foreground hover:text-foreground transition-smooth">
              Become a Teacher
            </Link>
          )}
          {role === 'ADMIN' && (
            <Link to="/admin" className="text-muted-foreground hover:text-foreground transition-smooth">
              Applications
            </Link>
          )}
          <Link to="/how-it-works" className="text-muted-foreground hover:text-foreground transition-smooth">
            How it Works
          </Link>
        </nav>

        <div className="flex items-center space-x-4">
          {/* While auth is hydrating, show placeholder to avoid flicker */}
          {loading ? (
            <div style={{ width: 200 }} />
          ) : isLoggedIn ? (
            <>
              {/* Dashboard for normal users, Admin Dashboard for admins */}
              {role !== 'ADMIN' && (
                <Button variant="ghost" onClick={() => navigate('/dashboard')} className="hidden sm:inline-flex">Dashboard</Button>
              )}
              {role === 'ADMIN' && (
                <Button variant="ghost" onClick={() => navigate('/admin')} className="hidden sm:inline-flex">Admin</Button>
              )}
              <Button onClick={handleLogout} className="bg-rose-600 text-white hidden sm:inline-flex">Log out</Button>
            </>
          ) : (
            <>
              <Button 
                variant="ghost" 
                onClick={() => navigate("/login")}
                className="hidden sm:inline-flex"
              >
                Log in
              </Button>
              <Button 
                onClick={() => navigate("/register")}
                className="gradient-primary text-primary-foreground border-0 hover:opacity-90 transition-smooth shadow-soft"
              >
                Sign Up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;