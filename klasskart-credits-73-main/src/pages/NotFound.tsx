import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="text-center max-w-md mx-auto px-4">
        <div className="mb-8 flex flex-col items-center">
          <img src="/placeholder.svg" alt="Lost" className="w-40 h-40 mb-4 opacity-80" />
          <h1 className="text-8xl font-bold gradient-primary bg-clip-text text-transparent mb-4">404</h1>
          <h2 className="text-2xl font-semibold mb-2">Oops! Page Not Found</h2>
          <p className="text-muted-foreground mb-2">
            The page you're looking for doesn't exist, has been moved, or you may have mistyped the address.
          </p>
          <p className="text-muted-foreground text-sm">
            If you think this is a mistake, please contact support or try navigating back.
          </p>
        </div>
        <div className="space-y-4">
          <Button 
            onClick={() => navigate("/")}
            className="gradient-primary text-primary-foreground border-0 shadow-soft transition-smooth"
          >
            <Home className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          <br />
          <Button 
            variant="outline"
            onClick={() => navigate(-1)}
            className="transition-smooth"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
