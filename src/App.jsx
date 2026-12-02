import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import AppLayout from "./components/AppLayout";
import { PageLoader } from "./components/ui";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Onboarding from "./pages/Onboarding";
import Today from "./pages/Today";
import Discover from "./pages/Discover";
import RecipeDetail from "./pages/RecipeDetail";
import Favorites from "./pages/Favorites";
import ProfilePage from "./pages/Profile";

/** Signed-in users only; users without a profile are sent to onboarding first. */
function RequireAuth({ children, needsProfile = true }) {
  const { user, profileComplete, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (needsProfile && !profileComplete) return <Navigate to="/onboarding" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user, profileComplete, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={profileComplete ? "/" : "/onboarding"} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<GuestOnly><SignIn /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><SignUp /></GuestOnly>} />
      <Route path="/onboarding" element={<RequireAuth needsProfile={false}><Onboarding /></RequireAuth>} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Today />} />
        <Route path="discover" element={<Discover />} />
        <Route path="recipes/:id" element={<RecipeDetail />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
