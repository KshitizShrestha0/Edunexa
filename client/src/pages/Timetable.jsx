import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  MapPin,
  StickyNote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Sun,
  Sunset,
  Moon,
  Sunrise,
} from "lucide-react";
import api from "../lib/api";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const colors = [
  { hex: "#0A2C62", name: "Navy" },
  { hex: "#F28C18", name: "Orange" },
  { hex: "#2A5AA8", name: "Blue" },
  { hex: "#15803D", name: "Green" },
  { hex: "#B45309", name: "Amber" },
  { hex: "#7C3AED", name: "Violet" },
  { hex: "#64748B", name: "Slate" },
];

const initialForm = {
  subject: "", // Task name
  teacher: "", // Note / With whom
  day: "Monday",
  startTime: "08:00",
  endTime: "09:00",
  room: "", // Place / Room at home
  color: "#0A2C62",
};

function getToday(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
}

function toMinutes(time) {
  if (!time || !time.includes(":")) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

function formatTime(time) {
  const mins = toMinutes(time);
  if (mins === null) return time || "";
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function getDurationLabel(startTime, endTime) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null || end <= start) return "";
  const diff = end - start;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

function getTimePeriod(startTime) {
  const mins = toMinutes(startTime);
  if (mins === null) return "Morning";
  if (mins >= 300 && mins < 720) return "Morning"; // 5:00 AM - 12:00 PM
  if (mins >= 720 && mins < 1020) return "Afternoon"; // 12:00 PM - 5:00 PM
  if (mins >= 1020 && mins < 1260) return "Evening"; // 5:00 PM - 9:00 PM
  return "Night"; // 9:00 PM - 5:00 AM
}

const periodMeta = {
  Morning: { label: "Morning", icon: Sunrise, hint: "5 AM – 12 PM" },
  Afternoon: { label: "Afternoon", icon: Sun, hint: "12 PM – 5 PM" },
  Evening: { label: "Evening", icon: Sunset, hint: "5 PM – 9 PM" },
  Night: { label: "Night", icon: Moon, hint: "9 PM onwards" },
};

function Timetable() {
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const today = getToday(currentTime);
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState(today);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadTimetable = async () => {
    try {
      setError("");
      const response = await api.get("/timetable");
      setTimetables(response.data.timetables || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load daily routine.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  // Keep "Doing now", "Up next", and the weekday accurate while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (deleteTarget) setDeleteTarget(null);
        else if (showForm) setShowForm(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, deleteTarget]);

  const countsByDay = useMemo(() => {
    return timetables.reduce((acc, item) => {
      acc[item.day] = (acc[item.day] || 0) + 1;
      return acc;
    }, {});
  }, [timetables]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return timetables
      .filter((item) => item.day === selectedDay)
      .filter((item) =>
        !query
          ? true
          : `${item.subject} ${item.teacher} ${item.room}`
              .toLowerCase()
              .includes(query)
      )
      .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
  }, [timetables, selectedDay, search]);

  const groupedTasks = useMemo(() => {
    const groups = { Morning: [], Afternoon: [], Evening: [], Night: [] };
    filteredTasks.forEach((item) => {
      groups[getTimePeriod(item.startTime)].push(item);
    });
    return Object.entries(groups).filter(([, items]) => items.length > 0);
  }, [filteredTasks]);

  const selectedDayHours = useMemo(() => {
    const mins = filteredTasks.reduce((sum, item) => {
      const s = toMinutes(item.startTime);
      const e = toMinutes(item.endTime);
      return s !== null && e !== null && e > s ? sum + (e - s) : sum;
    }, 0);
    if (mins === 0) return "0m";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return `${h}h ${m}m`;
    return h ? `${h}h` : `${m}m`;
  }, [filteredTasks]);

  const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

  const nextTaskId = useMemo(() => {
    if (selectedDay !== today) return null;
    const upcoming = filteredTasks.find((item) => {
      const start = toMinutes(item.startTime);
      return start !== null && start > nowMinutes;
    });
    return upcoming?._id || null;
  }, [filteredTasks, selectedDay, today, nowMinutes]);

  const openAddForm = () => {
    setModalError("");
    setEditingId(null);
    setForm({ ...initialForm, day: selectedDay });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setModalError("");
    setEditingId(item._id);
    setForm({
      subject: item.subject || "",
      teacher: item.teacher || "",
      day: item.day,
      startTime: item.startTime,
      endTime: item.endTime,
      room: item.room || "",
      color: item.color || "#0A2C62",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (form.startTime >= form.endTime) {
      setModalError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      if (editingId) {
        await api.patch(`/timetable/${editingId}`, form);
        setSuccessMessage("Task updated.");
      } else {
        await api.post("/timetable", form);
        setSuccessMessage("Task added to your routine.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);
      await loadTimetable();
    } catch (err) {
      setModalError(err.response?.data?.message || "Failed to save task.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await api.delete(`/timetable/${deleteTarget._id}`);
      setDeleteTarget(null);
      setSuccessMessage("Task removed.");
      await loadTimetable();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task.");
    } finally {
      setDeleting(false);
    }
  };

  const changeDay = (direction) => {
    const index = days.indexOf(selectedDay);
    setSelectedDay(days[(index + direction + days.length) % days.length]);
  };

  const inputClass =
    "w-full rounded-lg border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-[#2A5AA8] focus:bg-surface focus:ring-4 focus:ring-[#2A5AA8]/10";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-border border-t-[#0A2C62]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-6 pb-12">
      {/* Toast */}
      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary shadow-lg"
        >
          <CheckCircle2 size={17} className="shrink-0 text-[#0A2C62]" />
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss"
            className="ml-1 text-text-muted hover:text-text-primary"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Editorial page header */}
      <header className="relative overflow-hidden rounded-2xl bg-[#0A2C62] px-5 py-6 text-white shadow-lg sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-28 h-48 w-48 rounded-full bg-[#F28C18]/10 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
              <CalendarDays size={13} />
              <span>{today} · Your weekly overview</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Daily Routine</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">
              Make space for what matters. Plan your classes, personal tasks and daily commitments in one clear schedule.
            </p>
          </div>
          <button
            onClick={openAddForm}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F28C18] px-4 py-3 text-sm font-bold text-[#0A2C62] shadow-sm transition hover:bg-[#FDA23A] active:scale-[0.98]"
          >
            <Plus size={17} /> Add to routine
          </button>
        </div>
      </header>

      {/* Page Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
        </div>
      )}

      {/* At-a-glance summary */}
      <section aria-label="Weekly routine summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">This week</span>
            <span className="rounded-lg bg-[#EEF3FB] p-2 text-[#0A2C62] dark:bg-[#172D50] dark:text-[#8AB0F2]"><CalendarDays size={17} /></span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-text-primary">{timetables.length}</div>
          <p className="mt-0.5 text-xs text-text-muted">Scheduled activities</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Selected day</span>
            <span className="rounded-lg bg-[#FFEDD5] p-2 text-[#B45309] dark:bg-[#493019] dark:text-[#FDA23A]"><CheckCircle2 size={17} /></span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-text-primary">{countsByDay[selectedDay] || 0}</div>
          <p className="mt-0.5 text-xs text-text-muted">Activities on {selectedDay}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Planned time</span>
            <span className="rounded-lg bg-[#EEF3FB] p-2 text-[#0A2C62] dark:bg-[#172D50] dark:text-[#8AB0F2]"><Sun size={17} /></span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-text-primary">{selectedDayHours}</div>
          <p className="mt-0.5 text-xs text-text-muted">Total scheduled duration</p>
        </div>
      </section>

      {/* Week navigation */}
      <section aria-label="Week navigation" className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B45309]">Your calendar</p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-text-primary">Plan your week</h2>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => changeDay(-1)} aria-label="Previous day" className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary"><ChevronLeft size={17} /></button>
            <button onClick={() => changeDay(1)} aria-label="Next day" className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary"><ChevronRight size={17} /></button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {days.map((day) => {
            const count = countsByDay[day] || 0;
            const active = selectedDay === day;
            const isToday = today === day;
            return (
              <button key={day} onClick={() => setSelectedDay(day)} aria-pressed={active}
                className={`relative flex min-h-[88px] flex-col justify-between overflow-hidden rounded-lg border p-3 text-left transition ${active ? "border-[#0A2C62] bg-[#0A2C62] text-white shadow-md" : "border-border bg-surface-secondary/50 text-text-primary hover:border-[#2A5AA8]/50 hover:bg-surface-secondary"}`}>
                {active && <span className="absolute inset-x-0 top-0 h-1 bg-[#F28C18]" />}
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-sm font-bold ${active ? "text-white" : "text-text-primary"}`}>{day.slice(0, 3)}</span>
                  {isToday && <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${active ? "bg-white/15 text-[#FDA23A]" : "bg-[#FFEDD5] text-[#B45309] dark:bg-[#493019] dark:text-[#FDA23A]"}`}>Today</span>}
                </div>
                <div>
                  <span className={`block text-xl font-bold tabular-nums ${active ? "text-white" : "text-text-primary"}`}>{count}</span>
                  <span className={`text-[11px] ${active ? "text-white/70" : "text-text-muted"}`}>{count === 1 ? "activity" : "activities"}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Schedule workspace */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border bg-surface-secondary/40 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-text-primary">{selectedDay}'s schedule</h2>
              {selectedDay === today && <span className="rounded-full bg-[#FFEDD5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#B45309] dark:bg-[#493019] dark:text-[#FDA23A]">Today</span>}
            </div>
            <p className="mt-1 text-xs text-text-muted">{filteredTasks.length} {filteredTasks.length === 1 ? "activity" : "activities"} · {selectedDayHours} planned</p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an activity..."
              className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-8 text-xs text-text-primary outline-none transition placeholder:text-text-muted focus:border-[#2A5AA8] focus:ring-4 focus:ring-[#2A5AA8]/10" />
            {search && <button onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"><X size={14} /></button>}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3FB] text-[#0A2C62] dark:bg-[#172D50] dark:text-[#8AB0F2]"><CalendarDays size={24} /></div>
            <p className="mt-4 text-base font-bold text-text-primary">{search.trim() ? `No activities found` : `A clear day ahead`}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-text-muted">{search.trim() ? `Nothing matches “${search.trim()}”. Try a different search.` : `There is nothing planned for ${selectedDay}. Add an activity to give your day some structure.`}</p>
            <button onClick={search.trim() ? () => setSearch("") : openAddForm} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0A2C62] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#123C7C]">
              {search.trim() ? "Clear search" : <><Plus size={14} /> Add activity</>}
            </button>
          </div>
        ) : (
          <div className="space-y-7 px-4 py-5 sm:px-6 sm:py-6">
            {groupedTasks.map(([period, items]) => {
              const { label, icon: PeriodIcon, hint } = periodMeta[period];
              return (
                <div key={period}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3FB] text-[#0A2C62] dark:bg-[#172D50] dark:text-[#8AB0F2]"><PeriodIcon size={17} /></span>
                    <div><h3 className="text-sm font-bold text-text-primary">{label}</h3><p className="text-[11px] text-text-muted">{hint}</p></div>
                    <span className="ml-auto rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-text-muted">{items.length} {items.length === 1 ? "item" : "items"}</span>
                  </div>
                  <div className="space-y-2 border-l-2 border-[#D6E2F5] pl-3 dark:border-[#223457] sm:ml-4 sm:pl-5">
                    {items.map((item) => {
                      const accent = item.color || "#0A2C62";
                      const duration = getDurationLabel(item.startTime, item.endTime);
                      const startMins = toMinutes(item.startTime);
                      const endMins = toMinutes(item.endTime);
                      const isOngoing = selectedDay === today && startMins !== null && endMins !== null && nowMinutes >= startMins && nowMinutes < endMins;
                      const isNext = item._id === nextTaskId;
                      return (
                        <article key={item._id} className="group relative rounded-xl border border-border bg-surface p-4 transition hover:border-[#2A5AA8]/40 hover:shadow-md sm:p-5">
                          <span className="absolute -left-[21px] top-6 h-3 w-3 rounded-full border-[3px] border-surface shadow-sm sm:-left-[27px]" style={{ backgroundColor: accent }} />
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="flex shrink-0 items-center gap-3 sm:w-36 sm:border-r sm:border-border sm:pr-4">
                              <div className="min-w-0"><p className="text-sm font-bold tabular-nums text-text-primary">{formatTime(item.startTime)}</p><p className="mt-0.5 text-[11px] tabular-nums text-text-muted">Until {formatTime(item.endTime)}</p></div>
                              {duration && <span className="rounded-md bg-surface-secondary px-2 py-1 text-[10px] font-semibold text-text-muted">{duration}</span>}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-text-primary sm:text-base">{item.subject}</h4>
                                {isOngoing && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />In progress</span>}
                                {!isOngoing && isNext && <span className="rounded-full bg-[#FFEDD5] px-2.5 py-1 text-[10px] font-bold text-[#B45309] dark:bg-[#493019] dark:text-[#FDA23A]">Up next</span>}
                              </div>
                              {(item.room || item.teacher) && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-text-secondary">
                                {item.room && <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-text-muted" />{item.room}</span>}
                                {item.teacher && <span className="inline-flex items-center gap-1.5"><StickyNote size={13} className="text-text-muted" />{item.teacher}</span>}
                              </div>}
                            </div>
                            <div className="flex shrink-0 items-center justify-end gap-1 border-t border-border pt-2 sm:border-0 sm:pt-0 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                              <button onClick={() => openEditForm(item)} title="Edit activity" aria-label={`Edit ${item.subject}`} className="rounded-lg p-2 text-text-muted transition hover:bg-[#EEF3FB] hover:text-[#0A2C62] dark:hover:bg-[#172D50] dark:hover:text-[#8AB0F2]"><Pencil size={15} /></button>
                              <button onClick={() => setDeleteTarget(item)} title="Delete activity" aria-label={`Delete ${item.subject}`} className="rounded-lg p-2 text-text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"><Trash2 size={15} /></button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Modal */}
      {showForm && (
        <div
          onClick={() => setShowForm(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="routine-modal-title"
            className="my-auto w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2
                  id="routine-modal-title"
                  className="text-lg font-bold text-text-primary"
                >
                  {editingId ? "Edit Task" : "Add Task"}
                </h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  What do you want to do, and at what time?
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-text-muted transition hover:bg-surface-secondary hover:text-text-primary"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {modalError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                  Task / Activity *
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  placeholder="e.g. Morning walk, Cook lunch, Clean room"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Day *
                  </label>
                  <select
                    required
                    value={form.day}
                    onChange={(e) => setForm({ ...form, day: e.target.value })}
                    className={inputClass}
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Place / Area
                  </label>
                  <input
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder="e.g. Kitchen, Terrace, Market"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Start Time *
                  </label>
                  <input
                    required
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    End Time *
                  </label>
                  <input
                    required
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                  Notes / With
                </label>
                <input
                  value={form.teacher}
                  onChange={(e) =>
                    setForm({ ...form, teacher: e.target.value })
                  }
                  placeholder="e.g. Buy vegetables, With family"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Color Tag
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {colors.map(({ hex, name }) => {
                    const selected = form.color === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        title={name}
                        aria-label={`Select ${name}`}
                        onClick={() => setForm({ ...form, color: hex })}
                        className={`h-7 w-7 rounded-full transition ${
                          selected
                            ? "ring-2 ring-text-primary ring-offset-2 ring-offset-surface"
                            : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0A2C62] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#123C7C] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-xl"
          >
            <h3 className="text-base font-bold text-text-primary">
              Remove "{deleteTarget.subject}"?
            </h3>
            <p className="mt-1.5 text-sm text-text-muted">
              This will permanently delete this {deleteTarget.day} task from
              your routine.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Timetable;