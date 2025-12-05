import { useEffect, useState } from "react";

const TeacherAdmin = () => {
  // Guard: ensure ui doesn't expose admin page to non-admin users
  const currentUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { return null; }
  })();
  const role = currentUser?.role || String(localStorage.getItem('role') || 'USER');
  const [apps, setApps] = useState<any[]>([]);
  // per-application inline status messages (success / error)
  const [statusMsgs, setStatusMsgs] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const token = localStorage.getItem("token");
    const res = await fetch(`${import.meta.env.VITE_API_BASE || "http://localhost:4000"}/api/teachers/applications`, {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const data = await res.json();
    // Debugging: log what the server returned so we can verify the applications payload
    console.log('[TeacherAdmin] fetched applications payload:', data);
    if (res.ok) {
      setApps(data.applications || []);
      setLoadError(null);
    } else {
      setLoadError(data.error || 'Failed to load applications');
      setApps([]);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function act(id: string, action: "approve" | "reject") {
    const token = localStorage.getItem("token");
    let res;
    if (action === 'approve') {
      res = await fetch(`${import.meta.env.VITE_API_BASE || "http://localhost:4000"}/api/teachers/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ applicationId: id })
      });
    } else {
      res = await fetch(`${import.meta.env.VITE_API_BASE || "http://localhost:4000"}/api/teachers/applications/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
    }
    const data = await res.json();
    setLoadingId(null);
    if (res.ok) {
      // show inline success message for this application and reload list
      setStatusMsgs((s) => ({ ...s, [id]: { type: 'success', text: `Application ${action === 'approve' ? 'approved' : 'rejected'}.` } }));
      load();
    } else {
      // inline error for the specific application
      setStatusMsgs((s) => ({ ...s, [id]: { type: 'error', text: data.error || 'Action failed' } }));
    }
  }

  // If the user is not an admin, show an access denied card and don't render the admin UI
  if (role !== 'ADMIN') {
    return (
      <div className="container py-12">
        <div className="max-w-2xl mx-auto">
          <div className="p-6 border rounded bg-white text-center">
            <div className="text-4xl">🔒</div>
            <h2 className="text-xl font-semibold mt-3">Admin access required</h2>
            <p className="mt-2 text-sm text-muted-foreground">This page is for administrators only. If you believe this is an error, sign in with an admin account.</p>
            <div className="mt-4 flex justify-center gap-3">
              <a href="/" className="px-4 py-2 rounded bg-slate-100 text-sm">Go to Home</a>
              <a href="/login" className="px-4 py-2 rounded bg-primary text-white text-sm">Sign in</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <h1 className="text-2xl font-bold">Instructor Applications (Admin)</h1>
      <div className="mt-6 space-y-4">
        {loading && (
          <div className="p-4 rounded border bg-white text-sm text-muted-foreground">Loading applications…</div>
        )}
        {apps.length === 0 && !loadError && (
          <div className="p-6 border rounded bg-neutral-50 text-center">
            <div className="text-3xl">📭</div>
            <div className="mt-2 font-semibold">No instructor applications yet</div>
            <div className="mt-1 text-sm text-muted-foreground">You're all caught up — there are no pending applications at the moment.</div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {apps.map((a) => (
            <div key={a.id} className="bg-white p-4 border rounded shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-lg">{a.user?.name || a.user?.email || 'Unknown applicant'}</div>
                  <div className="text-xs text-muted-foreground">{a.createdAt ? new Date(a.createdAt).toLocaleString() : 'Unknown date'}</div>
                </div>
                <div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${a.status === 'PENDING' ? 'bg-yellow-50 text-yellow-900' : a.status === 'APPROVED' ? 'bg-green-50 text-green-900' : 'bg-red-50 text-red-900'}`}>
                    {a.status}
                  </span>
                </div>
              </div>

              <div className="mt-3 text-sm">
                <div className="font-medium">Bio</div>
                <p className="text-sm text-muted-foreground">{a.bio || '—'}</p>
                <div className="mt-2 font-medium">Experience</div>
                <p className="text-sm text-muted-foreground">{(a.experience && a.experience.length) ? a.experience : '—'}</p>
                {/* New optional fields */}
                {typeof a.yearsOfExperience === 'number' && (
                  <>
                    <div className="mt-2 font-medium">Years of Experience</div>
                    <p className="text-sm text-muted-foreground">{a.yearsOfExperience}</p>
                  </>
                )}
                {Array.isArray(a.skills) && a.skills.length > 0 && (
                  <>
                    <div className="mt-2 font-medium">Skills</div>
                    <p className="text-sm text-muted-foreground">{a.skills.join(', ')}</p>
                  </>
                )}
                {a.teachingModePreference && (
                  <>
                    <div className="mt-2 font-medium">Mode Preference</div>
                    <p className="text-sm text-muted-foreground">{a.teachingModePreference}</p>
                  </>
                )}
                {Array.isArray(a.portfolioLinks) && a.portfolioLinks.length > 0 && (
                  <>
                    <div className="mt-2 font-medium">Portfolio Links</div>
                    <ul className="list-disc ml-5 text-muted-foreground">
                      {a.portfolioLinks.map((link: string, idx: number) => (
                        <li key={idx}><a href={link} target="_blank" rel="noopener noreferrer" className="underline">{link}</a></li>
                      ))}
                    </ul>
                  </>
                )}
                {/* Low info badge if only bio is filled */}
                {!(a.experience || (typeof a.yearsOfExperience === 'number') || (Array.isArray(a.skills) && a.skills.length > 0) || a.teachingModePreference || (Array.isArray(a.portfolioLinks) && a.portfolioLinks.length > 0)) && (
                  <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs mt-2">Low information provided</span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  onClick={() => { setLoadingId(a.id); act(a.id, 'approve') }}
                  className="inline-flex items-center px-3 py-1.5 rounded bg-emerald-600 text-white text-sm disabled:opacity-50"
                  disabled={loadingId === a.id || a.status !== 'PENDING'}
                >
                  Approve
                </button>
                <button
                  onClick={() => { setLoadingId(a.id); act(a.id, 'reject') }}
                  className="inline-flex items-center px-3 py-1.5 rounded bg-rose-600 text-white text-sm disabled:opacity-50"
                  disabled={loadingId === a.id || a.status !== 'PENDING'}
                >
                  Reject
                </button>

                        {/* inline per-app status message */}
                {statusMsgs[a.id] && (
                  <div className={`ml-3 text-sm ${statusMsgs[a.id].type === 'success' ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {statusMsgs[a.id].text}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      {loadError && (
        <div className="mt-4 p-3 rounded bg-rose-50 text-rose-800 text-sm flex items-center justify-between">
          <div>{loadError}</div>
          <div>
            <button onClick={() => load()} className="ml-2 px-3 py-1 rounded bg-slate-100 text-sm">Retry</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAdmin;
