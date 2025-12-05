import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { API } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useNavigate } from "react-router-dom";

interface InstructorClass {
  id: string;
  title: string;
  description: string;
  category: string;
  credits: number;
  duration: string;
  location?: string;
  spots?: number;
  rating?: number;
  date?: string | null;
  startTime?: string | null;
  durationMinutes?: number | null;
  mode?: "ONLINE" | "OFFLINE" | null;
  meetingLinkOrLocation?: string | null;
  learningOutcomes?: string[];
  requirements?: string[];
}

const InstructorDashboard = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<InstructorClass[]>([]);
  const [studentsByClass, setStudentsByClass] = useState<Record<string, { id: string; name?: string; email?: string }[]>>({});
  const [loadingStudents, setLoadingStudents] = useState<Record<string, boolean>>({});
  const [openStudentsFor, setOpenStudentsFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    credits: 10,
    duration: "",
    date: "",
    startTime: "",
    durationMinutes: 90,
    mode: "ONLINE",
    meetingLinkOrLocation: "",
    learningOutcomes: "",
    requirements: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>("");

  // Fetch instructor's classes
  useEffect(() => {
    if (!user?.id) return;
    
    const fetchClasses = async () => {
      setLoading(true);
      try {
        const headers: any = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${API}/api/teachers/classes`, { headers });
        if (res.ok) {
          const data = await res.json();
          setClasses(data.classes || []);
        }
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchClasses();
  }, [user?.id, token]);

  // Redirect non-instructors away from this page immediately
  useEffect(() => {
    if (user && user.role !== 'INSTRUCTOR') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'credits' || name === 'durationMinutes' ? (value === '' ? '' : parseInt(value)) : value
    }));
  };

  // Keep the text-based `duration` in state (hidden in the UI) and
  // automatically sync it from the numeric `durationMinutes` field.
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      duration: prev.durationMinutes ? `${prev.durationMinutes} minutes` : ""
    }));
  }, [formData.durationMinutes]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    
    if (!formData.title || !formData.description || !formData.category || !formData.duration) {
      try { toast({ title: 'Missing fields', description: 'Please fill in all required fields' }); } catch (e) {}
      return;
    }

    setSubmitting(true);
    try {
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      // Convert textarea input to arrays
      const learningOutcomesArr = formData.learningOutcomes
        ? formData.learningOutcomes.split('\n').map(s => s.trim()).filter(Boolean)
        : [];
      const requirementsArr = formData.requirements
        ? formData.requirements.split('\n').map(s => s.trim()).filter(Boolean)
        : [];

      let res;
      // Combine meetingLinkOrLocation and selectedCity into the single location field
      // sent to the backend, without changing payload shape or adding a separate city field.
      let meetingLinkOrLocationToSend = formData.meetingLinkOrLocation || null;
      if (formData.meetingLinkOrLocation && selectedCity) {
        meetingLinkOrLocationToSend = `${formData.meetingLinkOrLocation}, ${selectedCity}`;
      }
      const payload = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        credits: formData.credits,
        duration: formData.duration,
        date: formData.date || null,
        startTime: formData.startTime || null,
        durationMinutes: formData.durationMinutes || null,
        mode: formData.mode || null,
        meetingLinkOrLocation: meetingLinkOrLocationToSend,
        learningOutcomes: learningOutcomesArr,
        requirements: requirementsArr,
      };
      if (editingClassId) {
        // Update existing class
        res = await fetch(`${API}/api/teachers/classes/${editingClassId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload)
        });
      } else {
        // Create new class
        res = await fetch(`${API}/api/teachers/classes`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
      }

      const data = await res.json();
      if (!res.ok) {
        // Prefer explicit server error, then details, else stringify response for debugging
        const msg = data?.error || data?.details || JSON.stringify(data) || 'Failed to create class';
        console.error('Create class failed response:', data);
        throw new Error(msg);
      }
      // Add or replace class in the list
      if (editingClassId) {
        setClasses(prev => prev.map(c => c.id === editingClassId ? data.class : c));
        setEditingClassId(null);
      } else {
        setClasses(prev => [...prev, data.class]);
      }
      // notify other tabs/pages to refresh class lists
      try { localStorage.setItem('classes:lastUpdated', Date.now().toString()); } catch {}
      setFormData({ title: "", description: "", category: "", credits: 10, duration: "", date: "", startTime: "", durationMinutes: 90, mode: "ONLINE", meetingLinkOrLocation: "", learningOutcomes: "", requirements: "" });
      setShowCreateForm(false);
      try { toast({ title: editingClassId ? 'Updated' : 'Success', description: editingClassId ? 'Class updated successfully!' : 'Class created successfully!' }); } catch (e) {}
    } catch (err: any) {
      // Log whatever shape the error has (fetch vs axios style)
      const maybeResponseData = (err && (err as any).response && (err as any).response.data) ? (err as any).response.data : null;
      console.error('Error creating class - response/data or error:', maybeResponseData ?? err);
      // Prefer server-provided `error` field if present, otherwise fall back to message.
      const toastMsg = maybeResponseData?.error || maybeResponseData?.details || err.message || 'Failed to create class';
      try { toast({ title: 'Error', description: toastMsg }); } catch (e) {}
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    const ok = confirm('Delete this class? This action cannot be undone.');
    if (!ok) return;

    try {
      const headers: any = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      
      const res = await fetch(`${API}/api/teachers/classes/${classId}`, {
        method: 'DELETE',
        headers
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete class');
      }

      setClasses(prev => prev.filter(c => c.id !== classId));
      try { toast({ title: 'Success', description: 'Class deleted successfully' }); } catch (e) {}
      // notify other tabs/pages to refresh class list
      try { localStorage.setItem('classes:lastUpdated', Date.now().toString()); } catch {}
    } catch (err: any) {
      console.error('Error deleting class:', err);
      try { toast({ title: 'Error', description: err.message || 'Failed to delete class' }); } catch (e) {}
    }
  };

  const fetchStudentsForClass = async (classId: string) => {
    if (!classId) return;
    // toggle close if already open
    if (openStudentsFor === classId) {
      setOpenStudentsFor(null);
      return;
    }
    setLoadingStudents(prev => ({ ...prev, [classId]: true }));
    try {
      const headers: any = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API}/api/instructor/classes/${classId}/students`, { headers });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.details || 'Failed to fetch students');
      }
      const data = await res.json();
      setStudentsByClass(prev => ({ ...prev, [classId]: data.students || [] }));
      setOpenStudentsFor(classId);
    } catch (err: any) {
      console.error('Failed to fetch students:', err);
      try { toast({ title: 'Error', description: err.message || 'Failed to fetch students' }); } catch {}
    } finally {
      setLoadingStudents(prev => ({ ...prev, [classId]: false }));
    }
  };

  const categories = [
    "Cooking", "Art", "Wellness", "Fitness", "Dance", 
    "Music", "Photography", "Language", "Technology", "Other"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <Header />
      
      <div className="max-w-5xl mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Instructor Dashboard</h1>
          <p className="text-muted-foreground">Welcome, {user?.name}! Manage your classes and reach more students.</p>
        </div>

        {/* Danger Zone moved to bottom of page */}

        {/* Create Class Form */}
        {!showCreateForm ? (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Ready to teach?</CardTitle>
              <CardDescription>Create a new class and start engaging with students</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Class
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>
                {editingClassId ? 'Edit Class' : 'Create a New Class'}
              </CardTitle>
              <CardDescription>
                {editingClassId ? 'Update the details for your class' : 'Fill in the details to create a new class'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateClass} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Class Title *</Label>
                    <Input
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      placeholder="e.g., Advanced Watercolor Techniques"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                      required
                    >
                      <option value="">Select a category</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="hidden">
                    <Label htmlFor="duration">Duration *</Label>
                    <Input
                      id="duration"
                      name="duration"
                      value={formData.duration}
                      onChange={handleInputChange}
                      placeholder="e.g., 90 min, 2 hours"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      name="date"
                      type="date"
                      value={formData.date}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div>
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input
                      id="startTime"
                      name="startTime"
                      type="time"
                      value={formData.startTime}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div>
                    <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                    <Input
                      id="durationMinutes"
                      name="durationMinutes"
                      type="number"
                      min={1}
                      value={formData.durationMinutes as any}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div>
                    <Label htmlFor="mode">Mode</Label>
                    <select
                      id="mode"
                      name="mode"
                      value={formData.mode}
                      onChange={handleInputChange}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Offline</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="meetingLinkOrLocation">Location (Studio / Area / City)</Label>
                    <Input
                      id="meetingLinkOrLocation"
                      name="meetingLinkOrLocation"
                      value={formData.meetingLinkOrLocation}
                      onChange={handleInputChange}
                      placeholder="e.g., Studio 1, Bangalore or Zoom link"
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">City</Label>
                    <select
                      id="city"
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="">Select a city (optional)</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Pune">Pune</option>
                      <option value="Kochi">Kochi</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="credits">Credits Worth *</Label>
                    <Input
                      id="credits"
                      name="credits"
                      type="number"
                      min="1"
                      max="50"
                      value={formData.credits}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Description *</Label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Describe your class, what students will learn, requirements, etc."
                    rows={5}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="learningOutcomes">What You'll Learn</Label>
                  <textarea
                    id="learningOutcomes"
                    name="learningOutcomes"
                    value={formData.learningOutcomes}
                    onChange={handleInputChange}
                    placeholder="Enter one learning outcome per line"
                    rows={4}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Enter one learning outcome per line</p>
                </div>

                <div>
                  <Label htmlFor="requirements">Requirements</Label>
                  <textarea
                    id="requirements"
                    name="requirements"
                    value={formData.requirements}
                    onChange={handleInputChange}
                    placeholder="Enter one requirement per line (optional)"
                    rows={3}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Enter one requirement per line (optional)</p>
                </div>

                <div className="flex gap-3">
                  <Button 
                    type="submit" 
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {submitting
                      ? (editingClassId ? 'Saving...' : 'Creating...')
                      : (editingClassId ? 'Save Changes' : 'Create Class')}
                  </Button>
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false);
                      setFormData({ title: "", description: "", category: "", credits: 10, duration: "", date: "", startTime: "", durationMinutes: 90, mode: "ONLINE", meetingLinkOrLocation: "", learningOutcomes: "", requirements: "" });
                      setEditingClassId(null);
                    }}
                  >
                    {editingClassId ? 'Cancel Edit' : 'Cancel'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Classes List */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Your Classes ({classes.length})</h2>
          
          {loading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">Loading your classes...</div>
              </CardContent>
            </Card>
          ) : classes.length === 0 ? (
            <Card>
              <CardContent className="pt-12 pb-12">
                <div className="text-center">
                  <div className="text-4xl mb-4">📚</div>
                  <h3 className="text-lg font-semibold">No classes yet</h3>
                  <p className="text-muted-foreground mt-2">Create your first class to start teaching!</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {classes.map(cls => (
                <Card key={cls.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{cls.title}</CardTitle>
                        <CardDescription className="mt-1">{cls.category}</CardDescription>
                      </div>
                      <Badge variant="outline">{cls.credits} credits</Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="flex-1">
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-3">{cls.description}</p>
                    <div className="flex flex-col gap-2 text-xs text-muted-foreground mb-4">
                      <div className="flex items-center gap-4">
                        <span>⏱ {cls.duration}</span>
                        {cls.spots !== undefined && <span>📍 {cls.spots} spots</span>}
                      </div>
                      {cls.date && (
                        <div className="flex items-center gap-2">
                          <span>📅 {new Date(cls.date).toLocaleDateString()}</span>
                          {cls.startTime && <span>· {cls.startTime}</span>}
                        </div>
                      )}
                      {cls.mode && (
                        <div className="flex items-center gap-2">
                          <strong>Mode:</strong> {cls.mode === 'ONLINE' ? 'Online' : 'Offline'}
                        </div>
                      )}
                      {cls.meetingLinkOrLocation && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <span>📍 {cls.meetingLinkOrLocation}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 pt-4 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          // populate form with class data and open form for editing
                          setFormData({
                            title: cls.title || "",
                            description: cls.description || "",
                            category: cls.category || "",
                            credits: cls.credits || 10,
                            duration: cls.duration || "",
                            date: cls.date ? new Date(cls.date).toISOString().slice(0,10) : "",
                            startTime: cls.startTime || "",
                            durationMinutes: cls.durationMinutes || 90,
                            mode: cls.mode || "ONLINE",
                            meetingLinkOrLocation: cls.meetingLinkOrLocation || cls.location || "",
                            learningOutcomes: Array.isArray(cls.learningOutcomes ?? []) ? (cls.learningOutcomes ?? []).join("\n") : (typeof cls.learningOutcomes === "string" ? cls.learningOutcomes : ""),
                            requirements: Array.isArray(cls.requirements ?? []) ? (cls.requirements ?? []).join("\n") : (typeof cls.requirements === "string" ? cls.requirements : "")
                          });
                          setEditingClassId(cls.id);
                          setShowCreateForm(true);
                        }}
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteClass(cls.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                    {/* View Students button */}
                    <div className="mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchStudentsForClass(cls.id)}
                      >
                        View Students
                      </Button>
                      {openStudentsFor === cls.id && (
                        <div className="mt-3 p-3 bg-gray-50 rounded border">
                          {loadingStudents[cls.id] ? (
                            <div className="text-sm text-muted-foreground">Loading students...</div>
                          ) : (
                            <div>
                              {(studentsByClass[cls.id] || []).length === 0 ? (
                                <div className="text-sm text-muted-foreground">No students enrolled yet.</div>
                              ) : (
                                <ul className="space-y-2">
                                  {(studentsByClass[cls.id] || []).map(s => (
                                    <li key={s.id} className="text-sm">
                                      <div className="font-medium">{s.name || '—'}</div>
                                      <div className="text-muted-foreground text-xs">{s.email || ''}</div>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        {user?.role === 'INSTRUCTOR' && (
          <Card className="mt-6 border-red-200">
            <CardHeader>
              <CardTitle className="text-red-600">Danger Zone</CardTitle>
              <CardDescription className="text-sm text-red-500">Remove instructor access. This action can be undone by an admin.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">If you remove yourself as a teacher you will lose access to instructor features. Your classes and student data will remain, but instructor-only pages will be inaccessible.</p>
                </div>
                <div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="bg-red-600 hover:bg-red-700 text-white">Remove myself as a teacher</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove yourself as a teacher?</AlertDialogTitle>
                        <AlertDialogDescription>This will immediately revoke your instructor role. You will be redirected to the regular dashboard. Classes will be marked inactive if supported by the database. This action does not delete classes, bookings, or reviews.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={async () => {
                          try {
                            const headers: any = { 'Content-Type': 'application/json' };
                            if (token) headers.Authorization = `Bearer ${token}`;
                            const res = await fetch(`${API}/api/instructor/resign`, { method: 'POST', headers });
                            const data = await res.json().catch(() => ({}));
                            if (!res.ok) {
                              throw new Error(data?.error || data?.details || 'Failed to resign');
                            }
                            // Clear local auth state so UI updates immediately
                            try { logout(); } catch {}
                            // Redirect and show toast
                            try { toast({ title: 'Role changed', description: 'You are no longer an instructor' }); } catch {}
                            navigate('/dashboard', { replace: true });
                          } catch (err: any) {
                            console.error('Resign failed', err);
                            try { toast({ title: 'Error', description: err.message || 'Failed to remove instructor role' }); } catch {}
                          }
                        }}>Confirm</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default InstructorDashboard;
