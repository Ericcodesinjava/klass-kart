# Authentication Refactoring - Testing Checklist

## Setup
- [ ] No TypeScript errors in the build

## Login Flow
- [ ] Can log in with admin account (e.g., `admin@klasskart.local` with a set password)
- [ ] Can log in with regular user account
- [ ] After login, redirects to `/admin/teachers` if admin, `/dashboard` if user
- [ ] Auth state updates immediately (no page reload needed)
- [ ] localStorage contains token, userId, user, and role after login

## Header UI
- [ ] Header shows "Log in" and "Sign Up" when logged out
- [ ] Header shows "Dashboard" and "Logout" when logged in as user
- [ ] Header shows "Admin Panel" and "Logout" when logged in as admin
- [ ] Header shows "Become a Teacher" link when logged in as non-admin
- [ ] Header hides "Become a Teacher" link when logged in as admin
- [ ] No flicker when page refreshes (auth buttons appear smoothly)
- [ ] Header properly reflects role changes immediately

## Logout Flow
- [ ] Clicking logout clears auth state
- [ ] Redirects to `/login` after logout
- [ ] Header immediately shows login buttons (no reload needed)
- [ ] localStorage is cleared after logout

## Protected Routes
- [ ] `/dashboard` redirects unauthenticated users to `/login`
- [ ] `/teach` redirects unauthenticated users to `/login`
- [ ] `/admin/teachers` redirects unauthenticated users to `/login`
- [ ] `/admin/teachers` redirects non-admin users to `/`
- [ ] `/teach` allows logged-in non-admin users access
- [ ] `/dashboard` allows logged-in users access

## Become a Teacher Page
- [ ] "Become a Teacher" link only accessible when logged in
- [ ] Unauthenticated users navigating to `/teach` redirect to `/login`
- [ ] Form shows existing application status if user already applied
- [ ] Form hides when application status is PENDING or APPROVED
- [ ] Application submit sends correct token in Authorization header
- [ ] After submit, redirects to `/dashboard`

## Page Refresh (Critical)
- [ ] Refresh `/dashboard` → stays on page (no redirect loop)
- [ ] Refresh `/teach` → stays on page (no redirect loop)
- [ ] Refresh `/admin/teachers` (as admin) → stays on page
- [ ] Refresh `/admin/teachers` (as user) → redirects to `/`
- [ ] Refresh `/` → shows correct auth state in header
- [ ] No flicker/layout shift on refresh

## User Switch (Cross-Tab)
- [ ] Open app in two tabs logged in as different users
- [ ] Log out in tab A → tab B's header updates immediately (storage event)
- [ ] Log in as different user in tab A → tab B shows new user's role
- [ ] AdminRole checks across tabs remain consistent

## Error Handling
- [ ] Invalid credentials on login show error message
- [ ] Network error on login shows user-friendly message
- [ ] Protected route guards handle missing/invalid tokens gracefully

## Browser DevTools
- [ ] localStorage contains: token, userId, user (JSON), role
- [ ] No errors in console on initial load
- [ ] No errors after logout
- [ ] No errors on page refresh

---

## Manual Test Scenario (Happy Path)

1. **Start fresh**
   - Open app in incognito window
   - Should show "Log in" and "Sign Up"
   - Navigate to `/dashboard` → redirect to `/login`

2. **Log in as user**
   - Click "Log in"
   - Enter user credentials (or create via register)
   - Should redirect to `/dashboard`
   - Header should show "Dashboard" and "Logout"
   - Header should show "Become a Teacher" link

3. **Navigate protected route**
   - Click "Become a Teacher" link
   - Should load `/teach` with form (if no existing app)
   - Submit application
   - Should see success message and redirect to `/dashboard`

4. **Refresh and verify**
   - Refresh page on `/dashboard`
   - Should NOT redirect (auth persists)
   - Header should show same state as before refresh

5. **Log out**
   - Click "Logout" button
   - Should redirect to `/login`
   - Header should show "Log in" and "Sign Up"
   - localStorage should be empty

6. **Admin scenario (optional)**
   - Repeat with admin credentials
   - Should redirect to `/admin/teachers` on login
   - Header should show "Admin Panel" link
   - Navigate to `/teach` as admin → should redirect to `/`

---

## Notes
- The old `AdminRoute` and `UserRoute` components are no longer used
- `auth.ts` helpers (`isAuthenticated`, `clearAuth`) still exist but are not used in the refactored code
- AuthContext handles cross-tab sync via storage events
- `ProtectedRoute` waits for hydration (`loading=false`) before rendering redirects
