import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const BecomeTeacher = () => {
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState("");
  const [skills, setSkills] = useState("");
  const [teachingModePreference, setTeachingModePreference] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [existingApp, setExistingApp] = useState<any | null>(null);
  const [checkingApp, setCheckingApp] = useState(true);
  const navigate = useNavigate();
  const { user, token, loading } = useAuth();

  async function handleSubmit(e: any) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    const api = `${import.meta.env.VITE_API_BASE || "http://localhost:4000"}`;

    // Build payload
    const payload: any = { bio, experience, samples: [] };
    if (yearsOfExperience.trim() !== "") {
      payload.yearsOfExperience = Number(yearsOfExperience);
    }
    if (skills.trim() !== "") {
      payload.skills = skills.split("\n").map(s => s.trim()).filter(Boolean);
    }
    if (teachingModePreference) {
      payload.teachingModePreference = teachingModePreference;
    }
    if (portfolioLinks.trim() !== "") {
      payload.portfolioLinks = portfolioLinks.split("\n").map(l => l.trim()).filter(Boolean);
    }

    try {
      const res = await fetch(`${api}/api/teachers/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      setSubmitting(false);

      if (res.ok) {
        const successText = data?.message || "Application submitted — we'll notify you when reviewed.";
        setMessage({ type: 'success', text: successText });
        setTimeout(() => navigate('/dashboard'), 1200);
      } else {
        setMessage({ type: 'error', text: data.error || data.message || "Failed to submit application" });
      }
    } catch (err: any) {
      console.error('[apply] exception', err);
      setSubmitting(false);
      setMessage({ type: 'error', text: 'Network error — please try again.' });
    }
  }

  // fetch any existing application and hide form if PENDING/APPROVED
  useEffect(() => {
    let mounted = true;
    (async () => {
      // when auth context changes, clear previous application state
      setExistingApp(null);
      setCheckingApp(true);
      try {
        // use user id from auth context
        const userId = user?.id;
        // if there is no user identifier, we cannot fetch a user application
        if (!userId) {
          if (!mounted) return;
          setExistingApp(null);
          setCheckingApp(false);
          return;
        }
        const headers: any = { 'Content-Type': 'application/json' };
        const url = `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/teachers/application?userId=${userId}`;
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          if (!mounted) return;
          setExistingApp(data.application || null);
        }
      } catch (err) {
        console.warn('[BecomeTeacher] failed to fetch existing application', err);
      } finally {
        if (mounted) setCheckingApp(false);
      }
    })();
    return () => { mounted = false };
  }, [user?.id]);

  return (
    <div className="container py-12">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Apply to become a teacher</CardTitle>
            <CardDescription>Tell us about your experience and what you'd teach.</CardDescription>
          </CardHeader>

          <CardContent>
            {/* Info: Who can become a teacher */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold">Who can become a teacher?</h3>
              <ul className="mt-2 text-sm text-muted-foreground list-disc list-inside space-y-1">
                <li>Share expertise in your field</li>
                <li>Host classes and earn credits</li>
                <li>Reach motivated learners</li>
              </ul>
            </div>

            {/* If we're checking existing application, show nothing until check completes */}
            {checkingApp ? (
              <div className="mt-4 p-3 text-sm text-muted-foreground">Checking your existing application…</div>
            ) : (
              // hide the form if user already has a pending or approved application AND is currently an instructor
              (existingApp && (existingApp.status === 'PENDING' || (existingApp.status === 'APPROVED' && user?.role === 'INSTRUCTOR'))) ? (
                <div className="mt-4 p-4 rounded border bg-neutral-50">
                  {existingApp.status === 'PENDING' && (
                    <div className="text-sm text-orange-700 font-semibold">Your application is under review.</div>
                  )}
                  {existingApp.status === 'APPROVED' && user?.role === 'INSTRUCTOR' && (
                    <div className="text-sm text-green-700 font-semibold">You're already an instructor — thank you!</div>
                  )}
                  {existingApp.createdAt && <div className="text-xs text-muted-foreground mt-1">Applied on {new Date(existingApp.createdAt).toLocaleDateString()}</div>}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-2">
                  <label className="block font-medium">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-3 border rounded mt-2 text-sm resize-none"
                    rows={6}
                    placeholder="e.g. I teach modern painting techniques and beginner-friendly watercolor classes"
                    required
                  />
                  <div className="text-xs text-muted-foreground mt-2">Brief introduction about you and your teaching style</div>

                  <label className="block mt-4 font-medium">Experience</label>
                  <input
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full p-3 border rounded mt-2 text-sm"
                    placeholder="e.g. 5 years teaching, certified Yoga teacher"
                    required
                  />
                  <div className="text-xs text-muted-foreground mt-2">Years of experience or certifications</div>

                  {/* Optional section */}
                  <div className="mt-6 border-t pt-4">
                    <h3 className="font-semibold mb-2">Optional Details</h3>
                    <div className="mb-3">
                      <label>Skills (optional, one per line)</label>
                      <textarea
                        value={skills}
                        onChange={e => setSkills(e.target.value)}
                        rows={3}
                        className="w-full p-3 border rounded mt-2 text-sm resize-none"
                        placeholder="e.g. Math\nPhysics\nPublic Speaking"
                      />
                    </div>
                    <div className="mb-3">
                      <label>Teaching Mode Preference (optional)</label>
                      <select
                        value={teachingModePreference}
                        onChange={e => setTeachingModePreference(e.target.value)}
                        className="w-full p-3 border rounded mt-2 text-sm"
                      >
                        <option value="">Select...</option>
                        <option value="ONLINE">Online</option>
                        <option value="OFFLINE">Offline</option>
                        <option value="BOTH">Both</option>
                      </select>
                    </div>
                    <div className="mb-3">
                      <label>Portfolio Links (optional, one URL per line)</label>
                      <textarea
                        value={portfolioLinks}
                        onChange={e => setPortfolioLinks(e.target.value)}
                        rows={2}
                        className="w-full p-3 border rounded mt-2 text-sm resize-none"
                        placeholder="https://yourportfolio.com\nhttps://github.com/yourprofile"
                      />
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      Adding more details helps admins review your application faster.
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <Button type="submit" disabled={submitting} className="btn btn-primary">
                        {submitting ? "Submitting..." : "Submit Application"}
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground">Our team reviews applications within 24–48 hours</div>
                  </div>

                  {message && (
                    <div className={`mt-4 p-3 rounded text-sm ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                      {message.text}
                    </div>
                  )}
                </form>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BecomeTeacher;
