
import StudentNavbar from "../components/StudentNavbar";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  Video,
  MapPin,
  Plus,
  X,
  CheckCircle,
  XCircle,
  MessageCircle,
  BookOpen,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api";

function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [acceptedExchanges, setAcceptedExchanges] = useState([]);

  const [activeTab, setActiveTab] = useState("upcoming");
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    exchange_id: "",
    skill_id: "",
    scheduled_at: "",
    duration_minutes: "60",
    learning_mode: "Online",
    meeting_link: "",
  });

  const token = localStorage.getItem("access_token");
  const currentUser = JSON.parse(localStorage.getItem("user") || "null");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [sessionResponse, incomingResponse, sentResponse] =
        await Promise.all([
          fetch(`${API_URL}/sessions/`, { headers }),
          fetch(`${API_URL}/exchanges/incoming`, { headers }),
          fetch(`${API_URL}/exchanges/sent`, { headers }),
        ]);

      const sessionData = await sessionResponse.json();
      const incomingData = await incomingResponse.json();
      const sentData = await sentResponse.json();

      if (
        !sessionResponse.ok ||
        !incomingResponse.ok ||
        !sentResponse.ok
      ) {
        throw new Error(
          sessionData.message ||
          incomingData.message ||
          sentData.message ||
          "Unable to load sessions."
        );
      }

      setSessions(sessionData.sessions || []);

      const allExchanges = [
        ...(incomingData.requests || []),
        ...(sentData.requests || []),
      ];

      const accepted = allExchanges.filter(
        (exchange) => exchange.status === "Accepted"
      );

      // Remove duplicates.
      const uniqueExchanges = Array.from(
        new Map(accepted.map((item) => [item.id, item])).values()
      );

      setAcceptedExchanges(uniqueExchanges);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedExchange = acceptedExchanges.find(
    (exchange) => String(exchange.id) === String(form.exchange_id)
  );

  const availableSkills = selectedExchange
    ? [
        {
          id: selectedExchange.skill_offered_id,
          name: selectedExchange.skill_offered,
        },
        {
          id: selectedExchange.skill_requested_id,
          name: selectedExchange.skill_requested,
        },
      ]
    : [];

  const upcomingSessions = useMemo(() => {
    const now = new Date();

    return sessions.filter(
      (session) =>
        session.status === "Scheduled" &&
        new Date(session.scheduled_at) >= now
    );
  }, [sessions]);

  const pastSessions = useMemo(() => {
    const now = new Date();

    return sessions.filter(
      (session) =>
        session.status !== "Scheduled" ||
        new Date(session.scheduled_at) < now
    );
  }, [sessions]);

  const displayedSessions =
    activeTab === "upcoming" ? upcomingSessions : pastSessions;

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "exchange_id" ? { skill_id: "" } : {}),
    }));
  };

  const handleSchedule = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.exchange_id || !form.skill_id || !form.scheduled_at) {
      setError("Please fill in all required fields.");
      return;
    }

    if (
      form.learning_mode === "Online" &&
      form.meeting_link.trim() &&
      !/^https?:\/\/.+/i.test(form.meeting_link.trim())
    ) {
      setError("Please enter a valid meeting link starting with http:// or https://.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/sessions/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          exchange_id: Number(form.exchange_id),
          skill_id: Number(form.skill_id),
          scheduled_at: new Date(form.scheduled_at).toISOString(),
          duration_minutes: Number(form.duration_minutes),
          learning_mode: form.learning_mode,
          meeting_link: form.meeting_link.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to schedule session.");
      }

      setSuccess("Your learning session has been scheduled successfully!");

      setForm({
        exchange_id: "",
        skill_id: "",
        scheduled_at: "",
        duration_minutes: "60",
        learning_mode: "Online",
        meeting_link: "",
      });

      setShowForm(false);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (sessionId, status) => {
    const action = status.toLowerCase();

    if (!window.confirm(`Are you sure you want to ${action} this session?`)) {
      return;
    }

    setUpdatingId(sessionId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/sessions/${sessionId}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update session.");
      }

      setSuccess(`Session ${action} successfully.`);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getOtherPerson = (session) => {
    return Number(session.teacher_id) === Number(currentUser?.id)
      ? session.learner_name
      : session.teacher_name;
  };

  const getMyRole = (session) => {
    return Number(session.teacher_id) === Number(currentUser?.id)
      ? "You are teaching"
      : "You are learning";
  };

  return (
    <>
      <StudentNavbar />
      <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-semibold text-violet-600">
              LEARNING MANAGEMENT
            </p>

            <h1 className="text-3xl font-black text-slate-900">
              My Sessions
            </h1>

            <p className="mt-2 text-slate-500">
              Organize your learning and teaching sessions in one place.
            </p>
          </div>

          <button
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm(!showForm);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
          >
            {showForm ? <X size={19} /> : <Plus size={19} />}
            {showForm ? "Close Form" : "Schedule Session"}
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <XCircle size={19} className="shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle size={19} className="shrink-0" />
            {success}
          </div>
        )}

        {/* Schedule Form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-xl font-bold text-slate-900">
              Schedule a Learning Session
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              Choose an accepted skill exchange and arrange your session.
            </p>

            {acceptedExchanges.length === 0 ? (
              <div className="rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
                You don't have any accepted skill exchanges yet. Once a request
                is accepted, you can schedule a session here.
                <Link
                  to="/requests"
                  className="ml-1 font-bold underline"
                >
                  View Requests
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSchedule} className="space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  {/* Exchange */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Accepted Skill Exchange *
                    </label>

                    <select
                      name="exchange_id"
                      value={form.exchange_id}
                      onChange={handleFormChange}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
                    >
                      <option value="">Select an exchange</option>

                      {acceptedExchanges.map((exchange) => (
                        <option key={exchange.id} value={exchange.id}>
                          {exchange.requester_name} ↔ {exchange.receiver_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Skill */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Select Skill for This Session *
                    </label>

                    <select
                      name="skill_id"
                      value={form.skill_id}
                      onChange={handleFormChange}
                      required
                      disabled={!selectedExchange}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 disabled:bg-slate-100"
                    >
                      <option value="">Select a skill</option>

                      {availableSkills.map((skill) => (
                        <option key={skill.id} value={skill.id}>
                          {skill.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Date and Time *
                    </label>

                    <input
                      type="datetime-local"
                      name="scheduled_at"
                      value={form.scheduled_at}
                      onChange={handleFormChange}
                      min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16)}
                      required
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                    />
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Duration *
                    </label>

                    <select
                      name="duration_minutes"
                      value={form.duration_minutes}
                      onChange={handleFormChange}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
                    >
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">1 hour</option>
                      <option value="90">1 hour 30 minutes</option>
                      <option value="120">2 hours</option>
                      <option value="180">3 hours</option>
                      <option value="240">4 hours</option>
                    </select>
                  </div>

                  {/* Mode */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Learning Mode *
                    </label>

                    <select
                      name="learning_mode"
                      value={form.learning_mode}
                      onChange={handleFormChange}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
                    >
                      <option value="Online">Online</option>
                      <option value="In-person">In-person</option>
                    </select>
                  </div>

                  {/* Meeting Link */}
                  {form.learning_mode === "Online" && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Meeting Link (Optional)
                      </label>

                      <input
                        type="url"
                        name="meeting_link"
                        value={form.meeting_link}
                        onChange={handleFormChange}
                        placeholder="https://meet.google.com/..."
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                      />
                    </div>
                  )}
                </div>

                {selectedExchange && form.skill_id && (
                  <div className="rounded-xl bg-violet-50 p-4 text-sm text-violet-800">
                    <strong>Session participants:</strong>{" "}
                    {Number(form.skill_id) === Number(selectedExchange.skill_offered_id)
                      ? `${selectedExchange.requester_name} will teach ${selectedExchange.receiver_name}.`
                      : `${selectedExchange.receiver_name} will teach ${selectedExchange.requester_name}.`}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                  >
                    {saving ? "Scheduling..." : "Confirm Session"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
              <CalendarDays size={22} />
            </div>
            <p className="text-sm text-slate-500">Upcoming Sessions</p>
            <p className="mt-1 text-3xl font-black text-slate-900">
              {upcomingSessions.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <CheckCircle size={22} />
            </div>
            <p className="text-sm text-slate-500">Completed Sessions</p>
            <p className="mt-1 text-3xl font-black text-slate-900">
              {sessions.filter((item) => item.status === "Completed").length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <BookOpen size={22} />
            </div>
            <p className="text-sm text-slate-500">Total Sessions</p>
            <p className="mt-1 text-3xl font-black text-slate-900">
              {sessions.length}
            </p>
          </div>
        </div>

        {/* Session Tabs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1">
            <button
              onClick={() => setActiveTab("upcoming")}
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                activeTab === "upcoming"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Upcoming ({upcomingSessions.length})
            </button>

            <button
              onClick={() => setActiveTab("past")}
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                activeTab === "past"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Past ({pastSessions.length})
            </button>
          </div>

          <button
            onClick={fetchData}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-white"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Session List */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-slate-500">
            Loading your sessions...
          </div>
        ) : displayedSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <CalendarDays size={30} />
            </div>

            <h3 className="text-xl font-bold text-slate-800">
              {activeTab === "upcoming"
                ? "No Upcoming Sessions"
                : "No Past Sessions"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {activeTab === "upcoming"
                ? "Once you have an accepted skill exchange, schedule your first learning session."
                : "Your completed and cancelled sessions will appear here."}
            </p>

            {activeTab === "upcoming" && (
              <button
                onClick={() => setShowForm(true)}
                className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
              >
                Schedule Your First Session
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {displayedSessions.map((session) => (
              <div
                key={session.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
                      {session.skill_name}
                    </span>

                    <h3 className="mt-3 text-xl font-bold text-slate-900">
                      Learning Session
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {getMyRole(session)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      session.status === "Completed"
                        ? "bg-green-100 text-green-700"
                        : session.status === "Cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {session.status}
                  </span>
                </div>

                <div className="space-y-3 border-t border-slate-100 py-5">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <CalendarDays size={18} className="text-violet-500" />
                    {formatDate(session.scheduled_at)}
                  </div>

                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <Clock size={18} className="text-violet-500" />
                    {formatTime(session.scheduled_at)} · {session.duration_minutes} minutes
                  </div>

                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    {session.learning_mode === "Online" ? (
                      <Video size={18} className="text-violet-500" />
                    ) : (
                      <MapPin size={18} className="text-violet-500" />
                    )}
                    {session.learning_mode}
                  </div>

                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <BookOpen size={18} className="text-violet-500" />
                    With: <strong>{getOtherPerson(session)}</strong>
                  </div>
                </div>

                {session.meeting_link && session.learning_mode === "Online" && (
                  <a
                    href={session.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100"
                  >
                    <Video size={17} />
                    Join Meeting
                  </a>
                )}

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to={`/messages/${session.exchange_id}`}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <MessageCircle size={16} />
                    Message
                  </Link>

                  {session.status === "Scheduled" && (
                    <>
                      <button
                        onClick={() => updateStatus(session.id, "Completed")}
                        disabled={updatingId === session.id}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
                      >
                        <CheckCircle size={16} />
                        Complete
                      </button>

                      <button
                        onClick={() => updateStatus(session.id, "Cancelled")}
                        disabled={updatingId === session.id}
                        className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                      >
                        <XCircle size={16} />
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
}

export default Sessions;
