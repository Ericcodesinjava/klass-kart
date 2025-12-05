import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { API } from "@/lib/api";

interface Application {
  id: string;
  userId: string;
  bio: string;
  experience: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;

  // extra application details (all optional)
  skills?: string;
  teachingModePreference?: string;
  portfolioLinks?: string;
  yearsOfExperience?: number;

  user?: {
    id: string;
    email: string;
    name: string;
  };
}


const AdminDashboard = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessages, setStatusMessages] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({});
  const [filterStatus, setFilterStatus] = useState<'PENDING' | 'ALL'>('PENDING');

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/api/teachers/applications`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch applications');
      }

      const data = await res.json();
      setApplications(data.applications || []);
    } catch (err: any) {
      console.error('[AdminDashboard] fetch error:', err);
      setError(err.message || 'Failed to load applications');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleApprove = async (applicationId: string) => {
    setActionLoading(applicationId);
    setStatusMessages((prev) => ({
      ...prev,
      [applicationId]: { type: 'success', text: 'Approving...' },
    }));

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/api/teachers/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ applicationId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to approve application');
      }

      setStatusMessages((prev) => ({
        ...prev,
        [applicationId]: { type: 'success', text: 'Approved ✓' },
      }));

      // Refresh applications to show updated status
      await fetchApplications();
    } catch (err: any) {
      console.error('[handleApprove] error:', err);
      setStatusMessages((prev) => ({
        ...prev,
        [applicationId]: { type: 'error', text: err.message || 'Approval failed' },
      }));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (applicationId: string) => {
    setActionLoading(applicationId);
    setStatusMessages((prev) => ({
      ...prev,
      [applicationId]: { type: 'success', text: 'Rejecting...' },
    }));

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/api/teachers/applications/${applicationId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to reject application');
      }

      setStatusMessages((prev) => ({
        ...prev,
        [applicationId]: { type: 'success', text: 'Rejected ✓' },
      }));

      // Refresh applications to show updated status
      await fetchApplications();
    } catch (err: any) {
      console.error('[handleReject] error:', err);
      setStatusMessages((prev) => ({
        ...prev,
        [applicationId]: { type: 'error', text: err.message || 'Rejection failed' },
      }));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (applicationId: string) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to permanently delete this application?"
  );

  if (!confirmDelete) return;
  // Optimistically remove from UI immediately (admin confirmed intent)
  setApplications((prev) => prev.filter((a) => a.id !== applicationId));

  // Show immediate visual feedback
  setStatusMessages((prev) => ({
    ...prev,
    [applicationId]: { type: 'success', text: 'Application removed from admin view.' },
  }));

  // Attempt backend delete if supported. Failures are non-blocking and logged.
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API}/api/teachers/applications/${applicationId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[AdminDashboard] Delete application failed (API may not exist):', res.status, txt || '(no body)');
    }
  } catch (err) {
    console.warn('[AdminDashboard] Delete application failed (API may not exist):', err);
  }

  // Clear the temporary status message after a short delay
  setTimeout(() => {
    setStatusMessages((prev) => {
      const copy = { ...prev };
      delete copy[applicationId];
      return copy;
    });
  }, 5000);
};

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      case 'APPROVED':
        return 'bg-green-50 text-green-800 border-green-200';
      case 'REJECTED':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  // Filter applications based on selected filter
  const filteredApplications =
    filterStatus === 'PENDING'
      ? applications.filter((app) => app.status === 'PENDING')
      : applications;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-2">Manage instructor applications and approvals</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={filterStatus === 'PENDING' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('PENDING')}
            size="sm"
          >
            Pending ({applications.filter((a) => a.status === 'PENDING').length})
          </Button>
          <Button
            variant={filterStatus === 'ALL' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('ALL')}
            size="sm"
          >
            All ({applications.length})
          </Button>
        </div>

        {/* Error State */}
        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="text-red-800">{error}</div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchApplications}
                  className="text-red-700 border-red-300"
                >
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {loading && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-muted-foreground">Loading applications...</div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!loading && filteredApplications.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <div className="text-4xl mb-4">📭</div>
                <h3 className="font-semibold text-lg">No applications</h3>
                <p className="text-muted-foreground mt-2">
                  {filterStatus === 'PENDING'
                    ? 'All caught up — no pending applications at the moment.'
                    : 'No applications to display.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Applications Grid */}
        {!loading && filteredApplications.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredApplications.map((app) => (
              <Card key={app.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {app.user?.name || 'Unknown'}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {app.user?.email || 'No email'}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusBadgeClass(app.status)}>
                      {app.status}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex-1">
                  {/* Application Date */}
                  <div className="text-xs text-muted-foreground mb-4">
                    Applied: {new Date(app.createdAt).toLocaleDateString()}
                  </div>

                  {/* Bio */}
                  <div className="mb-4">
                    <h4 className="font-semibold text-sm mb-1">Bio</h4>
                    <p className="text-sm text-muted-foreground">{app.bio || '—'}</p>
                  </div>

                  {/* Experience */}
                  <div className="mb-4">
                    <h4 className="font-semibold text-sm mb-1">Experience</h4>
                    <p className="text-sm text-muted-foreground">{app.experience || '—'}</p>
                  </div>

                  {/* Years of Experience */}
{typeof app.yearsOfExperience === 'number' && (
  <div className="mb-4">
    <h4 className="font-semibold text-sm mb-1">Years of Experience</h4>
    <p className="text-sm text-muted-foreground">
      {app.yearsOfExperience}
    </p>
  </div>
)}

{/* Skills */}
{app.skills && (
  <div className="mb-4">
    <h4 className="font-semibold text-sm mb-1">Skills</h4>
    <p className="text-sm text-muted-foreground">{app.skills}</p>
  </div>
)}

{/* Teaching Mode Preference */}
{app.teachingModePreference && (
  <div className="mb-4">
    <h4 className="font-semibold text-sm mb-1">Teaching Mode</h4>
    <p className="text-sm text-muted-foreground">
      {app.teachingModePreference}
    </p>
  </div>
)}

{/* Portfolio Links */}
{app.portfolioLinks && (
  <div className="mb-4">
    <h4 className="font-semibold text-sm mb-1">Portfolio</h4>
    <p className="text-sm text-muted-foreground break-all">
      {app.portfolioLinks}
    </p>
  </div>
)}


                  {/* Status Messages */}
                  {statusMessages[app.id] && (
                    <div
                      className={`mb-4 text-xs py-2 px-3 rounded ${
                        statusMessages[app.id].type === 'success'
                          ? 'bg-green-50 text-green-800'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      {statusMessages[app.id].text}
                    </div>
                  )}

                  {/* Action Buttons */}
                  {app.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => handleApprove(app.id)}
                        disabled={actionLoading === app.id}
                      >
                        {actionLoading === app.id ? '...' : 'Approve'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="flex-1"
                        onClick={() => handleReject(app.id)}
                        disabled={actionLoading === app.id}
                      >
                        {actionLoading === app.id ? '...' : 'Reject'}
                      </Button>
                    </div>
                  )}

                  {app.status !== 'PENDING' && (
                    <div className="text-xs text-muted-foreground text-center py-2 px-3 bg-gray-50 rounded">
                      This application has been {app.status.toLowerCase()}
                    </div>

                    
                  )}
                  <div className="mt-4">
  <Button
    size="sm"
    variant="outline"
    className="w-full border-red-300 text-red-600 hover:bg-red-50"
    onClick={() => handleDelete(app.id)}
  >
    Delete Application
  </Button>
</div>

                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
