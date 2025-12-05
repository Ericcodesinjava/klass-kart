# Authentication State Refactoring Summary

## Overview
Refactored authentication state management from direct localStorage access to a centralized **AuthContext** using React Context API. This fixes auth flicker, inconsistent UI updates, and duplicate auth checks across the app.

---

## Key Changes

### 1. **New: `src/contexts/AuthContext.tsx`**
- **AuthContext** provides:
  - `user: AuthUser | null` - Current authenticated user
  - `token: string | null` - JWT token
  - `loading: boolean` - Hydration in-progress flag
  - `login(token, user)` - Updates both state and localStorage atomically
  - `logout()` - Clears both state and localStorage atomically
- **Hydration Strategy**:
  - Runs ONCE on app mount via useEffect
  - Reads token and user from localStorage
  - Sets `loading=false` after read completes
  - Prevents auth flicker on page refresh
- **Cross-Tab Sync**:
  - Listens to `storage` events to sync with other tabs
  - Maintains consistency across browser contexts

### 2. **New: `src/components/ProtectedRoute.tsx`**
Replaces old `AdminRoute` and `UserRoute` components with unified route guard:
- **Features**:
  - Waits for `loading=false` before rendering redirects (prevents flicker)
  - Checks `user` to determine authentication status
  - Supports optional `allowedRoles` prop for role-based access
  - Routes unauthenticated users to `/login`
  - Routes admins accessing user-only pages to `/admin/teachers`
- **Usage**:
  ```tsx
  <ProtectedRoute><Dashboard /></ProtectedRoute>
  <ProtectedRoute allowedRoles={["ADMIN"]}><TeacherAdmin /></ProtectedRoute>
  ```

### 3. **Updated: `src/App.tsx`**
- Wrapped all routes with `AuthProvider` (inside BrowserRouter)
- Replaced `AdminRoute` and `UserRoute` with `ProtectedRoute`
- Removed old localStorage consistency check from App mount
- Cleaned up unused imports

```tsx
<BrowserRouter>
  <AuthProvider>
    <Routes>
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={["ADMIN"]}><TeacherAdmin /></ProtectedRoute>} />
      {/* ... */}
    </Routes>
  </AuthProvider>
</BrowserRouter>
```

### 4. **Updated: `src/components/Header.tsx`**
- Now uses `useAuth()` hook instead of direct localStorage reads
- Gets `user`, `logout()`, and `loading` from AuthContext
- Derives role from `user.role` 
- Derives isLoggedIn from `Boolean(user)`
- Shows placeholder div during hydration to prevent button flicker
- Logout calls `logout()` then navigates to `/login` (no page reload needed)
- No more manual storage event listeners or tick counters

```tsx
const { user, logout, loading } = useAuth();
const role = user?.role || null;
const isLoggedIn = Boolean(user);

const handleLogout = () => {
  logout();
  navigate('/login');
};
```

### 5. **Updated: `src/pages/Login.tsx`**
- Now uses `useAuth()` hook's `login()` method
- `login()` atomically updates both state and localStorage
- Removed manual localStorage writes
- Removed manual role/userId writes (handled by `login()`)
- Removed manual `user:changed` event dispatch (handled by `login()`)
- Cleaner, more consistent flow

```tsx
const { login } = useAuth();

if (res.ok) {
  login(data.token, data.user);
  // Clear stale app state
  try { localStorage.removeItem('existingApp'); } catch (e) {}
  // Redirect
  const dest = data.user?.role === 'ADMIN' ? '/admin/teachers' : '/dashboard';
  navigate(dest);
}
```

### 6. **Updated: `src/pages/BecomeTeacher.tsx`**
- Now uses `useAuth()` hook to get `user`, `token`, and `loading`
- Fetch existing application uses `user.id` instead of reading localStorage
- Dependency on `user?.id` ensures re-fetch when user changes
- Removed manual localStorage event listeners for userId/token
- Removed `currentUserId` state (no longer needed)
- Removed `localStorage.getItem('userId')` call

```tsx
const { user, token, loading } = useAuth();

useEffect(() => {
  let mounted = true;
  (async () => {
    const userId = user?.id;
    if (!userId) {
      setExistingApp(null);
      setCheckingApp(false);
      return;
    }
    // fetch application by userId...
  })();
  return () => { mounted = false };
}, [user?.id]); // Dependency on user.id ensures re-fetch on user change
```

---

## Problems Fixed

### ✅ **Auth Flicker on Refresh**
- **Problem**: Page showed login UI then switched to dashboard immediately
- **Fix**: `loading` flag in ProtectedRoute returns `null` during hydration, preventing redirect flicker

### ✅ **Header Showing Wrong Buttons**
- **Problem**: Header showed "Dashboard" and "Logout" even when not logged in
- **Fix**: Header now reads from AuthContext state, not stale localStorage

### ✅ **Out-of-Sync Auth State**
- **Problem**: React state and localStorage could diverge after manual edits
- **Fix**: AuthContext centralizes both, `login()` and `logout()` update both atomically

### ✅ **Re-Login on Protected Pages**
- **Problem**: Navigating to /teach or /dashboard sometimes prompted login again
- **Fix**: Auth state hydrates once on app load; ProtectedRoute waits for hydration before redirecting

### ✅ **User Switch Bug**
- **Problem**: After logout/login, BecomeTeacher showed previous user's application
- **Fix**: BecomeTeacher depends on `user.id` from AuthContext, refetches on change

### ✅ **Role-Based Routing Inconsistent**
- **Problem**: Multiple route guards with different logic
- **Fix**: Single `ProtectedRoute` component with optional `allowedRoles` prop

### ✅ **Logout Issues**
- **Problem**: Logout required page reload to force UI update
- **Fix**: Logout updates AuthContext state directly; no reload needed

---

## TypeScript Types

```tsx
export type AuthUser = {
  id: string;
  email: string;
  name?: string;
  role?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
};
```

---

## Usage Pattern

```tsx
import { useAuth } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, token, loading, login, logout } = useAuth();

  if (loading) return <div>Loading...</div>;

  if (!user) {
    return <div>Please log in</div>;
  }

  return (
    <div>
      <p>Welcome, {user.name}</p>
      <p>Role: {user.role}</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

---

## Migration Notes

- **Old `AdminRoute` and `UserRoute`**: No longer used; replace with `ProtectedRoute`
- **Direct localStorage reads**: Update to use `useAuth()` hook
- **Manual storage event listeners**: No longer needed; AuthContext handles cross-tab sync
- **Old `auth.ts` helpers**: `isAuthenticated()` and `clearAuth()` still exist but AuthContext is preferred

---

## Benefits

✅ **Single Source of Truth**: Auth state in one place  
✅ **No Flicker**: Loading flag prevents redirect flicker  
✅ **Atomic Updates**: login/logout update state and storage together  
✅ **Cross-Tab Sync**: storage events keep multiple tabs in sync  
✅ **Cleaner Code**: No manual localStorage or event listeners  
✅ **Type Safe**: Full TypeScript support  
✅ **Better UX**: Smooth auth transitions, proper redirects
