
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
  Search,
  Bell,
  Bot,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  UserCheck,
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
import api from "./lib/api";
import { useAuth } from "./context/AuthContext";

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
  { name: "User Management", path: "/admin#user-management", icon: ShieldCheck },
];

function App() {
  const location = useLocation();
  const { pathname, hash } = location;
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [unreadCount, setUnreadCount] = useState(0);
  const [profilePhoto, setProfilePhoto] = useState("");

  const role = user?.role;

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

  const navigation =
    role === "admin"
      ? adminNavigation
      : role === "teacher"
        ? teacherNavigation
        : studentNavigation;

  const homePath =
    role === "admin"
      ? "/admin"
      : role === "teacher"
        ? "/teacher"
        : "/";

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f9f8]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#f6f9f8] text-[#172b2a]">
        <aside className="fixed inset-y-0 left-0 z-30 flex h-screen w-64 flex-col overflow-y-auto border-r border-gray-100 bg-white px-5 py-6">
          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087e78] text-xl font-bold text-white">
              E
            </div>
            <span className="text-2xl font-extrabold">
              Edu<span className="text-[#087e78]">nexa</span>
            </span>
          </div>

          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-gray-400">
            {role === "admin"
              ? "Administration"
              : role === "teacher"
                ? "Teacher Workspace"
                : "Workspace"}
          </p>

          <nav className="flex-1 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const [itemPath, itemHash] = item.path.split("#");

              const isCurrent =
                role === "admin"
                  ? pathname === itemPath && hash === `#${itemHash}`
                  : pathname === itemPath;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={() =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                      isCurrent
                        ? "bg-[#e6f4f2] text-[#087e78]"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>

          {role !== "admin" && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-[#e6f4f2] text-[#087e78]"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
            >
              <UserCircle size={19} />
              Profile
            </NavLink>
          )}

          <div className="mt-5 rounded-2xl bg-[#087e78] p-4 text-white">
            <p className="text-sm font-bold">
              {role === "admin"
                ? "Manage Edunexa"
                : role === "teacher"
                  ? "Teach and Inspire!"
                  : "Keep learning!"}
            </p>
            <p className="mt-1 text-xs leading-5 text-teal-100">
              {role === "admin"
                ? "Manage accounts, users and approvals."
                : role === "teacher"
                  ? "Manage assignments and review submissions."
                  : "Stay consistent and reach your academic goals."}
            </p>
          </div>
        </aside>

        <main className="min-h-screen pl-64">
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-gray-100 bg-white/90 px-5 backdrop-blur-md sm:px-8 lg:px-10">
            <div>
              <p className="text-sm font-semibold capitalize text-gray-400">
                {role || "Workspace"}
              </p>
              <p className="font-bold">Edunexa</p>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              {role === "student" && (
                <div className="hidden items-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5 md:flex">
                  <Search size={18} className="text-gray-400" />
                  <input
                    placeholder="Search anything..."
                    className="w-40 bg-transparent text-sm outline-none"
                  />
                </div>
              )}

              {role !== "admin" && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/notifications")}
                    aria-label="Open notifications"
                    className="relative rounded-xl p-2.5 text-gray-500 transition hover:bg-gray-100 hover:text-[#087e78]"
                  >
                    <Bell size={21} />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    aria-label="Open profile"
                    className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-gray-100 bg-gray-50 transition hover:border-[#087e78]"
                  >
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserCircle size={25} className="text-gray-500" />
                    )}
                  </button>
                </>
              )}
            </div>
          </header>

          <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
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

              <Route path="/timetable" element={<ProtectedRoute allowedRoles={["student"]}><Timetable /></ProtectedRoute>} />
              <Route path="/tasks" element={<ProtectedRoute allowedRoles={["student"]}><Tasks /></ProtectedRoute>} />
              <Route path="/exams" element={<ProtectedRoute allowedRoles={["student"]}><Exams /></ProtectedRoute>} />
              <Route path="/assignments" element={<ProtectedRoute allowedRoles={["student"]}><Assignments /></ProtectedRoute>} />
              <Route path="/notes" element={<ProtectedRoute allowedRoles={["student"]}><Notes /></ProtectedRoute>} />
              <Route path="/community" element={<ProtectedRoute allowedRoles={["student"]}><Community /></ProtectedRoute>} />
              <Route path="/ai" element={<ProtectedRoute allowedRoles={["student"]}><AI /></ProtectedRoute>} />
              <Route path="/expenses" element={<ProtectedRoute allowedRoles={["student"]}><Expenses /></ProtectedRoute>} />

              <Route path="/teacher" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherDashboard /></ProtectedRoute>} />
              <Route path="/teacher/assignments" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherDashboard /></ProtectedRoute>} />
              <Route path="/teacher/submissions" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherDashboard /></ProtectedRoute>} />

              <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />

              <Route path="/profile" element={<ProtectedRoute allowedRoles={["student", "teacher"]}><Profile /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute allowedRoles={["student", "teacher"]}><Notifications /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to={homePath} replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}

export default App;
