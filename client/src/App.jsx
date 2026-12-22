
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  CheckSquare,
  FileText,
  BookOpen,
  Users,
  Wallet,
  UserCircle,
  Bell,
  Bot,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  MoreHorizontal,
  X,
  Sparkles,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import {
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import Tasks from "./pages/Tasks";
import Exams from "./pages/Exams";
import Assignments from "./pages/Assignments";
import Notes from "./pages/Notes";
import Community from "./pages/Community";
import Expenses from "./pages/Expenses";
import Profile from "./pages/Profile";
import AI from "./pages/AI";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import Notifications from "./pages/Notifications";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherAssignments from "./pages/TeacherAssignments";
import TeacherSubmissions from "./pages/TeacherSubmissions";

import api from "./lib/api";
import { useAuth } from "./context/AuthContext";
import logo from "./assets/logo.png";

const studentNavigation = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Timetable", path: "/timetable", icon: CalendarDays },
  { name: "My Tasks", path: "/tasks", icon: CheckSquare },
  { name: "Exams", path: "/exams", icon: FileText },
  { name: "Assignments", path: "/assignments", icon: BookOpen },
  { name: "Community", path: "/community", icon: Users },
  { name: "Student Assistant", path: "/ai", icon: Bot },
  { name: "Expenses", path: "/expenses", icon: Wallet },
];

const teacherNavigation = [
  { name: "Overview", path: "/teacher", icon: LayoutDashboard },
  { name: "Assignments", path: "/teacher/assignments", icon: BookOpen },
  { name: "Submissions", path: "/teacher/submissions", icon: ClipboardCheck },
];

const adminNavigation = [
  { name: "Overview", path: "/admin#overview", icon: LayoutDashboard },
  { name: "Students", path: "/admin#students", icon: GraduationCap },
  { name: "Teachers", path: "/admin#teachers", icon: Users },
  { name: "Approvals", path: "/admin#approvals", icon: UserCheck },
  {
    name: "User Management",
    path: "/admin#user-management",
    icon: ShieldCheck,
  },
];

function App() {
  const location = useLocation();
  const { pathname, hash } = location;
  const navigate = useNavigate();

  const { user, loading: authLoading, logout } = useAuth();

  const [unreadCount, setUnreadCount] = useState(0);
  const [profilePhoto, setProfilePhoto] = useState("");
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const role = user?.role;

  const navigation =
    role === "admin"
      ? adminNavigation
      : role === "teacher"
        ? teacherNavigation
        : studentNavigation;

  const homePath =
    role === "admin" ? "/admin" : role === "teacher" ? "/teacher" : "/";

  const mobilePrimaryNavigation = navigation.slice(0, 4);
  const mobileMoreNavigation = navigation.slice(4);

  const isNavigationActive = (path) => {
    const [itemPath, itemHash] = path.split("#");

    if (role === "admin") {
      return pathname === itemPath && hash === `#${itemHash}`;
    }

    return pathname === itemPath;
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setMobileMoreOpen(false);

    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (
      pathname === "/login" ||
      pathname === "/register" ||
      authLoading ||
      !user
    ) {
      return;
    }

    let active = true;

    const fetchHeaderData = async () => {
      const results = await Promise.allSettled([
        api.get("/notifications/unread-count"),
        api.get("/users/me"),
      ]);

      if (!active) return;

      if (results[0].status === "fulfilled") {
        setUnreadCount(results[0].value.data.count || 0);
      }

      if (results[1].status === "fulfilled") {
        const response = results[1].value.data;
        const currentUser = response.data || response.user || response;
        setProfilePhoto(currentUser.avatar || "");
      }
    };

    fetchHeaderData();

    return () => {
      active = false;
    };
  }, [pathname, user, authLoading]);

  if (pathname === "/login" || pathname === "/register") {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen overflow-x-hidden bg-page text-text-primary">

        {/* Desktop Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-64 flex-col overflow-y-auto border-r border-border bg-surface px-5 py-6 lg:flex">

          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
              <img
                src={logo}
                alt="Edunexa Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <span className="text-2xl font-extrabold tracking-tight text-text-primary">
              Edu<span className="text-primary">nexa</span>
            </span>
          </div>

          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-text-secondary">
            {role === "admin"
              ? "Administration"
              : role === "teacher"
                ? "Teacher Workspace"
                : "Workspace"}
          </p>

          <nav className="flex-1 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isCurrent = isNavigationActive(item.path);

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={() =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                      isCurrent
                        ? "bg-primary-light text-primary"
                        : "text-text-secondary hover:bg-page hover:text-text-primary"
                    }`
                  }
                >
                  <Icon size={19} />
                  <span className="flex-1">{item.name}</span>

                  {item.name === "Student Assistant" && (
                    <span className="flex items-center gap-1 rounded-full bg-ai-light px-2 py-1 text-[9px] font-bold text-ai">
                      <Sparkles size={11} />
                      AI
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {role !== "admin" && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-primary-light text-primary"
                    : "text-text-secondary hover:bg-page hover:text-text-primary"
                }`
              }
            >
              <UserCircle size={19} />
              Profile
            </NavLink>
          )}

          <div className="mt-5 rounded-2xl bg-brand-gradient p-4 text-white shadow-sm">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <GraduationCap size={20} />
            </div>

            <p className="text-sm font-bold">
              {role === "admin"
                ? "Manage Edunexa"
                : role === "teacher"
                  ? "Teach and Inspire!"
                  : "Keep learning!"}
            </p>

            <p className="mt-1 text-xs leading-5 text-white/80">
              {role === "admin"
                ? "Manage accounts, users and approvals."
                : role === "teacher"
                  ? "Manage assignments and review submissions."
                  : "Stay consistent and reach your academic goals."}
            </p>
          </div>

          {/* Desktop Logout */}
          <div className="mt-auto border-t border-border pt-4">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-500 transition-all duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <LogOut size={19} />
              )}

              <span>{loggingOut ? "Logging out..." : "Logout"}</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-h-screen min-w-0 lg:pl-64">
          <header className="fixed top-0 right-0 left-0 z-40 flex h-[68px] items-center justify-between border-b border-border/40 bg-white/85 px-4 shadow-sm backdrop-blur-lg sm:h-20 sm:px-6 lg:left-64 lg:px-8 xl:px-10">

            {/* Mobile Header Logo + Brand */}
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={logo}
                alt="Edunexa Logo"
                className="h-9 w-9 shrink-0 object-contain"
              />

              <div className="min-w-0">
                <p className="text-xs font-semibold capitalize text-text-secondary sm:text-sm">
                  {role || "Workspace"}
                </p>

                <p className="truncate text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
                  Edunexa <span className="text-primary">Portal</span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 sm:gap-5">
              {role !== "admin" && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/notifications")}
                    aria-label="Open notifications"
                    className="relative rounded-xl p-2.5 text-text-secondary transition-all duration-200 hover:bg-primary-light hover:text-primary"
                  >
                    <Bell size={21} />

                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    aria-label="Open profile"
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-page transition-all duration-200 hover:border-primary sm:h-10 sm:w-10"
                  >
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserCircle size={25} className="text-text-secondary" />
                    )}
                  </button>
                </>
              )}
            </div>
          </header>

          <div className="mx-auto min-h-screen w-full max-w-7xl min-w-0 px-4 pb-28 pt-[88px] sm:px-6 sm:pb-8 sm:pt-28 lg:px-8 xl:px-10">
            <Routes>
              <Route
                path="/"
                element={
                  role === "student" ? (
                    <ProtectedRoute allowedRoles={["student"]}>
                      <Dashboard />
                    </ProtectedRoute>
                  ) : (
                    <Navigate to={homePath} replace />
                  )
                }
              />

              <Route
                path="/timetable"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Timetable />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tasks"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Tasks />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/exams"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Exams />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/assignments"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Assignments />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/notes"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Notes />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/community"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Community />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/ai"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AI />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/expenses"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <Expenses />
                  </ProtectedRoute>
                }
              />

              {/* Teacher Routes */}
              <Route
                path="/teacher"
                element={
                  <ProtectedRoute allowedRoles={["teacher"]}>
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/teacher/assignments"
                element={
                  <ProtectedRoute allowedRoles={["teacher"]}>
                    <TeacherAssignments />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/teacher/submissions"
                element={
                  <ProtectedRoute allowedRoles={["teacher"]}>
                    <TeacherSubmissions />
                  </ProtectedRoute>
                }
              />

              {/* Admin Route */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={["student", "teacher"]}>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowedRoles={["student", "teacher"]}>
                    <Notifications />
                  </ProtectedRoute>
                }
              />

              <Route
                path="*"
                element={<Navigate to={homePath} replace />}
              />
            </Routes>
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur-lg lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-around">
            {mobilePrimaryNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = isNavigationActive(item.path);

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    navigate(item.path);
                    setMobileMoreOpen(false);
                  }}
                  className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition-all duration-200 ${
                    isActive ? "text-primary" : "text-text-secondary"
                  }`}
                >
                  <Icon size={21} strokeWidth={isActive ? 2.5 : 2} />
                  <span className="max-w-full truncate text-[10px] font-semibold">
                    {item.name === "Overview" ? "Home" : item.name}
                  </span>
                </button>
              );
            })}

            {mobileMoreNavigation.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMoreOpen((prev) => !prev)}
                className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition-all duration-200 ${
                  mobileMoreOpen ||
                  mobileMoreNavigation.some((item) =>
                    isNavigationActive(item.path),
                  )
                    ? "text-primary"
                    : "text-text-secondary"
                }`}
              >
                {mobileMoreOpen ? (
                  <X size={21} />
                ) : (
                  <MoreHorizontal size={21} />
                )}
                <span className="text-[10px] font-semibold">More</span>
              </button>
            )}

            {role !== "admin" && (
              <button
                type="button"
                onClick={() => {
                  navigate("/profile");
                  setMobileMoreOpen(false);
                }}
                className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition-all duration-200 ${
                  pathname === "/profile"
                    ? "text-primary"
                    : "text-text-secondary"
                }`}
              >
                <UserCircle size={21} />
                <span className="text-[10px] font-semibold">Profile</span>
              </button>
            )}
          </div>

          {mobileMoreOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl border border-border bg-surface p-3 shadow-xl">
              {mobileMoreNavigation.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {mobileMoreNavigation.map((item) => {
                    const Icon = item.icon;
                    const isActive = isNavigationActive(item.path);

                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setMobileMoreOpen(false);
                        }}
                        className={`flex flex-col items-center gap-2 rounded-xl p-3 text-center transition-all duration-200 ${
                          isActive
                            ? "bg-primary-light text-primary"
                            : "text-text-secondary hover:bg-page"
                        }`}
                      >
                        <Icon size={21} />
                        <span className="text-[10px] font-semibold">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-3 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-500 transition-all duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loggingOut ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : (
                    <LogOut size={19} />
                  )}

                  <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                </button>
              </div>
            </div>
          )}
        </nav>
      </div>
    </ProtectedRoute>
  );
}

export default App;
