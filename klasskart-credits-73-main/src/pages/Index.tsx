import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import { ArrowRight, Users, CreditCard, Calendar, Star, Zap, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

import heroFitness from "@/assets/hero-fitness.jpg";
import cookingClass from "@/assets/cooking-class.jpg";
import paintingClass from "@/assets/painting-class.jpg";
import yogaClass from "@/assets/yoga-class.jpg";
import danceClass from "@/assets/dance-class.jpg";
import potteryClass from "@/assets/pottery-class.jpg";
import photographyClass from "@/assets/photography-class.jpg";
import musicClass from "@/assets/music-class.jpg";
import meditationClass from "@/assets/meditation-class.jpg";
import languageClass from "@/assets/language-class.jpg";

import React, { useEffect, useState } from "react";
const Index = () => {
  const navigate = useNavigate();

  // All hero images for the collage/slider
  const heroImages = [
    heroFitness,
    cookingClass,
    paintingClass,
    yogaClass,
    danceClass,
    potteryClass,
    photographyClass,
    musicClass,
    meditationClass,
    languageClass,
  ];
  const [currentHero, setCurrentHero] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHero((prev) => (prev + 1) % heroImages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [heroImages.length]);

  const features = [
    {
      icon: <Calendar className="w-6 h-6" />,
      title: "Easy Booking",
      description: "Book classes instantly with our simple credit system"
    },
    {
      icon: <CreditCard className="w-6 h-6" />,
      title: "Flexible Credits", 
      description: "Use credits across all class types and locations"
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Expert Instructors",
      description: "Learn from certified professionals in every field"
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Satisfaction Guaranteed",
      description: "Money-back guarantee if you're not completely satisfied"
    }
  ];

  const popularClasses = [
    {
      title: "Beginner's Cooking",
      category: "Cooking",
      image: cookingClass,
      rating: 4.8,
      credits: 3
    },
    {
      title: "Watercolor Workshop",
      category: "Art",
      image: paintingClass,
      rating: 4.9,
      credits: 4
    },
    {
      title: "Mindful Yoga",
      category: "Wellness", 
      image: yogaClass,
      rating: 4.7,
      credits: 2
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero opacity-90"></div>
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700"
          style={{ backgroundImage: `url(${heroImages[currentHero]})` }}
        ></div>
        {/* subtle dark vertical gradient overlay to improve text contrast (top darker -> bottom lighter) */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.35) 40%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0.06) 100%)'
          }}
        />
        <div className="relative z-10 container mx-auto px-4 py-24 text-center text-white">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            Discover Your Next
            <br />
            <span className="bg-gradient-to-r from-white to-accent bg-clip-text text-transparent">
              Passion
            </span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 max-w-2xl mx-auto leading-relaxed opacity-90">
            From fitness to cooking, art to wellness - explore unlimited classes with our flexible credit system
          </p>
          <div className="flex justify-center items-center">
            <Button 
              size="lg"
              onClick={() => navigate("/register")}
              className="bg-white text-pink-500 hover:bg-white/90 text-lg px-8 py-3 rounded-full shadow-strong transition-bounce"
            >
              Start Your Journey
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Small chat hint */}
      <section className="py-6">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center text-sm text-muted-foreground">
            Need help finding the right class? Use the smart assistant in the bottom-right corner.
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
              Why Choose KlassKart?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              We make it simple to discover, book, and enjoy amazing classes in your area
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center shadow-soft gradient-card hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
                <CardHeader>
                  <div className="w-12 h-12 mx-auto mb-4 rounded-full gradient-primary flex items-center justify-center text-primary-foreground">
                    {feature.icon}
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Classes Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
              Popular Classes
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Join thousands of others in these highly-rated experiences
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {popularClasses.map((cls, index) => (
              <Card key={index} className="overflow-hidden shadow-soft hover:shadow-medium transition-all duration-300 gradient-card hover:-translate-y-1 group">
                <div className="relative overflow-hidden">
                  <img 
                    src={cls.image} 
                    alt={cls.title}
                    className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <Badge className="absolute top-3 left-3 bg-primary text-primary-foreground">
                    {cls.category}
                  </Badge>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-2">{cls.title}</h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-accent text-accent" />
                      <span className="text-sm font-medium">{cls.rating}</span>
                    </div>
                    <Badge variant="secondary">
                      {cls.credits} credits
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Button 
              onClick={() => navigate("/classes")}
              className="gradient-primary text-primary-foreground border-0 text-lg px-8 py-3 rounded-full shadow-soft hover:shadow-medium transition-all"
            >
              View All Classes
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-hero relative overflow-hidden">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Start Learning?
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Join thousands of learners and discover your next passion today
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              size="lg"
              onClick={() => navigate("/register")}
              className="gradient-primary text-white text-lg px-8 py-3 rounded-full shadow-lg transition-bounce"
            >
              Get Started Free
              <Zap className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg"
              variant="outline"
              onClick={() => navigate("/login")}
              className="bg-transparent border border-white text-white hover:bg-white/10 text-lg px-8 py-3 rounded-full transition-smooth"
            >
              Sign In
            </Button>
          </div>
        </div>
      </section>
      {/* Minimal footer */}
      <footer className="mt-8 border-t border-slate-200 bg-gradient-to-b from-background/70 to-background/90">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <div>© 2025 KlassKart — All rights reserved.</div>
          <div className="mt-1">Made as an academic project</div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
