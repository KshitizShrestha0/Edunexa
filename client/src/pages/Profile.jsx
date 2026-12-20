
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  User, Code2, Globe, Plus, Pencil, Trash2, Save,
  LoaderCircle, AlertCircle, CheckCircle2, ExternalLink,
  Award, GraduationCap, X, Camera, BriefcaseBusiness,
  CalendarDays, Link2, Sparkles, Mail, Clock, Lock,
  Plane, ListChecks, ArrowUpRight, ArrowLeft,
} from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const initialProfile = {
  name: "",
  email: "",
  bio: "",
  avatar: "",
  outOfOffice: false,
  socialLinks: { github: "", linkedin: "", website: "" },
  skills: [],
  projects: [],
  achievements: [],
  certificates: [],
};

const PROFILE_TABS = [
  { id: "about", label: "About" },
  { id: "portfolio", label: "Portfolio" },
  { id: "contact", label: "Contact" },
];

const getSafeUrl = (url) => {
  if (!url?.trim()) return "";

  const value = /^https?:\/\//i.test(url.trim())
    ? url.trim()
    : `https://${url.trim()}`;

  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? value : "";
  } catch {
    return "";
  }
};

const isTaskDone = (task) =>
  task.completed === true ||
  task.isCompleted === true ||
  ["completed", "done"].includes(String(task.status || "").toLowerCase());

const getTaskDate = (task) =>
  task.dueDate || task.deadline || task.date || null;

const getDueInfo = (value) => {
  if (!value) return { label: "No date", tone: "text-text-secondary" };

  const due = new Date(value);

  if (Number.isNaN(due.getTime())) {
    return { label: "No date", tone: "text-text-secondary" };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(due);
  target.setHours(0, 0, 0, 0);

  const diff = Math.round((target - today) / 86400000);

  if (diff < 0) return { label: "Overdue", tone: "text-danger" };
  if (diff === 0) return { label: "Today", tone: "text-success" };
  if (diff === 1) return { label: "Tomorrow", tone: "text-success" };

  if (diff < 7) {
    return {
      label: due.toLocaleDateString(undefined, { weekday: "long" }),
      tone: "text-text-secondary",
    };
  }

  return {
    label: due.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    tone: "text-text-secondary",
  };
};

const inputClass =
  "w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-text-primary outline-none transition-all placeholder:text-text-secondary/60 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70";

const cardClass = "rounded-2xl border border-border bg-surface shadow-sm";

function SectionHeading({ icon: Icon, title, description, action }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Icon size={19} />
        </div>

        <div className="min-w-0">
          <h2 className="font-bold text-text-primary">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-text-secondary">
              {description}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

function InfoCard({ title, icon: Icon, locked = false, action, children }) {
  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-2">
          {Icon && <Icon size={17} className="shrink-0 text-primary" />}
          <h2 className="truncate text-sm font-bold text-text-primary">
            {title}
          </h2>
          {locked && (
            <span title="Only visible to you" className="text-text-secondary">
              <Lock size={13} />
            </span>
          )}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function EntrySection({ title, description, items = [], fields, onChange, icon: Icon }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [form, setForm] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");

  const openAdd = () => {
    if (items.length >= 30) {
      setFormError("Maximum 30 entries allowed.");
      return;
    }
    setEditingIndex(null);
    setForm({});
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (item, index) => {
    setEditingIndex(index);
    setForm({
      ...item,
      technologies: Array.isArray(item.technologies)
        ? item.technologies.join(", ")
        : "",
      date: item.date ? String(item.date).slice(0, 10) : "",
      issueDate: item.issueDate ? String(item.issueDate).slice(0, 10) : "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!form.title?.trim()) {
      setFormError("Title is required.");
      return;
    }

    const newItem = { ...form, title: form.title.trim() };

    if ("technologies" in newItem) {
      newItem.technologies = String(newItem.technologies || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    }

    if (editingIndex !== null) {
      const updated = [...items];
      updated[editingIndex] = newItem;
      onChange(updated);
    } else {
      onChange([...items, newItem]);
    }

    setShowForm(false);
    setForm({});
    setEditingIndex(null);
    setFormError("");
  };

  const deleteItem = (index) => {
    if (!window.confirm(`Delete this ${title.toLowerCase()} entry?`)) return;
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Icon size={19} />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-text-primary">{title}</h2>
            <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          disabled={items.length >= 30}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
        >
          <Plus size={15} /> Add
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {showForm && (
          <div className="mb-5 rounded-xl border border-primary/20 bg-primary-light/30 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-text-primary">
                  {editingIndex !== null ? `Edit ${title}` : `Add ${title}`}
                </h3>
                <p className="mt-1 text-xs text-text-secondary">
                  Fill in the details below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-surface"
              >
                <X size={17} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.name}
                  className={field.type === "textarea" ? "sm:col-span-2" : ""}
                >
                  <label className="mb-1.5 block text-xs font-semibold text-text-primary">
                    {field.label}
                    {field.name === "title" && (
                      <span className="text-danger"> *</span>
                    )}
                  </label>

                  {field.type === "textarea" ? (
                    <textarea
                      rows={3}
                      value={form[field.name] || ""}
                      onChange={(e) => {
                        setForm({ ...form, [field.name]: e.target.value });
                        setFormError("");
                      }}
                      placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                      className={`${inputClass} resize-y`}
                    />
                  ) : (
                    <input
                      type={field.type || "text"}
                      value={form[field.name] || ""}
                      onChange={(e) => {
                        setForm({ ...form, [field.name]: e.target.value });
                        setFormError("");
                      }}
                      placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
            </div>

            {formError && (
              <p className="mt-3 flex items-center gap-2 text-xs text-danger">
                <AlertCircle size={15} /> {formError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSubmit}
                className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-hover"
              >
                {editingIndex !== null ? "Update Entry" : "Add Entry"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-text-secondary transition hover:bg-page"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-page/60 px-4 py-9 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Icon size={20} />
            </div>
            <p className="text-sm font-semibold text-text-primary">
              No {title.toLowerCase()} yet
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Add your first entry to showcase your profile.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={item._id || index}
                className="group flex min-w-0 items-start justify-between gap-3 rounded-xl border border-border p-4 transition hover:border-primary/30"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-sm font-bold text-text-primary">
                    {item.title || "Untitled"}
                  </h3>

                  {item.issuer && (
                    <p className="mt-1 text-xs font-semibold text-primary">
                      {item.issuer}
                    </p>
                  )}

                  {item.description && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text-secondary">
                      {item.description}
                    </p>
                  )}

                  {item.technologies?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.technologies.map((tech, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-primary-light px-2.5 py-1 text-xs font-medium text-primary"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  {(item.date || item.issueDate) && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-text-secondary">
                      <CalendarDays size={13} />
                      {new Date(item.date || item.issueDate).toLocaleDateString()}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-3">
                    {item.githubUrl && getSafeUrl(item.githubUrl) && (
                      <a href={getSafeUrl(item.githubUrl)} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        GitHub <ExternalLink size={12} />
                      </a>
                    )}
                    {item.liveUrl && getSafeUrl(item.liveUrl) && (
                      <a href={getSafeUrl(item.liveUrl)} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        Live Project <ExternalLink size={12} />
                      </a>
                    )}
                    {item.credentialUrl && getSafeUrl(item.credentialUrl) && (
                      <a href={getSafeUrl(item.credentialUrl)} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        View Certificate <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item, index)}
                    title="Edit"
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-primary-light hover:text-primary"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(index)}
                    title="Delete"
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Profile() {
  const { updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(initialProfile);
  const [originalProfile, setOriginalProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("about");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/me");
        const user = response.data.user || response.data.data || response.data;

        const loadedProfile = {
          ...initialProfile,
          ...user,
          socialLinks: {
            ...initialProfile.socialLinks,
            ...(user.socialLinks || {}),
          },
          skills: user.skills || [],
          projects: user.projects || [],
          achievements: user.achievements || [],
          certificates: user.certificates || [],
        };

        setProfile(loadedProfile);
        setOriginalProfile(loadedProfile);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchTasks = async () => {
      try {
        const response = await api.get("/tasks");
        const raw = response.data.tasks || response.data.data || response.data;
        if (!ignore) setTasks(Array.isArray(raw) ? raw : []);
      } catch {
        if (!ignore) setTasks([]);
      } finally {
        if (!ignore) setTasksLoading(false);
      }
    };

    fetchTasks();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const updateField = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const updateSocialLink = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [field]: value },
    }));
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2MB.");
      return;
    }

    setUploadingPhoto(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await api.post("/users/me/avatar", formData);
      const updatedUser = response.data.user || response.data.data || response.data;
      const newAvatar = updatedUser.avatar;

      if (!newAvatar) throw new Error("No avatar URL returned.");

      setProfile((prev) => ({ ...prev, avatar: newAvatar }));
      setOriginalProfile((prev) => prev ? { ...prev, avatar: newAvatar } : prev);

      if (updateUser) updateUser({ ...updatedUser, avatar: newAvatar });

      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Photo upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: profile.name,
        bio: profile.bio,
        outOfOffice: Boolean(profile.outOfOffice),
        socialLinks: {
          github: profile.socialLinks.github.trim(),
          linkedin: profile.socialLinks.linkedin.trim(),
          website: profile.socialLinks.website.trim(),
        },
        skills: profile.skills,
        projects: profile.projects,
        achievements: profile.achievements.map((item) => ({
          ...item,
          date: item.date || null,
        })),
        certificates: profile.certificates.map((item) => ({
          ...item,
          issueDate: item.issueDate || null,
        })),
      };

      const response = await api.patch("/users/me", payload);
      const updatedUser = response.data.user || response.data.data || response.data;

      const savedProfile = {
        ...profile,
        ...updatedUser,
        socialLinks: {
          ...profile.socialLinks,
          ...(updatedUser.socialLinks || {}),
        },
        projects: updatedUser.projects || payload.projects,
        achievements: updatedUser.achievements || payload.achievements,
        certificates: updatedUser.certificates || payload.certificates,
      };

      setProfile(savedProfile);
      setOriginalProfile(savedProfile);

      if (updateUser) updateUser(updatedUser);

      setSuccess("Profile saved successfully.");
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    setOriginalProfile(profile);
    setIsEditing(true);
    setError("");
    setSuccess("");

    setTimeout(() => {
      document.getElementById("personal-info")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  const handleCancelEdit = () => {
    if (originalProfile) setProfile(originalProfile);
    setIsEditing(false);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-primary" size={30} />
      </div>
    );
  }

  const initials = profile.name ? profile.name.charAt(0).toUpperCase() : "U";
  const githubUrl = getSafeUrl(profile.socialLinks.github);
  const linkedinUrl = getSafeUrl(profile.socialLinks.linkedin);
  const websiteUrl = getSafeUrl(profile.socialLinks.website);

  const totalEntries =
    profile.projects.length +
    profile.achievements.length +
    profile.certificates.length;

  const localTime = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  const upcomingTasks = tasks
    .filter((task) => !isTaskDone(task))
    .sort((a, b) => {
      const dateA = getTaskDate(a);
      const dateB = getTaskDate(b);
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;
      return new Date(dateA) - new Date(dateB);
    })
    .slice(0, 5);

  const stats = [
    { label: "Skills", value: profile.skills.length, icon: Code2 },
    { label: "Projects", value: profile.projects.length, icon: BriefcaseBusiness },
    { label: "Achievements", value: profile.achievements.length, icon: Award },
    { label: "Certificates", value: profile.certificates.length, icon: GraduationCap },
  ];

  const contactRows = [
    profile.email && {
      key: "email",
      icon: Mail,
      text: profile.email,
      href: `mailto:${profile.email}`,
    },
    {
      key: "time",
      icon: Clock,
      text: `${localTime} local time`,
    },
    profile.outOfOffice && {
      key: "ooo",
      icon: Plane,
      text: "Currently out of office",
    },
    githubUrl && { key: "github", icon: FaGithub, text: "GitHub", href: githubUrl },
    linkedinUrl && { key: "linkedin", icon: FaLinkedin, text: "LinkedIn", href: linkedinUrl },
    websiteUrl && { key: "website", icon: Globe, text: "Personal website", href: websiteUrl },
  ].filter(Boolean);

  const sectionTitleClass =
    "mb-3 text-xs font-bold uppercase tracking-wider text-text-secondary";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-4">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <User size={14} /> Account
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {isEditing
              ? "Update your personal information and portfolio."
              : "Your personal profile and student portfolio."}
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-text-secondary">
          <Sparkles size={15} className="text-primary" />
          Student Portfolio
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-light p-3.5 text-sm text-danger">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError("")}><X size={17} /></button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 rounded-xl border border-success/20 bg-success-light p-3.5 text-sm text-success">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span className="flex-1">{success}</span>
          <button type="button" onClick={() => setSuccess("")}><X size={17} /></button>
        </div>
      )}

      {!isEditing ? (
        /* PROFILE VIEW MODE */
        <div className={`${cardClass} mx-auto w-full max-w-3xl overflow-hidden`}>
          {/* Profile header */}
          <div className="border-b border-border bg-primary-light/30 px-5 py-7 sm:px-8">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-surface bg-primary-light text-2xl font-extrabold text-primary shadow-sm sm:h-24 sm:w-24">
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : initials}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h2 className="break-words text-xl font-extrabold text-text-primary sm:text-2xl">
                    {profile.name || "Your Name"}
                  </h2>
                  {profile.outOfOffice && (
                    <span className="flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[10px] font-semibold text-primary">
                      <Plane size={11} /> Out of office
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-text-secondary">Student</p>
                {profile.email && (
                  <p className="mt-1 break-all text-xs text-text-secondary">
                    {profile.email}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleEdit}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                <Pencil size={15} /> Edit Profile
              </button>
            </div>
          </div>

          {/* Profile tabs */}
          <div className="grid grid-cols-3 border-b border-border">
            {PROFILE_TABS.map((tab) => {
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-4 text-xs font-bold uppercase tracking-wide transition ${
                    active
                      ? "bg-primary-light/40 text-primary"
                      : "text-text-secondary hover:bg-page hover:text-text-primary"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab content */}
          <div className="min-h-[300px] px-5 py-6 sm:px-8 sm:py-8">
            {activeTab === "about" && (
              <div>
                <h3 className={sectionTitleClass}>About Me</h3>
                {profile.bio?.trim() ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-text-secondary">
                    {profile.bio}
                  </p>
                ) : (
                  <p className="text-sm text-text-secondary">
                    No bio added yet. Click Edit Profile to introduce yourself.
                  </p>
                )}

                <div className="mt-8">
                  <h3 className={sectionTitleClass}>Skills & Expertise</h3>
                  {profile.skills.length ? (
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-lg border border-primary/10 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary">No skills added yet.</p>
                  )}
                </div>

                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-border bg-page/60 p-4 text-center"
                      >
                        <Icon size={18} className="mx-auto mb-2 text-primary" />
                        <p className="text-xl font-extrabold tabular-nums text-text-primary">
                          {stat.value}
                        </p>
                        <p className="mt-1 text-[10px] font-semibold text-text-secondary">
                          {stat.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-4 text-center text-xs text-text-secondary">
                  {totalEntries} total portfolio entries
                </p>
              </div>
            )}

            {activeTab === "portfolio" && (
              <div className="space-y-8">
                <div>
                  <h3 className={sectionTitleClass}>Projects</h3>
                  {profile.projects.length ? (
                    <div className="space-y-3">
                      {profile.projects.map((item, index) => (
                        <div
                          key={item._id || index}
                          className="rounded-xl border border-border p-4 transition hover:border-primary/30"
                        >
                          <h4 className="text-sm font-bold text-text-primary">
                            {item.title}
                          </h4>
                          {item.description && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                              {item.description}
                            </p>
                          )}
                          {item.technologies?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {item.technologies.map((tech, i) => (
                                <span
                                  key={i}
                                  className="rounded-md bg-primary-light px-2 py-1 text-xs text-primary"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap gap-3">
                            {item.githubUrl && getSafeUrl(item.githubUrl) && (
                              <a
                                href={getSafeUrl(item.githubUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                              >
                                GitHub <ExternalLink size={12} />
                              </a>
                            )}
                            {item.liveUrl && getSafeUrl(item.liveUrl) && (
                              <a
                                href={getSafeUrl(item.liveUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                              >
                                Live Demo <ExternalLink size={12} />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary">No projects added yet.</p>
                  )}
                </div>

                <div>
                  <h3 className={sectionTitleClass}>Achievements</h3>
                  {profile.achievements.length ? (
                    <div className="space-y-3">
                      {profile.achievements.map((item, index) => (
                        <div key={item._id || index} className="rounded-xl border border-border p-4">
                          <h4 className="text-sm font-bold text-text-primary">{item.title}</h4>
                          {item.issuer && (
                            <p className="mt-1 text-xs font-semibold text-primary">{item.issuer}</p>
                          )}
                          {item.description && (
                            <p className="mt-2 text-sm leading-6 text-text-secondary">{item.description}</p>
                          )}
                          {item.date && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-text-secondary">
                              <CalendarDays size={13} /> {new Date(item.date).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary">No achievements added yet.</p>
                  )}
                </div>

                <div>
                  <h3 className={sectionTitleClass}>Certificates</h3>
                  {profile.certificates.length ? (
                    <div className="space-y-3">
                      {profile.certificates.map((item, index) => (
                        <div key={item._id || index} className="rounded-xl border border-border p-4">
                          <h4 className="text-sm font-bold text-text-primary">{item.title}</h4>
                          {item.issuer && (
                            <p className="mt-1 text-xs font-semibold text-primary">{item.issuer}</p>
                          )}
                          {item.issueDate && (
                            <p className="mt-2 text-xs text-text-secondary">
                              Issued: {new Date(item.issueDate).toLocaleDateString()}
                            </p>
                          )}
                          {item.credentialUrl && getSafeUrl(item.credentialUrl) && (
                            <a
                              href={getSafeUrl(item.credentialUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                              View Certificate <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary">No certificates added yet.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "contact" && (
              <div>
                <h3 className={sectionTitleClass}>Contact Information</h3>

                {contactRows.length ? (
                  <ul className="space-y-4">
                    {contactRows.map((row) => {
                      const RowIcon = row.icon;
                      const content = (
                        <span className="break-all text-sm text-text-secondary">
                          {row.text}
                        </span>
                      );

                      return (
                        <li key={row.key} className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                            <RowIcon size={18} />
                          </div>
                          {row.href ? (
                            <a
                              href={row.href}
                              target={row.href.startsWith("mailto:") ? undefined : "_blank"}
                              rel="noopener noreferrer"
                              className="flex min-w-0 items-center gap-1.5 transition hover:text-primary"
                            >
                              {content}
                              {!row.href.startsWith("mailto:") && (
                                <ArrowUpRight size={13} className="shrink-0 text-text-secondary" />
                              )}
                            </a>
                          ) : (
                            content
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-text-secondary">
                    No contact information available.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bottom edit action */}
          <div className="border-t border-border bg-page/40 px-5 py-4 sm:px-8">
            <button
              type="button"
              onClick={handleEdit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Pencil size={16} /> Edit Profile
            </button>
          </div>
        </div>
      ) : (
        /* EDIT PROFILE MODE */
        <form onSubmit={handleSave} className="space-y-6">
          {/* Edit profile overview */}
          <section className={`${cardClass} p-5 sm:p-7`}>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary-light text-3xl font-extrabold text-primary sm:h-28 sm:w-28">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Profile" className="h-full w-full object-cover" />
                  ) : initials}
                  {uploadingPhoto && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                      <LoaderCircle size={24} className="animate-spin" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="break-words text-xl font-extrabold text-text-primary sm:text-2xl">
                    {profile.name || "Your Name"}
                  </h2>
                  <p className="mt-1 break-all text-sm text-text-secondary">{profile.email}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
                    <Clock size={13} /> {localTime} local time
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-primary hover:border-primary hover:text-primary disabled:opacity-60"
                >
                  {uploadingPhoto ? <LoaderCircle size={15} className="animate-spin" /> : <Camera size={15} />}
                  {uploadingPhoto ? "Uploading..." : "Change Photo"}
                </button>
                <button
                  type="button"
                  onClick={() => updateField("outOfOffice", !profile.outOfOffice)}
                  className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-primary hover:border-primary hover:text-primary"
                >
                  <Plane size={15} />
                  {profile.outOfOffice ? "Back in office" : "Out of office"}
                </button>
              </div>
            </div>
            <p className="mt-3 text-xs text-text-secondary">
              JPG, PNG or WEBP. Maximum file size 2MB.
            </p>
          </section>

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className={`${cardClass} flex items-center gap-3 p-4`}>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl font-extrabold tabular-nums text-text-primary">{stat.value}</p>
                    <p className="truncate text-xs font-medium text-text-secondary">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              {/* Tasks */}
              <InfoCard
                title="My Tasks"
                icon={ListChecks}
                locked
                action={
                  <Link to="/tasks" className="flex items-center gap-1 text-xs font-semibold text-primary transition hover:underline">
                    View all <ArrowUpRight size={14} />
                  </Link>
                }
              >
                {tasksLoading ? (
                  <div className="flex justify-center py-6">
                    <LoaderCircle size={22} className="animate-spin text-primary" />
                  </div>
                ) : upcomingTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-page/60 px-4 py-8 text-center">
                    <CheckCircle2 size={25} className="mx-auto mb-2 text-primary" />
                    <p className="text-sm font-semibold text-text-primary">No upcoming tasks</p>
                    <p className="mt-1 text-xs text-text-secondary">You're all caught up.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {upcomingTasks.map((task, index) => {
                      const due = getDueInfo(getTaskDate(task));
                      const tag = task.subject || task.category || task.course;

                      return (
                        <li key={task._id || index} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                            <CheckCircle2 size={16} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-text-primary">
                              {task.title || task.name || "Untitled task"}
                            </p>
                            {tag && <p className="mt-0.5 truncate text-xs text-text-secondary">{tag}</p>}
                          </div>
                          <span className={`shrink-0 text-xs font-semibold ${due.tone}`}>{due.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </InfoCard>

              {/* Personal information */}
              <section id="personal-info" className={`${cardClass} scroll-mt-6 p-5 sm:p-6`}>
                <SectionHeading icon={User} title="Personal Information" description="Your basic profile details" />
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-text-primary">Full Name</label>
                    <input
                      value={profile.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      required
                      maxLength={60}
                      className={inputClass}
                      placeholder="Enter your full name"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-text-primary">Email Address</label>
                    <input value={profile.email} disabled className={inputClass} />
                    <p className="mt-1.5 text-xs text-text-secondary">
                      Your registered email address cannot be changed here.
                    </p>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-text-primary">About Me</label>
                      <span className="text-xs text-text-secondary">{profile.bio.length}/500</span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={500}
                      value={profile.bio}
                      onChange={(e) => updateField("bio", e.target.value)}
                      placeholder="Tell us about yourself, your interests and goals..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                </div>
              </section>

              {/* Skills */}
              <section className={`${cardClass} p-5 sm:p-6`}>
                <SectionHeading icon={Code2} title="Skills" description="Your technical and personal skills" />
                <label className="mb-1.5 block text-xs font-semibold text-text-primary">Add Your Skills</label>
                <input
                  value={profile.skills.join(", ")}
                  onChange={(e) =>
                    updateField(
                      "skills",
                      e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                    )
                  }
                  placeholder="React, JavaScript, Node.js, MongoDB..."
                  className={inputClass}
                />
                <p className="mt-2 text-xs text-text-secondary">Separate each skill with a comma.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {profile.skills.map((skill, index) => (
                    <span key={`${skill}-${index}`} className="rounded-lg border border-primary/10 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary">
                      {skill}
                    </span>
                  ))}
                  {profile.skills.length === 0 && (
                    <p className="text-sm text-text-secondary">Your added skills will appear here.</p>
                  )}
                </div>
              </section>

              {/* Projects */}
              <EntrySection
                title="Projects"
                description="Showcase your work and personal projects."
                icon={BriefcaseBusiness}
                items={profile.projects}
                onChange={(items) => updateField("projects", items)}
                fields={[
                  { name: "title", label: "Project Title" },
                  { name: "description", label: "Description", type: "textarea" },
                  { name: "technologies", label: "Technologies", placeholder: "React, Node.js, MongoDB" },
                  { name: "githubUrl", label: "GitHub URL", type: "url" },
                  { name: "liveUrl", label: "Live Project URL", type: "url" },
                ]}
              />

              {/* Achievements */}
              <EntrySection
                title="Achievements"
                description="Add your academic and personal achievements."
                icon={Award}
                items={profile.achievements}
                onChange={(items) => updateField("achievements", items)}
                fields={[
                  { name: "title", label: "Achievement Title" },
                  { name: "issuer", label: "Organization / Issuer" },
                  { name: "description", label: "Description", type: "textarea" },
                  { name: "date", label: "Date", type: "date" },
                ]}
              />

              {/* Certificates */}
              <EntrySection
                title="Certificates"
                description="Show your courses and professional certificates."
                icon={GraduationCap}
                items={profile.certificates}
                onChange={(items) => updateField("certificates", items)}
                fields={[
                  { name: "title", label: "Certificate Title" },
                  { name: "issuer", label: "Issued By" },
                  { name: "issueDate", label: "Issue Date", type: "date" },
                  { name: "credentialUrl", label: "Certificate URL", type: "url" },
                ]}
              />

              {/* Social links */}
              <section className={`${cardClass} p-5 sm:p-6`}>
                <SectionHeading icon={Globe} title="Social Links" description="Connect your social profiles and website" />
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-text-primary">
                      <FaGithub size={16} /> GitHub URL
                    </label>
                    <input
                      type="url"
                      value={profile.socialLinks.github}
                      onChange={(e) => updateSocialLink("github", e.target.value)}
                      placeholder="https://github.com/username"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-text-primary">
                      <FaLinkedin size={16} /> LinkedIn URL
                    </label>
                    <input
                      type="url"
                      value={profile.socialLinks.linkedin}
                      onChange={(e) => updateSocialLink("linkedin", e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-text-primary">
                      <Link2 size={16} /> Personal Website
                    </label>
                    <input
                      type="url"
                      value={profile.socialLinks.website}
                      onChange={(e) => updateSocialLink("website", e.target.value)}
                      placeholder="https://yourwebsite.com"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Sidebar */}
            <aside className="min-w-0 space-y-6 lg:col-span-1">
              <InfoCard title="About Me" icon={User}>
                {profile.bio?.trim() ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-text-secondary">
                    {profile.bio}
                  </p>
                ) : (
                  <div className="py-2 text-center">
                    <User size={25} className="mx-auto mb-2 text-text-secondary/50" />
                    <p className="text-sm text-text-secondary">Use this space to tell people about yourself.</p>
                  </div>
                )}
              </InfoCard>

              <div className="rounded-2xl border border-primary/15 bg-primary-light/40 p-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-primary">
                  <Sparkles size={19} />
                </div>
                <h3 className="text-sm font-bold text-text-primary">Your Portfolio</h3>
                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  Keep your profile updated to showcase your skills and work.
                </p>
                <div className="mt-4 border-t border-primary/10 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-secondary">Total portfolio entries</span>
                    <span className="font-bold text-primary">{totalEntries}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* Save bar */}
          <div className="sticky bottom-20 z-10 flex flex-col gap-3 rounded-xl border border-border bg-surface/95 p-3 shadow-lg backdrop-blur-md sm:bottom-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-text-primary">{totalEntries} portfolio entries</p>
              <p className="text-xs text-text-secondary">Keep your profile up to date.</p>
            </div>

            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary hover:bg-page disabled:opacity-60"
              >
                <ArrowLeft size={16} /> Cancel
              </button>

              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                {saving ? "Saving Profile..." : "Save Profile"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default Profile;
