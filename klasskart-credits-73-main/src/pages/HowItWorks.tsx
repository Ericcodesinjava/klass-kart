import React from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Info } from "lucide-react";

const HowItWorks = () => {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="text-center max-w-lg mx-auto px-4 py-8">
        <div className="mb-8 flex flex-col items-center">
          <Info className="w-16 h-16 text-primary mb-4" />
          <h1 className="text-4xl font-bold mb-2">How It Works</h1>
          <p className="text-muted-foreground mb-4">
            KlassKart lets you buy credits and use them to enroll in a variety of classes. Here’s how it works:
          </p>
          <ol className="text-left text-base mb-4 list-decimal list-inside space-y-2">
            <li>Sign up and log in to your account.</li>
            <li>Buy credits securely using the Buy Credits button on your dashboard.</li>
            <li>Browse available classes and see how many credits each class costs.</li>
            <li>Enroll in a class—credits will be deducted from your balance.</li>
            <li>Enjoy your class! You can always buy more credits as needed.</li>
          </ol>
        </div>
        <Button onClick={() => navigate("/")} className="gradient-primary text-primary-foreground border-0 shadow-soft transition-smooth">
          Back to Home
        </Button>
      </div>
    </div>
  );
};

export default HowItWorks;
