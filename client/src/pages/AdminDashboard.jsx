import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  Clock3,
  CheckCircle2,
  XCircle,
  GraduationCap,
  LoaderCircle,
  AlertCircle,
  Check,
  X,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Power,
  BookOpen,
  Activity,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";
import api from "../lib/api";
import logo from "../assets/logo.png";

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const section = location.hash.replace("#", "") || "overview";

  const validSections = [
    "overview",
    "students",
    "teachers",
    "approvals",
    "user-management",
  ];

  const activeSection = validSections.includes(section)
    ? section
    : "overview";

  const isOverview = activeSection === "overview";

  const [users, setUsers] = useState([]);
  const [overview, setOverview] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filter, setFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [statusTarget, setStatusTarget] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [overviewRes, usersRes] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/users"),
      ]);

      setOverview(overviewRes.data.overview || null);
      setRecentUsers(overviewRes.data.recentUsers || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setSearch("");
    setActiveFilter("all");

    if (activeSection === "students") {
      setRoleFilter("student");
      setFilter("all");
    } else if (activeSection === "teachers") {
      setRoleFilter("teacher");
      setFilter("all");
    } else if (activeSection === "approvals") {
      setRoleFilter("all");
      setFilter("pending");
    } else {
      setRoleFilter("all");
      setFilter("all");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeSection]);

  const getStatus = (user) => user.approvalStatus || "approved";

  const showMessage = (message) => {
    setSuccess(message);
    setError("");
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const status = getStatus(user);

      const matchesStatus =
        filter === "all" || status === filter;

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && user.isActive !== false) ||
        (activeFilter === "inactive" && user.isActive === false);

      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        (user.name || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query);

      return (
        matchesStatus &&
        matchesRole &&
        matchesActive &&
        matchesSearch
      );
    });
  }, [users, filter, roleFilter, activeFilter, search]);

  const handleApprove = async (userId) => {
    setActionLoading(userId);
    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/admin/users/${userId}/approve`
      );

      showMessage(
        response.data.message || "Account approved successfully."
      );

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to approve account."
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;

    setActionLoading(rejectTarget._id);
    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/admin/users/${rejectTarget._id}/reject`,
        { reason: reason.trim() }
      );

      setRejectTarget(null);
      setReason("");

      showMessage(
        response.data.message || "Account rejected successfully."
      );

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to reject account."
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;

    const user = statusTarget;
    const nextStatus = user.isActive === false;

    setActionLoading(user._id);
    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/admin/users/${user._id}/status`,
        { isActive: nextStatus }
      );

      setStatusTarget(null);

      showMessage(
        response.data.message ||
          `Account ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update account status."
      );
    } finally {
      setActionLoading("");
    }
  };

  const topStats = [
    {
      label: "Students",
      value: overview?.students,
      icon: GraduationCap,
      color: "text-[#087E78]",
      bg: "bg-[#E6F4F2]",
      link: "/admin#students",
    },
    {
      label: "Teachers",
      value: overview?.teachers,
      icon: BookOpen,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      link: "/admin#teachers",
    },
    {
      label: "Pending",
      value: overview?.pending,
      icon: Clock3,
      color: "text-amber-600",
      bg: "bg-amber-50",
      link: "/admin#approvals",
    },
    {
      label: "Total Accounts",
      value: overview?.totalUsers,
      icon: Users,
      color: "text-slate-700",
      bg: "bg-slate-100",
      link: "/admin#user-management",
    },
  ];

  const secondaryStats = [
    {
      label: "Approved",
      value: overview?.approved,
      icon: UserCheck,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Rejected",
      value: overview?.rejected,
      icon: UserX,
      color: "text-rose-600",
      bg: "bg-rose-50",
    },
    {
      label: "Active",
      value: overview?.activeUsers,
      icon: Activity,
      color: "text-[#087E78]",
      bg: "bg-[#E6F4F2]",
    },
    {
      label: "Inactive",
      value: overview?.inactiveUsers,
      icon: XCircle,
      color: "text-slate-600",
      bg: "bg-slate-100",
    },
  ];

  const total = overview?.totalUsers || 0;
  const approvedCount = overview?.approved || 0;
  const pendingCount = overview?.pending || 0;
  const rejectedCount = overview?.rejected || 0;
  const activeCount = overview?.activeUsers || 0;

  const pct = (val) =>
    total ? Math.round((val / total) * 100) : 0;

  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const approvedRatio = total ? approvedCount / total : 0;
  const pendingRatio = total ? pendingCount / total : 0;
  const rejectedRatio = total ? rejectedCount / total : 0;

  const approvedDash = approvedRatio * donutCircumference;
  const pendingDash = pendingRatio * donutCircumference;
  const rejectedDash = rejectedRatio * donutCircumference;

  const pageTitles = {
    overview: "Admin Dashboard",
    students: "Students",
    teachers: "Teachers",
    approvals: "Approval Requests",
    "user-management": "User Management",
  };

  const tableTitles = {
    students: "Student Accounts",
    teachers: "Teacher Accounts",
    approvals: "Pending Approvals",
    "user-management": "All User Accounts",
  };

  const tableDescriptions = {
    students: "View and manage registered student accounts.",
    teachers: "View and manage registered teacher accounts.",
    approvals: "Review pending student and teacher registrations.",
    "user-management": "Manage all student and teacher accounts.",
  };

  return (
    <div className="min-h-screen space-y-6 rounded-2xl bg-page p-3 pb-10 sm:p-5 lg:p-6">

      {/* HEADER */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <img src={logo} alt="Logo" className="mb-3 h-14 w-14 object-contain" />

          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck size={18} />

            <span className="text-[11px] font-bold uppercase tracking-[0.15em]">
              Campus Administration
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
            {pageTitles[activeSection]}
          </h1>

          <nav className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
            <button
              onClick={() => navigate("/admin#overview")}
              className="transition hover:text-primary"
            >
              Home
            </button>

            <ChevronRight size={13} />

            <span className="font-semibold text-primary">
              {pageTitles[activeSection]}
            </span>
          </nav>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center justify-center gap-2 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text-secondary shadow-sm transition hover:border-primary/30 hover:bg-primary-light hover:text-primary disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError("")}
        />
      )}

      {success && (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess("")}
        />
      )}

      {/* OVERVIEW */}
      {isOverview && (
        <>
          {/* KPI CARDS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {topStats.map((stat) => {
              const Icon = stat.icon;

              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => navigate(stat.link)}
                  className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg} ${stat.color}`}>
                    <Icon size={24} />
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-text-secondary">
                      {stat.label}
                    </p>

                    <p className="mt-1 text-2xl font-extrabold text-text-primary">
                      {loading ? "—" : stat.value ?? 0}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>

          {/* ANALYTICS */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">

            {/* ACTIVITY CHART */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm xl:col-span-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-bold text-text-primary">
                    Account Activity
                  </h2>

                  <p className="mt-1 text-xs text-text-secondary">
                    Current account overview
                  </p>
                </div>

                <MoreHorizontal size={19} className="text-text-secondary" />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <div>
                    <p className="text-xs text-text-secondary">
                      Active Accounts
                    </p>
                    <p className="font-bold text-text-primary">
                      {activeCount}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <div>
                    <p className="text-xs text-text-secondary">
                      Pending Review
                    </p>
                    <p className="font-bold text-text-primary">
                      {pendingCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <svg
                  viewBox="0 0 360 155"
                  className="h-40 w-full"
                  role="img"
                  aria-label="Account activity illustration"
                >
                  {[25, 60, 95, 130].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="360"
                      y2={y}
                      stroke="currentColor"
                      opacity="0.1"
                      strokeDasharray="4 4"
                    />
                  ))}

                  <path
                    d="M0,130 C35,75 65,115 100,65 C135,25 170,40 210,70 C245,95 280,25 320,32 C340,36 352,48 360,54 L360,135 L0,135 Z"
                    fill="#087E78"
                    fillOpacity="0.13"
                  />

                  <path
                    d="M0,130 C35,75 65,115 100,65 C135,25 170,40 210,70 C245,95 280,25 320,32 C340,36 352,48 360,54"
                    fill="none"
                    stroke="#087E78"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  <path
                    d="M0,135 C30,90 55,95 85,118 C120,132 155,70 190,82 C225,94 255,55 290,72 C320,86 342,60 360,78"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="mt-1 flex justify-between text-[11px] text-text-secondary">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                    (day) => (
                      <span key={day}>{day}</span>
                    )
                  )}
                </div>
              </div>

              <p className="mt-3 text-[11px] text-text-secondary">
                Illustrative activity chart. Live daily activity data is not currently connected.
              </p>
            </div>

            {/* DISTRIBUTION */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm xl:col-span-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-text-primary">
                    Account Distribution
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Approval status breakdown
                  </p>
                </div>

                <MoreHorizontal size={19} className="text-text-secondary" />
              </div>

              <div className="mt-5 space-y-5">
                {[
                  {
                    label: "Approved",
                    value: approvedCount,
                    color: "bg-primary",
                  },
                  {
                    label: "Pending",
                    value: pendingCount,
                    color: "bg-amber-500",
                  },
                  {
                    label: "Rejected",
                    value: rejectedCount,
                    color: "bg-rose-500",
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-text-secondary">
                        {item.label}
                      </span>

                      <span className="font-bold text-text-primary">
                        {item.value} ({pct(item.value)}%)
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-page">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                        style={{
                          width: `${pct(item.value)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl bg-primary-light p-4">
                <p className="text-xs font-semibold text-primary">
                  Total registered accounts
                </p>
                <p className="mt-1 text-2xl font-extrabold text-text-primary">
                  {loading ? "—" : total}
                </p>
              </div>
            </div>

            {/* DONUT */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm xl:col-span-3">
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  Approvals
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Overall account status
                </p>
              </div>

              <div className="mt-4 flex justify-center">
                <div className="relative">
                  <svg viewBox="0 0 170 170" className="h-40 w-40">
                    <circle
                      cx="85"
                      cy="85"
                      r={donutRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="19"
                    />

                    <circle
                      cx="85"
                      cy="85"
                      r={donutRadius}
                      fill="none"
                      stroke="#087E78"
                      strokeWidth="19"
                      strokeDasharray={`${approvedDash} ${donutCircumference}`}
                      transform="rotate(-90 85 85)"
                    />

                    <circle
                      cx="85"
                      cy="85"
                      r={donutRadius}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="19"
                      strokeDasharray={`${pendingDash} ${donutCircumference}`}
                      strokeDashoffset={-approvedDash}
                      transform="rotate(-90 85 85)"
                    />

                    <circle
                      cx="85"
                      cy="85"
                      r={donutRadius}
                      fill="none"
                      stroke="#F43F5E"
                      strokeWidth="19"
                      strokeDasharray={`${rejectedDash} ${donutCircumference}`}
                      strokeDashoffset={-(approvedDash + pendingDash)}
                      transform="rotate(-90 85 85)"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-text-primary">
                      {loading ? "—" : total}
                    </span>
                    <span className="text-[10px] font-semibold text-text-secondary">
                      Accounts
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-2 border-t border-border pt-4">
                {[
                  { label: "Approved", value: approvedCount, color: "bg-primary" },
                  { label: "Pending", value: pendingCount, color: "bg-amber-500" },
                  { label: "Rejected", value: rejectedCount, color: "bg-rose-500" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 text-text-secondary">
                      <span className={`h-2 w-2 rounded-full ${item.color}`} />
                      {item.label}
                    </div>

                    <span className="font-bold text-text-primary">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BOTTOM SECTION */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">

            {/* ACCOUNT STATES */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm xl:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-text-primary">
                  Account States
                </h2>

                <button
                  onClick={() => navigate("/admin#user-management")}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Manage
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {secondaryStats.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-xl border border-border bg-page p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-text-secondary">
                          {item.label}
                        </span>

                        <span className={`rounded-lg p-1.5 ${item.bg} ${item.color}`}>
                          <Icon size={14} />
                        </span>
                      </div>

                      <p className="mt-2 text-xl font-extrabold text-text-primary">
                        {loading ? "—" : item.value ?? 0}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-amber-700">
                  <Clock3 size={17} />
                  <p className="text-xs font-bold">
                    Approval Requests
                  </p>
                </div>

                <p className="mt-2 text-2xl font-extrabold text-amber-900">
                  {pendingCount}
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Registrations waiting for admin review.
                </p>

                <button
                  onClick={() => navigate("/admin#approvals")}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700"
                >
                  Review Requests
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* RECENT REGISTRATIONS */}
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm xl:col-span-8">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-text-primary">
                    Recent Registrations
                  </h2>

                  <p className="mt-1 text-xs text-text-secondary">
                    Latest registered accounts
                  </p>
                </div>

                <span className="rounded-full bg-primary-light px-3 py-1.5 text-xs font-bold text-primary">
                  {recentUsers.length} Latest
                </span>
              </div>

              {loading ? (
                <Loading />
              ) : recentUsers.length === 0 ? (
                <EmptyState message="No registrations found." />
              ) : (
                <div className="divide-y divide-border">
                  {recentUsers.map((user) => (
                    <div
                      key={user._id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-page/70"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar user={user} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-text-primary">
                            {user.name}
                          </p>

                          <p className="truncate text-xs text-text-secondary">
                            {user.email}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold capitalize text-text-secondary">
                              {user.role}
                            </span>

                            <StatusBadge status={getStatus(user)} />
                            <ActiveBadge active={user.isActive !== false} />
                          </div>
                        </div>
                      </div>

                      {["student", "teacher"].includes(user.role) && (
                        <button
                          type="button"
                          disabled={!!actionLoading}
                          onClick={() => setStatusTarget(user)}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                            user.isActive === false
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-orange-50 text-orange-700 hover:bg-orange-100"
                          }`}
                        >
                          <Power size={14} />
                          {user.isActive === false ? "Activate" : "Deactivate"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* STUDENTS / TEACHERS / APPROVALS / USER MANAGEMENT */}
      {!isOverview && (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

          {/* TABLE HEADER */}
          <div className="border-b border-border p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                    {tableTitles[activeSection]}
                  </h2>

                  <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
                    {filteredUsers.length}
                  </span>
                </div>

                <p className="mt-1 text-sm text-text-secondary">
                  {tableDescriptions[activeSection]}
                </p>
              </div>

              {/* SEARCH AND FILTERS */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex items-center gap-2 rounded-xl border border-border bg-page px-3 py-2.5 transition focus-within:border-primary">
                  <Search size={16} className="text-text-secondary" />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-secondary sm:w-44"
                  />
                </div>

                {(activeSection === "approvals" ||
                  activeSection === "user-management") && (
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary"
                  >
                    <option value="all">All roles</option>
                    <option value="student">Students</option>
                    <option value="teacher">Teachers</option>
                  </select>
                )}

                <select
                  value={activeFilter}
                  onChange={(e) => setActiveFilter(e.target.value)}
                  className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary"
                >
                  <option value="all">All states</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            {/* APPROVAL FILTERS */}
            {activeSection !== "approvals" && (
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { value: "all", label: "All Accounts" },
                  { value: "pending", label: "Pending" },
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                ].map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setFilter(item.value)}
                    className={`rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                      filter === item.value
                        ? "bg-primary text-white shadow-sm"
                        : "bg-page text-text-secondary hover:bg-primary-light hover:text-primary"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TABLE BODY */}
          {loading ? (
            <Loading />
          ) : filteredUsers.length === 0 ? (
            <EmptyState message="No matching accounts found." />
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-page">
                    <tr className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                      <th className="px-6 py-4">Account</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4">Approval</th>
                      <th className="px-6 py-4">Account Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {filteredUsers.map((user) => (
                      <tr
                        key={user._id}
                        className="transition hover:bg-page/70"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar user={user} />

                            <div className="min-w-0">
                              <p className="font-bold text-text-primary">
                                {user.name}
                              </p>

                              <p className="max-w-48 truncate text-xs text-text-secondary">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-lg bg-page px-3 py-1.5 text-xs font-semibold capitalize text-text-secondary">
                            {user.role}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={getStatus(user)} />
                        </td>

                        <td className="px-6 py-4">
                          <ActiveBadge active={user.isActive !== false} />
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-1">
                            {getStatus(user) !== "approved" && (
                              <>
                                <ActionButton
                                  title="Approve"
                                  disabled={!!actionLoading}
                                  onClick={() => handleApprove(user._id)}
                                  icon={<Check size={16} />}
                                  color="green"
                                />

                                <ActionButton
                                  title="Reject"
                                  disabled={!!actionLoading}
                                  onClick={() => {
                                    setRejectTarget(user);
                                    setReason("");
                                  }}
                                  icon={<X size={16} />}
                                  color="red"
                                />
                              </>
                            )}

                            <button
                              type="button"
                              disabled={!!actionLoading}
                              onClick={() => setStatusTarget(user)}
                              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                                user.isActive === false
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-orange-50 text-orange-700 hover:bg-orange-100"
                              }`}
                            >
                              <Power size={14} />
                              {user.isActive === false
                                ? "Activate"
                                : "Deactivate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}
              <div className="divide-y divide-border md:hidden">
                {filteredUsers.map((user) => (
                  <div key={user._id} className="space-y-4 p-5">
                    <div className="flex items-start gap-3">
                      <Avatar user={user} />

                      <div className="min-w-0 flex-1">
                        <p className="break-words font-bold text-text-primary">
                          {user.name}
                        </p>

                        <p className="mt-1 break-all text-xs text-text-secondary">
                          {user.email}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                          <span className="rounded-lg bg-page px-2 py-1 text-[11px] font-semibold capitalize text-text-secondary">
                            {user.role}
                          </span>

                          <StatusBadge status={getStatus(user)} />
                          <ActiveBadge active={user.isActive !== false} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {getStatus(user) !== "approved" && (
                        <>
                          <button
                            disabled={!!actionLoading}
                            onClick={() => handleApprove(user._id)}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
                          >
                            <Check size={16} />
                            Approve
                          </button>

                          <button
                            disabled={!!actionLoading}
                            onClick={() => {
                              setRejectTarget(user);
                              setReason("");
                            }}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-bold text-rose-600 disabled:opacity-50"
                          >
                            <X size={16} />
                            Reject
                          </button>
                        </>
                      )}

                      <button
                        disabled={!!actionLoading}
                        onClick={() => setStatusTarget(user)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold disabled:opacity-50 ${
                          user.isActive === false
                            ? "bg-emerald-600 text-white"
                            : "bg-orange-600 text-white"
                        }`}
                      >
                        <Power size={16} />
                        {user.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* ACTIVATE / DEACTIVATE MODAL */}
      {statusTarget && (
        <Modal
          onClose={() => {
            if (!actionLoading) setStatusTarget(null);
          }}
        >
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${
              statusTarget.isActive === false
                ? "bg-emerald-50 text-emerald-600"
                : "bg-orange-50 text-orange-600"
            }`}
          >
            <Power size={24} />
          </div>

          <h2 className="mt-4 text-xl font-bold text-text-primary">
            {statusTarget.isActive === false
              ? "Activate Account?"
              : "Deactivate Account?"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Are you sure you want to{" "}
            {statusTarget.isActive === false
              ? "activate"
              : "deactivate"}{" "}
            <strong className="text-text-primary">
              {statusTarget.name}
            </strong>
            &apos;s account?
          </p>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setStatusTarget(null)}
              disabled={!!actionLoading}
              className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-text-secondary transition hover:bg-page disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={handleToggleStatus}
              disabled={!!actionLoading}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${
                statusTarget.isActive === false
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-orange-600 hover:bg-orange-700"
              }`}
            >
              {actionLoading === statusTarget._id ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Power size={17} />
              )}

              {statusTarget.isActive === false
                ? "Confirm Activate"
                : "Confirm Deactivate"}
            </button>
          </div>
        </Modal>
      )}

      {/* REJECT MODAL */}
      {rejectTarget && (
        <Modal
          onClose={() => {
            if (!actionLoading) {
              setRejectTarget(null);
              setReason("");
            }
          }}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={23} />
          </div>

          <h2 className="mt-4 text-xl font-bold text-text-primary">
            Reject Account
          </h2>

          <p className="mt-1 text-sm text-text-secondary">
            Reject registration for {rejectTarget.name}.
          </p>

          <label className="mb-2 mt-5 block text-sm font-semibold text-text-primary">
            Rejection reason (optional)
          </label>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Explain why this account is being rejected..."
            className="w-full resize-none rounded-xl border border-border bg-page p-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
          />

          <div className="mt-2 flex justify-between text-xs text-text-secondary">
            <span>Visible to the user.</span>
            <span>{reason.length}/500</span>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => {
                setRejectTarget(null);
                setReason("");
              }}
              disabled={!!actionLoading}
              className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-text-secondary transition hover:bg-page disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={handleReject}
              disabled={!!actionLoading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              {actionLoading === rejectTarget._id ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <X size={17} />
              )}

              Confirm Reject
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Alert({ type, message, onClose }) {
  const isError = type === "error";

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        isError
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {isError ? (
        <AlertCircle size={19} />
      ) : (
        <CheckCircle2 size={19} />
      )}

      <span className="flex-1">{message}</span>

      <button onClick={onClose} aria-label="Close alert">
        <X size={17} />
      </button>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <LoaderCircle size={30} className="animate-spin text-primary" />
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
        <Users size={26} />
      </div>

      <p className="mt-4 text-sm font-semibold text-text-primary">
        {message}
      </p>

      <p className="mt-1 text-xs text-text-secondary">
        Try changing your search or filters.
      </p>
    </div>
  );
}

function Avatar({ user }) {
  const initial = (user?.name || "U").charAt(0).toUpperCase();

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
      {initial}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    approved: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    rejected: "bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
        styles[status] || styles.approved
      }`}
    >
      {status}
    </span>
  );
}

function ActiveBadge({ active }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        active
          ? "bg-primary-light text-primary"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function ActionButton({ title, disabled, onClick, icon, color }) {
  const styles =
    color === "green"
      ? "text-emerald-600 hover:bg-emerald-50"
      : "text-rose-600 hover:bg-rose-50";

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg p-2 transition disabled:opacity-40 ${styles}`}
    >
      {icon}
    </button>
  );
}

function Modal({ children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        {children}
      </div>
    </div>
  );
}

export default AdminDashboard;