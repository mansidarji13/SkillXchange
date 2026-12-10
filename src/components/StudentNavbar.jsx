
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  LogOut,
  Star,
  Bell,
} from "lucide-react";

function StudentNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileImage, setProfileImage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    const fetchUnreadCount = async () => {
      try {
        const response = await fetch(
          "http://127.0.0.1:5000/api/notifications/unread-count",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();
        setUnreadCount(data.unread_count || 0);
      } catch (error) {
        console.error("Unable to load unread notification count:", error);
      }
    };

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 10000);

    return () => clearInterval(interval);
  }, []);

  // Fetch logged-in user's profile image
  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    const fetchProfileImage = async () => {
      try {
        const response = await fetch(
          "http://127.0.0.1:5000/api/profile/me/",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        setProfileImage(data.profile?.profile_image || "");
      } catch (error) {
        console.error("Unable to load profile image:", error);
      }
    };

    fetchProfileImage();
  }, []);

  const navigate = useNavigate();

  const storedUser = localStorage.getItem("user");

  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    console.error("Unable to read logged-in user:", error);
  }

  const userName = user?.full_name || "User";
  const userRole = user?.role || "Learner";
  const avatarLetter = userName.charAt(0).toUpperCase();


  const navItems = [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Browse Skills", path: "/browse-skills" },
    { label: "Matches", path: "/matches" },
    { label: "Requests", path: "/requests" },
    { label: "Messages", path: "/messages" },
    { label: "Sessions", path: "/sessions" },
  ];

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    setMenuOpen(false);
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition ${
      isActive
        ? "text-violet-600"
        : "text-slate-500 hover:text-violet-600"
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `rounded-xl px-4 py-3 text-sm font-semibold transition ${
      isActive
        ? "bg-violet-50 text-violet-600"
        : "text-slate-600 hover:bg-slate-50 hover:text-violet-600"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        {/* Logo */}
        <Link
          to="/dashboard"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xl font-black text-white shadow-lg shadow-violet-500/20">
            X
          </div>

          <div className="text-xl font-black tracking-tight text-slate-900">
            Skill<span className="text-violet-600">X</span>change
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 xl:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={navLinkClass}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>


        {/* Reviews, Notifications, Profile, Logout and Mobile Menu */}
        <div className="flex items-center gap-3">

          {/* Reviews Icon */}
          <NavLink
            to="/reviews"
            title="Reviews"
            aria-label="Reviews"
            className={({ isActive }) =>
              `flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isActive
                  ? "bg-violet-100 text-violet-700"
                  : "text-slate-500 hover:bg-violet-50 hover:text-violet-600"
              }`
            }
          >
            <Star size={21} />
          </NavLink>

          {/* Notifications Icon */}
          <NavLink
            to="/notifications"
            title="Notifications"
            aria-label="Notifications"
            className={({ isActive }) =>
              `relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isActive
                  ? "bg-violet-100 text-violet-700"
                  : "text-slate-500 hover:bg-violet-50 hover:text-violet-600"
              }`
            }
          >
            <Bell size={21} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </NavLink>

          <Link
            to="/profile"
            onClick={closeMenu}
            className="hidden items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-slate-50 sm:flex"
          >

            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-base font-bold text-white">
              {profileImage ? (
                <img
                  src={
                    profileImage.startsWith("http")
                      ? profileImage
                      : `http://127.0.0.1:5000${profileImage}`
                  }
                  alt={userName}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                avatarLetter
              )}
            </div>

            <div className="hidden text-left md:block">
              <p className="text-sm font-semibold text-slate-800">
                {userName}
              </p>
              <p className="text-xs text-slate-400">{userRole}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600 md:flex"
          >
            <LogOut size={17} />
            Logout
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 xl:hidden"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-5 py-4 shadow-lg xl:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenu}
                className={mobileNavLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link
            to="/profile"
            onClick={closeMenu}
            className="mt-3 flex items-center gap-3 border-t border-slate-100 px-4 pt-4"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white">
              {profileImage ? (
                <img
                  src={
                    profileImage.startsWith("http")
                      ? profileImage
                      : `http://127.0.0.1:5000${profileImage}`
                  }
                  alt={userName}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                avatarLetter
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                {userName}
              </p>
              <p className="text-xs text-slate-400">{userRole}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-xl border-t border-slate-100 px-4 pt-4 text-sm font-semibold text-red-500"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}

export default StudentNavbar;
