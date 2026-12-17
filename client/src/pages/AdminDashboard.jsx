
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck, Users, Clock3, CheckCircle2, XCircle,
  GraduationCap, LoaderCircle, AlertCircle, Check, X,
  RefreshCw, LogOut, Search, UserCheck, UserX,
  CalendarDays, Mail, Power, UserRound,
  BookOpen, Activity, ChevronRight
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const section = location.hash.replace("#", "") || "overview";
  const validSections = ["overview", "students", "teachers", "approvals", "user-management"];
  const activeSection = validSections.includes(section) ? section : "overview";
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
      setError(err.response?.data?.message || "Unable to load admin dashboard.");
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

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const getStatus = (user) => user.approvalStatus || "approved";

  const showMessage = (message) => {
    setSuccess(message);
    setError("");
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const status = getStatus(user);
      const matchesStatus = filter === "all" || status === filter;
      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && user.isActive !== false) ||
        (activeFilter === "inactive" && user.isActive === false);

      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        (user.name || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query);

      return matchesStatus && matchesRole && matchesActive && matchesSearch;
    });
  }, [users, filter, roleFilter, activeFilter, search]);

  const handleApprove = async (userId) => {
    setActionLoading(userId);
    setError("");
    setSuccess("");

    try {
      const response = await api.patch(`/admin/users/${userId}/approve`);
      showMessage(response.data.message || "Account approved successfully.");
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to approve account.");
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
      showMessage(response.data.message || "Account rejected successfully.");
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reject account.");
    } finally {
      setActionLoading("");
    }
  };

  const openStatusConfirmation = (user) => {
    setStatusTarget(user);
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
      setError(err.response?.data?.message || "Unable to update account status.");
    } finally {
      setActionLoading("");
    }
  };

  const stats = [
    { label: "Total Accounts", value: overview?.totalUsers, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Students", value: overview?.students, icon: GraduationCap, color: "text-violet-600", bg: "bg-violet-50" },
    { label: "Teachers", value: overview?.teachers, icon: BookOpen, color: "text-cyan-600", bg: "bg-cyan-50" },
    { label: "Pending Approvals", value: overview?.pending, icon: Clock3, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Approved", value: overview?.approved, icon: UserCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Rejected", value: overview?.rejected, icon: UserX, color: "text-rose-600", bg: "bg-rose-50" },
    { label: "Active Accounts", value: overview?.activeUsers, icon: Activity, color: "text-teal-600", bg: "bg-teal-50" },
    { label: "Inactive Accounts", value: overview?.inactiveUsers, icon: XCircle, color: "text-slate-600", bg: "bg-slate-100" },
  ];

  const approvalItems = [
    { label: "Approved", value: overview?.approved || 0, color: "bg-emerald-500" },
    { label: "Pending", value: overview?.pending || 0, color: "bg-amber-400" },
    { label: "Rejected", value: overview?.rejected || 0, color: "bg-rose-500" },
  ];

  const total = overview?.totalUsers || 0;
  const percentage = (value) => total ? Math.round((value / total) * 100) : 0;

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
    <div className="space-y-7 pb-10">
      {/* HEADER */}
      <section className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-[#087e78]">
            <ShieldCheck size={19} />
            <span className="text-xs font-bold uppercase tracking-[0.18em]">
              Campus Administration
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {pageTitles[activeSection]}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {isOverview
              ? "Monitor and manage the EduNexa platform."
              : tableDescriptions[activeSection]}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </section>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}

      {/* OVERVIEW */}
      {isOverview && (
        <>
          <section>
            <h2 className="mb-4 font-bold text-slate-900">Platform Statistics</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div key={stat.label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                        <p className="mt-3 text-3xl font-extrabold text-slate-900">
                          {loading ? "—" : stat.value ?? 0}
                        </p>
                      </div>

                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.bg} ${stat.color}`}>
                        <Icon size={23} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
              <h2 className="font-bold text-slate-900">Account Overview</h2>
              <p className="mt-1 text-xs text-slate-400">Registration approval distribution</p>

              <div className="mt-8 space-y-6">
                {approvalItems.map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between">
                      <span className="text-sm font-semibold text-slate-600">{item.label}</span>
                      <span className="text-sm font-bold text-slate-800">
                        {loading ? "—" : item.value}{" "}
                        {!loading && (
                          <span className="text-xs text-slate-400">
                            {percentage(item.value)}%
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${percentage(item.value)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">
                <div>
                  <p className="text-xs text-slate-400">Active Accounts</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">
                    {overview?.activeUsers ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Inactive Accounts</p>
                  <p className="mt-1 text-xl font-bold text-slate-600">
                    {overview?.inactiveUsers ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-bold text-slate-900">Approval Requests</h2>
              <p className="mt-1 text-xs text-slate-400">Accounts awaiting review</p>

              <p className="mt-7 text-4xl font-extrabold text-slate-900">
                {overview?.pending ?? 0}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Registration requests waiting for approval.
              </p>

              <button
                onClick={() => navigate("/admin#approvals")}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#087e78] px-4 py-3 text-sm font-bold text-white hover:bg-[#06635f]"
              >
                Review Requests <ChevronRight size={17} />
              </button>
            </div>
          </section>

          {/* RECENT REGISTRATIONS */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-bold text-slate-900">Recent Registrations</h2>
              <p className="mt-1 text-xs text-slate-400">Latest 8 registered accounts</p>
            </div>

            {loading ? (
              <Loading />
            ) : recentUsers.length === 0 ? (
              <EmptyState message="No registrations found." />
            ) : (
              <div className="divide-y divide-slate-100">
                {recentUsers.map((user) => (
                  <div key={user._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={user} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{user.name}</p>
                        <p className="truncate text-xs text-slate-400">{user.email}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold capitalize text-slate-500">{user.role}</span>
                          <StatusBadge status={getStatus(user)} />
                          <ActiveBadge active={user.isActive !== false} />
                        </div>
                      </div>
                    </div>

                    {["student", "teacher"].includes(user.role) && (
                      <button
                        type="button"
                        disabled={!!actionLoading}
                        onClick={() => openStatusConfirmation(user)}
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-40 ${
                          user.isActive === false
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-orange-50 text-orange-700 hover:bg-orange-100"
                        }`}
                      >
                        <Power size={15} />
                        {user.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* STUDENTS / TEACHERS / APPROVALS / USER MANAGEMENT */}
      {!isOverview && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {tableTitles[activeSection]}
                  </h2>
                  <span className="rounded-full bg-[#e6f4f2] px-2.5 py-1 text-xs font-bold text-[#087e78]">
                    {filteredUsers.length}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  {tableDescriptions[activeSection]}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                  <Search size={17} className="text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="w-full min-w-0 bg-transparent text-sm outline-none sm:w-44"
                  />
                </div>

                {(activeSection === "approvals" || activeSection === "user-management") && (
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"
                  >
                    <option value="all">All roles</option>
                    <option value="student">Students</option>
                    <option value="teacher">Teachers</option>
                  </select>
                )}

                <select
                  value={activeFilter}
                  onChange={(e) => setActiveFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"
                >
                  <option value="all">All account states</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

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
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      filter === item.value
                        ? "bg-[#087e78] text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <Loading />
          ) : filteredUsers.length === 0 ? (
            <EmptyState message="No matching accounts found." />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-4">Account</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4">Approval</th>
                      <th className="px-6 py-4">Account Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((user) => (
                      <tr key={user._id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar user={user} />
                            <div>
                              <p className="font-bold text-slate-800">{user.name}</p>
                              <p className="max-w-48 truncate text-xs text-slate-400">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold capitalize text-slate-600">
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
                              onClick={() => openStatusConfirmation(user)}
                              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                                user.isActive === false
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-orange-50 text-orange-700 hover:bg-orange-100"
                              }`}
                            >
                              <Power size={15} />
                              {user.isActive === false ? "Activate" : "Deactivate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredUsers.map((user) => (
                  <div key={user._id} className="space-y-4 p-5">
                    <div className="flex items-start gap-3">
                      <Avatar user={user} />
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-bold text-slate-800">{user.name}</p>
                        <p className="mt-1 break-all text-xs text-slate-400">{user.email}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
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
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087e78] px-3 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                          >
                            <Check size={16} /> Approve
                          </button>

                          <button
                            disabled={!!actionLoading}
                            onClick={() => {
                              setRejectTarget(user);
                              setReason("");
                            }}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 px-3 py-2.5 text-sm font-bold text-rose-600"
                          >
                            <X size={16} /> Reject
                          </button>
                        </>
                      )}

                      <button
                        disabled={!!actionLoading}
                        onClick={() => openStatusConfirmation(user)}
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

      {/* SHARED STATUS CONFIRMATION MODAL */}
      {statusTarget && (
        <Modal onClose={() => {
          if (!actionLoading) setStatusTarget(null);
        }}>
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
            statusTarget.isActive === false
              ? "bg-emerald-50 text-emerald-600"
              : "bg-orange-50 text-orange-600"
          }`}>
            <Power size={24} />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-slate-900">
            {statusTarget.isActive === false ? "Activate Account?" : "Deactivate Account?"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Are you sure you want to{" "}
            {statusTarget.isActive === false ? "activate" : "deactivate"}{" "}
            <strong className="text-slate-800">{statusTarget.name}</strong>'s account?
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {statusTarget.isActive === false
              ? "This user will be able to access their account again."
              : "This user will no longer be able to access their account."}
          </p>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setStatusTarget(null)}
              disabled={!!actionLoading}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={handleToggleStatus}
              disabled={!!actionLoading}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white disabled:opacity-50 ${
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

              {statusTarget.isActive === false ? "Confirm Activate" : "Confirm Deactivate"}
            </button>
          </div>
        </Modal>
      )}

      {/* REJECT MODAL */}
      {rejectTarget && (
        <Modal onClose={() => {
          if (!actionLoading) {
            setRejectTarget(null);
            setReason("");
          }
        }}>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={23} />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Reject Account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Reject registration for {rejectTarget.name}.
          </p>

          <label className="mb-2 mt-6 block text-sm font-semibold text-slate-700">
            Rejection reason (optional)
          </label>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Explain why this account is being rejected..."
            className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-rose-400"
          />

          <div className="mt-2 flex justify-between text-xs text-slate-400">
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
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={handleReject}
              disabled={!!actionLoading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {actionLoading === rejectTarget._id
                ? <LoaderCircle size={17} className="animate-spin" />
                : <X size={17} />}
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
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
      isError
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-700"
    }`}>
      {isError ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
      <span>{message}</span>
      <button onClick={onClose} className="ml-auto">
        <X size={17} />
      </button>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <LoaderCircle size={30} className="animate-spin text-[#087e78]" />
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
      <Users size={30} className="text-slate-300" />
      <p className="mt-3 text-sm font-semibold text-slate-500">{message}</p>
    </div>
  );
}

function Avatar({ user }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#e6f4f2] font-bold text-[#087e78]">
      {user.avatar ? (
        <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
      ) : (
        (user.name || "U").charAt(0).toUpperCase()
      )}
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
    <span className={`inline-flex rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize ${
      styles[status] || "bg-slate-100 text-slate-500"
    }`}>
      {status || "Approved"}
    </span>
  );
}

function ActiveBadge({ active }) {
  return (
    <span className={`inline-flex rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
    }`}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function ActionButton({ title, onClick, icon, color = "gray", disabled = false }) {
  const colors = {
    gray: "text-slate-500 hover:bg-slate-100",
    green: "text-emerald-600 hover:bg-emerald-50",
    red: "text-rose-600 hover:bg-rose-50",
  };

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:opacity-40 ${colors[color]}`}
    >
      {icon}
    </button>
  );
}

function Modal({ children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default AdminDashboard;
