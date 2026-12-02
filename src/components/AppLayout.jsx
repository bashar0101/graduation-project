import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { CalendarCheck, Compass, Heart, LogOut, UserRound } from "lucide-react";
import { Logo } from "./ui";
import { useAuth } from "../context/AuthContext";
import { LikesProvider } from "../context/LikesContext";

const NAV = [
  { to: "/", label: "Today", icon: CalendarCheck, end: true },
  { to: "/discover", label: "Discover", icon: Compass },
  { to: "/favorites", label: "Favourites", icon: Heart },
  { to: "/profile", label: "Profile", icon: UserRound },
];

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <LikesProvider>
      <div className="min-h-screen pb-20 md:pb-0">
        <header className="sticky top-0 z-30 border-b border-oat/80 bg-paper/85 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <NavLink to="/">
              <Logo />
            </NavLink>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              {NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      isActive ? "bg-leaf-700 text-white" : "text-muted hover:bg-oat hover:text-ink"
                    }`
                  }>
                  <Icon className="size-4" /> {label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-muted lg:inline">Hi, {user?.firstName}</span>
              <button className="btn-ghost px-2.5" onClick={() => { signOut(); navigate("/signin"); }} title="Sign out">
                <LogOut className="size-4" />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-oat bg-white/95 backdrop-blur md:hidden">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? "text-leaf-700" : "text-muted"}`
              }>
              <Icon className="size-5" /> {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </LikesProvider>
  );
}
