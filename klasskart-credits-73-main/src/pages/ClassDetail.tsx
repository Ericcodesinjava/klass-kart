import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Clock, MapPin, Users, Star, Calendar, Award, BookOpen, Target } from "lucide-react";


import { API } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

const ClassDetail = () => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewMsg, setReviewMsg] = useState("");
  const { id } = useParams();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState("");
  const [credits, setCredits] = useState<number | null>(null);
  const user = JSON.parse(localStorage.getItem("user") || "null");

  // Get user credits from localStorage on every render
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser && typeof storedUser.credits === "number") {
      setCredits(storedUser.credits);
    }
  }, []);

  useEffect(() => {
  setLoading(true);
  fetch(`${API}/api/classes/${id}`)
      .then(res => res.json())
      .then(data => {
        setClassData(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    // Fetch reviews
  fetch(`${API}/api/classes/${id}/reviews`)
      .then(res => res.json())
      .then(data => setReviews(data || []));
  }, [id]);
  // Calculate average rating
  const avgRating = reviews.length ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length).toFixed(1) : null;

  const handleBook = async () => {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (!storedUser) {
      alert("Please log in to book a class.");
      navigate("/login");
      return;
    }
    
    // Show confirmation prompt
    const confirmed = window.confirm(
      "Are you sure you want to book this class?\nCredits will not be refunded once booked."
    );
    if (!confirmed) return;
    
    setBooking(true);
    setMessage("");
    try {
  const token = localStorage.getItem("token");
  const headers: any = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}/api/classes/${id}/book`, {
    method: "POST",
    headers,
  });
      const data = await res.json();
      if (res.ok) {
  try { toast({ title: 'Booking successful', description: `Credits left: ${data.creditsLeft}` }); } catch(e) {}
  // Update credits in localStorage and redirect to dashboard so user sees booked class
  const updatedUser = { ...storedUser, credits: data.creditsLeft };
  localStorage.setItem("user", JSON.stringify(updatedUser));
  navigate('/dashboard');
        // Update credits in localStorage and state
  setCredits(data.creditsLeft);
      } else {
        setMessage(data.error || "Booking failed");
      }
    } catch (err) {
      setMessage("Booking failed. Please try again.");
    }
    setBooking(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Loading class...</h1>
        </div>
      </div>
    );
  }

  if (!classData || !classData.instructor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Class not found</h1>
          <Button onClick={() => navigate('/classes')}>Back to Classes</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Show available credits */}
        {credits !== null && (
          <div className="flex justify-end mb-4">
            <div className="bg-primary text-primary-foreground rounded-lg px-4 py-2 shadow font-semibold">
              Available Credits: <span className="font-bold">{credits}</span>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          onClick={() => navigate('/classes')}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Classes
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero Image: only render <img> when a non-empty image URL exists. Otherwise
                show a same-sized placeholder so layout remains consistent. This avoids
                rendering `<img src="">` which leaves a blank area in some browsers. */}
            <div className="relative overflow-hidden rounded-lg shadow-soft">
              {typeof classData.image === 'string' && classData.image.trim() !== '' ? (
                <img
                  src={
  classData.image &&
  !classData.image.startsWith("http") &&
  !classData.image.startsWith("/")
    ? `/src/assets/${classData.image}`
    : classData.image
}

                  alt={classData.title}
                  className="w-full h-96 object-cover"
                />
              ) : (
                <div className="w-full h-96 bg-gray-100 flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <div className="text-xl font-medium">No image available</div>
                    <div className="text-sm">This class does not have a cover image yet.</div>
                  </div>
                </div>
              )}
              <div className="absolute top-4 left-4">
                <Badge className="bg-primary text-primary-foreground text-lg px-4 py-2">
                  {classData.category}
                </Badge>
              </div>
            </div>

            {/* Class Title and Description */}
            <div>
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
                {classData.title}
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {classData.description}
              </p>
            </div>

            {/* What You'll Learn */}
            <Card className="gradient-card">
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <Target className="mr-2 h-6 w-6 text-primary" />
                  What You'll Learn
                </h2>
                {classData.learningOutcomes && classData.learningOutcomes.length > 0 ? (
                  <ul className="space-y-2">
                    {classData.learningOutcomes.map((outcome, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-primary mr-2">•</span>
                        <span className="text-muted-foreground">{outcome}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground italic">This instructor hasn't added learning outcomes yet.</p>
                )}
              </CardContent>
            </Card>

            {/* Requirements */}
            <Card className="gradient-card">
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <BookOpen className="mr-2 h-6 w-6 text-primary" />
                  Requirements
                </h2>
                {classData.requirements && classData.requirements.length > 0 ? (
                  <ul className="space-y-2">
                    {classData.requirements.map((req, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-primary mr-2">•</span>
                        <span className="text-muted-foreground">{req}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground italic">No prerequisites required for this class.</p>
                )}
              </CardContent>
            </Card>

            {/* Reviews & Ratings Section */}
            <Card className="gradient-card">
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <Star className="mr-2 h-6 w-6 text-accent" />
                  Reviews & Ratings
                </h2>
                <div className="mb-4">
                  <span className="text-3xl font-bold text-accent">{avgRating || "-"}</span>
                  <span className="ml-2 text-muted-foreground">/ 5.0</span>
                  <span className="ml-4 text-muted-foreground">({reviews.length} reviews)</span>
                </div>
                {/* Review Form */}
                {user && (
                  <div className="mb-6">
                    <div className="flex items-center mb-2">
                      {[1,2,3,4,5].map((star) => (
                        <Star
                          key={star}
                          className={`w-6 h-6 cursor-pointer ${reviewRating >= star ? 'fill-accent text-accent' : 'text-muted-foreground'}`}
                          onClick={() => setReviewRating(star)}
                        />
                      ))}
                    </div>
                    <textarea
                      className="w-full border rounded p-2 mb-2"
                      rows={2}
                      placeholder="Write your review..."
                      value={reviewText}
                      onChange={e => setReviewText(e.target.value)}
                    />
                    <Button
                      size="sm"
                      disabled={!reviewRating || !reviewText}
                      onClick={async () => {
                        setReviewMsg("");
                        const res = await fetch(`${API}/api/classes/${id}/review`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ rating: reviewRating, comment: reviewText, userName: user.name })
                        });
                        if (res.ok) {
                          setReviewMsg("Review submitted!");
                          setReviewText("");
                          setReviewRating(0);
                          // Refresh reviews
                          const newReviews = await fetch(`${API}/api/classes/${id}/reviews`).then(r => r.json());
                          setReviews(newReviews || []);
                        } else {
                          setReviewMsg("Failed to submit review.");
                        }
                      }}
                    >
                      Submit Review
                    </Button>
                    {reviewMsg && <div className="text-green-600 mt-2">{reviewMsg}</div>}
                  </div>
                )}
                {/* Reviews List */}
                <div className="space-y-4">
                  {reviews.length === 0 && <div className="text-muted-foreground">No reviews yet.</div>}
                  {reviews.slice().reverse().map((r, i) => (
                    <div key={i} className="border-b pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{r.userName}</span>
                        <span className="flex items-center">
                          {[...Array(5)].map((_, j) => (
                            <Star key={j} className={`w-4 h-4 ${j < r.rating ? 'fill-accent text-accent' : 'text-muted-foreground'}`} />
                          ))}
                        </span>
                      </div>
                      <div className="text-muted-foreground text-sm">{r.comment}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Instructor Section */}
            <Card className="gradient-card">
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4">About the Instructor</h2>
                <div className="flex items-start space-x-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={classData.instructor.avatar} alt={classData.instructor.name} />
                    <AvatarFallback>{classData.instructor.name.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-1">{classData.instructor.name}</h3>
                    <p className="text-primary mb-2">{classData.instructor.title}</p>
                    <p className="text-muted-foreground mb-4">{classData.instructor.bio}</p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center">
                        <Award className="h-4 w-4 mr-1 text-primary" />
                        {classData.instructor.experience} experience
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1 text-primary" />
                        {classData.instructor.students} students
                      </div>
                      <div className="flex items-center">
                        <Star className="h-4 w-4 mr-1 text-accent fill-current" />
                        {classData.instructor.rating} rating
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4 gradient-card shadow-medium">
              <CardContent className="p-6 space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-1">{classData.credits} Credits</div>
                  <p className="text-sm text-muted-foreground">Required to book</p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center text-muted-foreground">
                      <Clock className="h-4 w-4 mr-2" />
                      Duration
                    </div>
                    <span className="font-medium">{classData.duration}</span>
                  </div>
                  
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center text-muted-foreground">
                      <MapPin className="h-4 w-4 mr-2" />
                      Location
                    </div>
                    <span className="font-medium text-right">{classData.location}</span>
                  </div>
                  
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center text-muted-foreground">
                      <Calendar className="h-4 w-4 mr-2" />
                      Next Session
                    </div>
                    <span className="font-medium">{classData.nextSession}</span>
                  </div>
                  
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center text-muted-foreground">
                      <Users className="h-4 w-4 mr-2" />
                      Availability
                    </div>
                    <span className={`font-medium ${classData.spots === 0 ? 'text-destructive' : 'text-green-600'}`}>
                      {classData.spots === 0 ? 'Fully Booked' : `${classData.spots} spots left`}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center text-muted-foreground">
                      <Star className="h-4 w-4 mr-2" />
                      Rating
                    </div>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 fill-current text-accent mr-1" />
                      <span className="font-medium">{classData.rating}</span>
                      <span className="text-muted-foreground ml-1">({classData.reviews} reviews)</span>
                    </div>
                  </div>
                </div>

                <Button
                  className="w-full gradient-primary text-primary-foreground border-0 hover:opacity-90 transition-smooth"
                  size="lg"
                  onClick={handleBook}
                  disabled={booking || classData.spots === 0}
                >
                  {booking ? 'Booking...' : (classData.spots === 0 ? 'Fully Booked' : `Book for ${classData.credits} credits`)}
                </Button>
                {message && <div className="mt-2 text-center text-sm">{message}</div>}
                
                <p className="text-xs text-center text-muted-foreground">
                  Cancel up to 24 hours before the class
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClassDetail;