import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { classesData } from "../data/classesData";
import { API } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

const allCategories = Array.from(new Set(classesData.map(cls => cls.category)));

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, token, loading } = useAuth();
  const [successMsg, setSuccessMsg] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [application, setApplication] = useState<any | null>(null);
  const [showInterestPrompt, setShowInterestPrompt] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  // If admin, redirect to admin dashboard
  useEffect(() => {
    if (user?.role === 'ADMIN') {
      navigate('/admin', { replace: true });
    }
  }, [user?.role, navigate]);

  // If not logged in, redirect to login
  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    const fetchApplication = async () => {
      if (!user?.id) return;
      try {
        const headers: any = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${API}/api/teachers/application`, { headers });
        if (res.ok) {
          const data = await res.json();
          setApplication(data.application || null);
        }
      } catch (e) {
        // ignore
      }
    };
    fetchApplication();
    const fetchInterests = async () => {
      const userId = user?.id;
      if (!userId) return;
      try {
        const res = await fetch(`${API}/api/auth/interests/${userId}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.interests)) {
            setInterests(data.interests);
            if (!data.interests || data.interests.length === 0) setShowInterestPrompt(true);
            return;
          }
        }
      } catch {}
    };
    fetchInterests();
  }, [user]);

  useEffect(() => {
    const fetchCredits = async () => {
      const userId = user?.id;
      if (!userId) return;
      try {
        const headers: any = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${API}/api/auth/credits/${userId}`, { headers });
        if (res.ok) {
          const data = await res.json();
          // show toast if credits increased
          try {
            const prev = prevCreditsRef.current;
            if (typeof prev === 'number' && typeof data.credits === 'number' && data.credits > prev) {
              toast({ title: 'Credits added', description: `Your balance increased: ${prev} → ${data.credits}` });
            }
          } catch (e) {}
          setCredits(data.credits);
          prevCreditsRef.current = data.credits;
          return;
        } else {
          const txt = await res.text().catch(() => '');
          console.warn('[fetchCredits] non-ok response', res.status, txt);
        }
      } catch (err) {
        console.error('[fetchCredits] failed', err);
      }
      // If fetch fails, set credits to 0 (clear loading)
      setCredits(0);
    };
    fetchCredits();
  }, [user?.id, token, successMsg]);

  const prevCreditsRef = useRef<number | null>(null);

  const [buying, setBuying] = useState(false);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [showBuyCredits, setShowBuyCredits] = useState(false);

  const paymentPackages = [
    { credits: 10, amount: 100 },
    { credits: 25, amount: 220 },
    { credits: 50, amount: 400 }
  ];

  // Display-only prices (UI change): keep paymentPackages.amount unchanged
  // to avoid touching payment logic / API calls. These values are only
  // used for showing the price to users in the UI.
  const displayPrices: Record<number, number> = {
    10: 100,
    25: 225,
    50: 425,
  };

  const initiatePayment = async (pkg: { credits: number; amount: number }) => {
    if (!user?.id) return;
    setPurchaseLoading(true);
    try {
      const headers: any = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      // If running locally, use dev redirect checkout session
      if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        // create session with userId explicitly (safe for dev)
        const sessionRes = await fetch(`${API}/api/dev/payments/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id, amount: pkg.amount, credits: pkg.credits })
        });
        if (!sessionRes.ok) {
          const txt = await sessionRes.text().catch(() => '');
          console.error('[dev session] failed', sessionRes.status, txt);
          throw new Error('Dev session failed: ' + txt);
        }
        const sessionData = await sessionRes.json();
        // redirect to the checkout page (same origin)
        window.location.href = sessionData.checkoutUrl;
        return;
      }

      const res = await fetch(`${API}/api/payments/initiate`, {
        method: "POST",
        headers,
        body: JSON.stringify({ userId: user.id, amount: pkg.amount, packageName: `${pkg.credits}-credits`, credits: pkg.credits })
      });
      if (!res.ok) {
        const txt = await res.text();
        console.error('payments/initiate error', res.status, txt);
        console.error('[initiatePayment] non-ok response', res.status, txt);
        // If running on localhost, offer to auto-simulate the purchase so dev can continue
        if (window && window.location && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          const doSim = confirm(`Payment initiation failed (${res.status}). Run local simulation to credit your account for development?`);
          if (doSim) {
            await simulateSuccess(pkg);
            return;
          }
        }
        alert(`Payment initiation failed: ${res.status} ${txt}`);
        throw new Error(txt || 'Payment initiation failed');
      }
      const data = await res.json();

      // Build and submit form to PayU (sandbox URL returned by backend)
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.payuUrl;
      form.style.display = "none";

      // Attach returned fields
      const fields = ["key", "txnid", "amount", "productinfo", "firstname", "email", "hash", "surl", "furl"];
      fields.forEach((f: string) => {
        if (data[f] !== undefined) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = f;
          input.value = String(data[f]);
          form.appendChild(input);
        }
      });

      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      console.error('[initiatePayment] exception', err);
      // If on localhost, auto-simulate so devs can continue without PayU flow
      if (window && window.location && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        const doSim = confirm("Payment start failed due to a network or server error. Simulate success locally and credit your account?");
        if (doSim) {
          await simulateSuccess(pkg);
        } else {
          alert("Failed to start payment. Check server logs.");
        }
      } else {
        // production: show a minimal alert
        if (!String(err).includes('Payment initiation failed')) alert("Failed to start payment. Check server logs.");
      }
    } finally {
      setPurchaseLoading(false);
    }
  };

  // For testing without PayU flow: simulate a success callback to server which will credit the user
  const simulateSuccess = async (pkg: { credits: number; amount: number }) => {
    const userId = user?.id || localStorage.getItem("userId");
    if (!userId) return;
    try {
      const txnid = `TEST-${Date.now()}`;
      const token = localStorage.getItem("token");
      // Prefer the new dev simulate endpoint which requires JWT
      if (token) {
        const headers: any = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
        const res = await fetch(`${API}/api/payments/simulate`, {
          method: "POST",
          headers,
          body: JSON.stringify({ credits: pkg.credits })
        });
        if (res.ok) {
          const data = await res.json();
          // Refresh credits
          const creditsRes = await fetch(`${API}/api/auth/credits/${userId}`);
          if (creditsRes.ok) {
            const cdata = await creditsRes.json();
            setCredits(cdata.credits);
            setSuccessMsg(`Successfully added ${pkg.credits} credits`);
            try {
              toast({
                title: "Credits added",
                description: `Added ${pkg.credits} credits — total ${cdata.credits}`,
              });
            } catch (e) {}
            return;
          }
        } else {
          console.warn('[simulateSuccess] simulate endpoint failed, falling back to /success');
        }
      }
      // fallback: call old /success endpoint without JWT (works if server accepts it)
      const headers2: any = { "Content-Type": "application/json" };
      const res2 = await fetch(`${API}/api/payments/success`, {
        method: "POST",
        headers: headers2,
        body: JSON.stringify({ txnid, status: "success", amount: pkg.amount, userId, credits: pkg.credits })
      });
      if (!res2.ok) throw new Error("Simulate failed");
      const data = await res2.json();
      // Refresh handled above or here as a last resort
      const creditsRes = await fetch(`${API}/api/auth/credits/${userId}`);
      if (creditsRes.ok) {
        const cdata = await creditsRes.json();
        setCredits(cdata.credits);
        setSuccessMsg(`Successfully added ${pkg.credits} credits`);
        try {
          toast({
            title: "Credits added",
            description: `Added ${pkg.credits} credits — total ${cdata.credits}`,
          });
        } catch (e) {}
      }
    } catch (err) {
      console.error(err);
      alert("Simulation failed");
    }
  };

  useEffect(() => {
    if (interests.length > 0) {
      setRecommended(classesData.filter(cls => interests.includes(cls.category)));
    } else {
      setRecommended(classesData.sort((a, b) => b.rating - a.rating).slice(0, 4));
    }
  }, [interests]);

  const handleToggleInterest = (category: string) => {
    setSelectedInterests(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSubmitInterests = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    try {
      const headers: any = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API}/api/auth/interests/${user.id}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ interests: selectedInterests })
      });
      if (res.ok) {
        setInterests(selectedInterests);
        setShowInterestPrompt(false);
      }
    } catch {}
  };

  // Fetch user bookings from backend
  const [userBookings, setUserBookings] = useState<any[]>([]);
  useEffect(() => {
    const fetchBookings = async () => {
      if (!user?.id) return;
      try {
        const headers: any = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${API}/api/users/${user.id}/bookings`, { headers });
        if (res.ok) {
          const data = await res.json();
          // Map to a simple booking shape
          const mapped = data.map((b: any) => {
            // class.nextSession may be a Date or a human string
            let dateStr = '';
            let timeStr = '';
            try {
              if (b.class?.nextSession) {
                const ns = b.class.nextSession;
                const d = new Date(ns);
                if (!isNaN(d.getTime())) {
                  dateStr = d.toLocaleDateString();
                  timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                } else if (typeof ns === 'string') {
                  dateStr = ns;
                }
              }
            } catch (e) {}

            const statusNormalized = (b.status === 'confirmed' || b.status === 'upcoming') ? 'upcoming' : b.status || 'upcoming';

            return {
              id: b.id,
              title: b.class?.title || 'Class',
              date: dateStr,
              time: timeStr,
              location: b.class?.location || '',
              instructor: b.class?.instructor?.name || '',
              credits: b.class?.credits || 0,
              status: statusNormalized
            };
          });
          setUserBookings(mapped);
        }
      } catch (err) {
        // If fetch fails, just use empty array
        setUserBookings([]);
      }
    };
    fetchBookings();
  }, [user?.id, token, successMsg]);

  const handleCancelBooking = async (bookingId: string) => {
    const ok = confirm('Cancel this booking? Credits will NOT be refunded. Proceed?');
    if (!ok) return;
    try {
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API}/api/bookings/${bookingId}/cancel`, { method: 'POST', headers });
      const data = await res.json();
      if (!res.ok) {
        try { toast({ title: 'Cancel failed', description: data.error || 'Could not cancel booking' }); } catch (e) {}
        return;
      }
      // Refresh bookings and credits
      setUserBookings(prev => prev.filter(b => b.id !== bookingId));
      if (typeof data.spotsLeft === 'number') {
        try { toast({ title: 'Booking cancelled', description: 'Booking cancelled' }); } catch(e) {}
      }
      // refresh credits from server
      try {
        if (user?.id) {
          const cr = await fetch(`${API}/api/auth/credits/${user.id}`);
          if (cr.ok) {
            const cdata = await cr.json();
            setCredits(cdata.credits);
          }
        }
      } catch (e) {}
    } catch (err) {
      console.error('[cancel] exception', err);
      try { toast({ title: 'Cancel error' }); } catch(e) {}
    }
  };

  const upcomingBookings = userBookings.filter((b: any) => b.status === "upcoming");
  const pastBookings = userBookings.filter((b: any) => b.status === "completed");

  // Mock booking data for demonstration
  const mockBookings = [
    {
      id: 1,
      title: "Morning Yoga",
      date: "2025-10-15",
      time: "07:00 AM",
      location: "Studio A",
      instructor: "Priya Sharma",
      credits: 2,
      status: "upcoming"
    },
    {
      id: 2,
      title: "Photography Essentials",
      date: "2025-09-30",
      time: "05:00 PM",
      location: "Room 2",
      instructor: "Rahul Verma",
      credits: 3,
      status: "completed"
    }
  ];

  // While hydrating or not logged in, don't render (useEffect will handle redirects)
  if (loading || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <Header />
      <div className="max-w-3xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-4">Welcome, {user?.name || "User"}</h1>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Your Credits</CardTitle>
            <CardDescription>Credits available for booking classes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold text-primary">{credits !== null ? credits : "Loading..."}</div>
              <div>
                <Button
                  onClick={() => setShowBuyCredits(prev => !prev)}
                  className="ml-4"
                >
                  Buy Credits
                </Button>
              </div>
            </div>
          </CardContent>

          {/* Dropdown: show existing Buy Credits cards when toggled */}
          <div className={`px-6 pb-4 ${showBuyCredits ? 'block' : 'hidden'} transition-all`}> 
            <div className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {paymentPackages.map(pkg => (
                  <div key={pkg.credits} className="border rounded-lg p-4 flex flex-col items-start gap-3">
                    <div className="text-lg font-semibold">{pkg.credits} credits</div>
                    <div className="text-sm text-slate-700">Amount: ₹{displayPrices[pkg.credits] ?? pkg.amount}</div>
                    <div className="flex gap-2 mt-2">
                      <Button onClick={() => initiatePayment(pkg)} disabled={purchaseLoading}>Pay (PayU)</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Teacher application status (if any) */}
        {application && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Teacher Application</CardTitle>
              <CardDescription>Current status of your instructor application</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  {application.status === 'PENDING' && <div className="text-sm text-orange-700 font-semibold">Application under review</div>}
                  {application.status === 'APPROVED' && user?.role === 'INSTRUCTOR' && <div className="text-sm text-green-700 font-semibold">You are now an Instructor</div>}
                  {application.status === 'APPROVED' && user?.role !== 'INSTRUCTOR' && <div className="text-sm text-muted-foreground">You are currently not an instructor.</div>}
                  {application.status === 'REJECTED' && <div className="text-sm text-red-700 font-semibold">Application rejected</div>}
                  {application.createdAt && <div className="text-xs text-muted-foreground mt-1">Applied on {new Date(application.createdAt).toLocaleDateString()}</div>}
                </div>
                {application.status === 'PENDING' && (
                  <div className="text-sm text-muted-foreground">We will notify you when your application is reviewed.</div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Instructor Dashboard Access */}
        {user?.role === 'INSTRUCTOR' && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-900">Instructor Dashboard</CardTitle>
              <CardDescription className="text-green-700">Manage your classes and students</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-green-800 mb-4">You are an instructor! Access your dashboard to create and manage classes.</p>
              <Button 
                onClick={() => navigate('/dashboard/instructor')} 
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Go to Instructor Dashboard
              </Button>
            </CardContent>
          </Card>
        )}

          

        {showInterestPrompt && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Tell us your interests</CardTitle>
              <CardDescription>Select what you like to get better recommendations</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitInterests}>
                <div className="flex flex-wrap gap-3 mb-4">
                  {allCategories.map(category => (
                    <button
                      type="button"
                      key={category}
                      className={`px-4 py-2 rounded-full border transition-colors ${selectedInterests.includes(category) ? "bg-blue-600 text-white border-blue-600" : "bg-gray-100 text-gray-700 border-gray-300"}`}
                      onClick={() => handleToggleInterest(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>
                <Button type="submit" disabled={selectedInterests.length === 0}>Save Interests</Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="gradient-card shadow-soft mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-primary" />
              Recommended for You
            </CardTitle>
            <CardDescription>
              {interests.length > 0 ? "Based on your interests" : "Trending classes"}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommended.length === 0 ? (
              <div className="col-span-2 text-center text-muted">No recommendations found.</div>
            ) : (
              recommended.map(cls => (
                <Card key={cls.id} className="mb-4">
                  <CardHeader>
                    <CardTitle>{cls.title}</CardTitle>
                    <CardDescription>{cls.category}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-2">
                      <div>{cls.description}</div>
                      <div className="flex gap-2 mt-2">
                        <Badge>{cls.rating} ★</Badge>
                        <Badge>{cls.location}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        {(upcomingBookings.length > 0 || pastBookings.length > 0) && (
          <Card className="gradient-card shadow-soft mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Upcoming & Recent Bookings
              </CardTitle>
              <CardDescription>
                Your upcoming and past classes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingBookings.length > 0 && (
                <div className="mb-4">
                  <div className="font-semibold mb-2">Upcoming Classes</div>
                  {upcomingBookings.map((booking: any) => (
                    <Card key={booking.id} className="mb-2">
                      <CardHeader>
                        <CardTitle>{booking.title}</CardTitle>
                        <CardDescription>{booking.date} at {booking.time} • {booking.location}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-col gap-2">
                          <div>Instructor: {booking.instructor}</div>
                          <div>Credits: {booking.credits}</div>
                              <div className="flex items-center gap-4">
                                <div>Status: <span className="text-green-600">Upcoming</span></div>
                                <div>
                                  <Button variant="destructive" size="sm" onClick={() => handleCancelBooking(booking.id)}>Cancel</Button>
                                </div>
                              </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
              {pastBookings.length > 0 && (
                <div>
                  <div className="font-semibold mb-2">Recent Classes</div>
                  {pastBookings.map((booking: any) => (
                    <Card key={booking.id} className="mb-2">
                      <CardHeader>
                        <CardTitle>{booking.title}</CardTitle>
                        <CardDescription>{booking.date} at {booking.time} • {booking.location}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-col gap-2">
                          <div>Instructor: {booking.instructor}</div>
                          <div>Credits: {booking.credits}</div>
                          <div>Status: <span className="text-gray-500">Completed</span></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Dashboard;