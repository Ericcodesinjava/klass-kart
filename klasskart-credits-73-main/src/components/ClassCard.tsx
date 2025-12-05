import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Users, Star } from "lucide-react";

interface ClassCardProps {
  title: string;
  instructor: string;
  category: string;
  duration: string;
  location: string;
  spots: number;
  rating: number;
  credits: number;
  image: string; // each card can now have its own image
  // optional scheduling
  date?: string | null;
  startTime?: string | null;
  durationMinutes?: number | null;
  mode?: "ONLINE" | "OFFLINE" | null;
  meetingLinkOrLocation?: string | null;
}

const ClassCard = ({ 
  title, 
  instructor, 
  category, 
  duration, 
  location, 
  spots, 
  rating, 
  credits,
  image,
  date,
  startTime,
  durationMinutes,
  mode,
  meetingLinkOrLocation
}: ClassCardProps) => {
  return (
    <Card className="group overflow-hidden shadow-soft hover:shadow-medium transition-all duration-300 gradient-card hover:-translate-y-1">
      <div className="relative overflow-hidden">
        <img 
          src={image} 
          alt={title}
          className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3">
          <Badge className="bg-primary text-primary-foreground">
            {category}
          </Badge>
        </div>
        <div className="absolute top-3 right-3">
          <Badge variant="secondary" className="bg-background/90 text-foreground">
            {credits} credits
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-4">
        <h3 className="font-semibold text-lg mb-2 line-clamp-2">{title}</h3>
        <p className="text-muted-foreground text-sm mb-3">with {instructor}</p>
        
        <div className="space-y-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="w-4 h-4 mr-2" />
            {duration}
          </div>
          {date && (
            <div className="flex items-center text-sm text-muted-foreground">
              <span className="mr-2">📅</span>
              {new Date(date).toLocaleDateString()} {startTime ? `· ${startTime}` : ''}
            </div>
          )}
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 mr-2" />
            {meetingLinkOrLocation || location}
          </div>
          {mode && (
            <div className="flex items-center text-sm text-muted-foreground">
              <strong className="mr-2">Mode:</strong> {mode === 'ONLINE' ? 'Online' : 'Offline'}
            </div>
          )}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center text-muted-foreground">
              <Users className="w-4 h-4 mr-2" />
              {spots} spots left
            </div>
            <div className="flex items-center text-muted-foreground">
              <Star className="w-4 h-4 mr-1 fill-current text-accent" />
              {rating}
            </div>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="p-4 pt-0">
        <Button 
          className="w-full gradient-primary text-primary-foreground border-0 hover:opacity-90 transition-smooth"
          disabled={spots === 0}
        >
          {spots === 0 ? "Fully Booked" : "Book Now"}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ClassCard;
