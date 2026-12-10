
import {
  BookOpen,
  Users,
  Clock3,
  Star,
  Search,
  ArrowRight,
  Loader2,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";

const API_URL = "http://127.0.0.1:5000/api";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [dashboard, setDashboard] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sessionsCompletedCount, setSessionsCompletedCount] = useState(0);
  const [myAverageRating, setMyAverageRating] = useState(0);
  const [recentReviews, setRecentReviews] = useState([]);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const storedUser = localStorage.getItem("user");

        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }

        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to view your dashboard.");
        }

        const response = await fetch(`${API_URL}/dashboard/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load dashboard."
          );
        }

        const dashboardData =
          data.dashboard || data.data || data;

        setDashboard(dashboardData);
        // Fetch completed sessions and reviews received by the logged-in user
        try {
          const [sessionsResponse, reviewsResponse] = await Promise.all([
            fetch(`${API_URL}/sessions/`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),

            fetch(`${API_URL}/reviews/my`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),
          ]);

          const sessionsData = await sessionsResponse.json();
          const reviewsData = await reviewsResponse.json();

          if (!sessionsResponse.ok || !reviewsResponse.ok) {
            throw new Error("Unable to load sessions or reviews.");
          }

          // Count completed sessions
          const completed = (sessionsData.sessions || []).filter(
            (session) =>
              session.status?.toLowerCase() === "completed"
          );

          setSessionsCompletedCount(completed.length);

          // Set average rating
          setMyAverageRating(
            Number(reviewsData.average_rating || 0)
          );

          // Show the three latest reviews
          setRecentReviews(
            (reviewsData.reviews || []).slice(0, 3)
          );

        } catch (reviewError) {
          console.error("Sessions and reviews error:", reviewError);
        }

        if (dashboardData.user) {
          setUser((previous) => ({
            ...previous,
            ...dashboardData.user,
          }));
        }
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  // Search navigation
  const handleSearch = () => {
    navigate(
      `/browse-skills?search=${encodeURIComponent(searchTerm.trim())}`
    );
  };

  // Get dashboard data
  const learningSkills =
    dashboard.learning_skills ||
    dashboard.skills_learning ||
    dashboard.user?.learning_skills ||
    [];

  const recommendations =
    dashboard.recommendations ||
    dashboard.recommended_users ||
    dashboard.matches ||
    [];

  const stats = dashboard.stats || dashboard.statistics || {};

  const incomingRequests =
    dashboard.incoming_requests || [];

  const sentRequests =
    dashboard.sent_requests || [];

  // User information
  const userName =
    dashboard.user?.full_name ||
    dashboard.user?.name ||
    user?.full_name ||
    user?.name ||
    "User";

  const firstName = userName.split(" ")[0];

  // Pending requests
  const incomingPending = incomingRequests.filter(
    (request) => request.status?.toLowerCase() === "pending"
  ).length;

  const sentPending = sentRequests.filter(
    (request) => request.status?.toLowerCase() === "pending"
  ).length;

  const activeRequests =
    stats.active_requests ??
    stats.pending_requests ??
    dashboard.active_requests ??
    dashboard.pending_requests ??
    (incomingPending + sentPending);

  // Completed sessions
  const completedSessions = sessionsCompletedCount;

  // Rating
  const rating = myAverageRating;

  // Helper functions
  const getSkillName = (skill) => {
    if (typeof skill === "string") return skill;

    return (
      skill?.title ||
      skill?.name ||
      skill?.skill_name ||
      skill?.skill?.name ||
      "Unnamed Skill"
    );
  };

  const getInitials = (name) => {
    return (name || "U")
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const getRecommendationName = (person) => {
    return (
      person.full_name ||
      person.name ||
      person.teacher ||
      person.user?.full_name ||
      "Student"
    );
  };

  const getTeachingSkill = (person) => {
    const skills =
      person.teaching_skills ||
      person.wants_to_teach ||
      person.teaches ||
      person.skills ||
      [];

    if (Array.isArray(skills) && skills.length > 0) {
      return getSkillName(skills[0]);
    }

    return (
      person.skill_name ||
      person.teaching_skill ||
      person.skill?.name ||
      "Teaching Skill"
    );
  };

  const getSkillId = (person) => {
    return (
      person.user_skill_id ||
      person.teaching_skill_id ||
      person.id ||
      person.skill?.id
    );
  };

  const getProficiency = (skill) => {
    if (typeof skill === "string") return null;

    return (
      skill?.proficiency_level ||
      skill?.level ||
      skill?.proficiency ||
      null
    );
  };

  const getPercentage = (skill) => {
    const value = getProficiency(skill);

    if (!value) return null;

    const match = String(value).match(/\d+(\.\d+)?/);

    if (!match) return null;

    return Math.min(100, Math.max(0, Number(match[0])));
  };

  const getProfileRole = (person) => {
    return (
      person.profession ||
      person.designation ||
      person.occupation ||
      person.role_title ||
      "SkillXchange Student"
    );
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f7fc] text-slate-900">

      <StudentNavbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">

        {/* Welcome */}
        <section>
          <p className="text-sm font-semibold text-violet-600">
            Student Dashboard
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Good morning, {firstName} 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Ready to learn something new today?
          </p>
        </section>

        {/* Loading */}
        {loading && (
          <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl bg-white p-10 text-violet-600 shadow-sm">
            <Loader2 className="animate-spin" size={22} />

            <span className="text-sm font-medium">
              Loading your dashboard...
            </span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              Unable to load dashboard
            </p>

            <p className="mt-1 text-sm text-red-600">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && (
          <>

            {/* Statistics */}
            <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

              {/* Learning Skills */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <BookOpen size={20} />
                </div>

                <p className="mt-4 text-2xl font-black">
                  {learningSkills.length}
                </p>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Skills Learning
                </p>
              </div>

              {/* Completed Sessions */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-600">
                  <Clock3 size={20} />
                </div>

                <p className="mt-4 text-2xl font-black">
                  {completedSessions ?? "—"}
                </p>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Sessions Completed
                </p>
              </div>

              {/* Active Requests */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Users size={20} />
                </div>

                <p className="mt-4 text-2xl font-black">
                  {activeRequests}
                </p>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Active Requests
                </p>
              </div>

              {/* Rating */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                  <Star size={20} />
                </div>

                <p className="mt-4 text-2xl font-black">
                  {rating ?? "—"}
                </p>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Your Rating
                </p>
              </div>

            </section>

            {/* Search and Learning Skills */}
            <section className="mt-6 grid gap-6 lg:grid-cols-5">

              {/* Search */}
              <div className="rounded-2xl bg-gradient-to-br from-violet-700 via-purple-700 to-fuchsia-600 p-6 text-white sm:p-8 lg:col-span-3">

                <p className="text-sm font-semibold text-violet-200">
                  Discover
                </p>

                <h2 className="mt-2 text-2xl font-black">
                  Find Your Next Skill
                </h2>

                <p className="mt-2 max-w-lg text-sm leading-6 text-violet-100">
                  Search for skills you want to learn and find people who can teach you.
                </p>

                {/* Working Search Input */}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleSearch();
                  }}
                  className="mt-6 flex flex-col gap-3 sm:flex-row"
                >

                  {/* <div className="flex flex-1 items-center gap-3 rounded-xl bg-white px-4 py-3 text-slate-400">

                    <Search size={18} className="shrink-0" />

                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                      placeholder="Search Python, UI/UX, Excel..."
                      className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                    />

                  </div> */}

                  <button
                    type="submit"
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#0d0920] px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
                  >
                    Browse
                    <ArrowRight size={17} />
                  </button>

                </form>
              </div>

              {/* Learning Skills */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-sm font-semibold text-violet-600">
                      Your Learning Skills
                    </p>

                    <h2 className="mt-1 text-xl font-black">
                      Keep Growing
                    </h2>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <BookOpen size={19} />
                  </div>

                </div>

                <div className="mt-7 space-y-5">

                  {learningSkills.length > 0 ? (

                    learningSkills.slice(0, 3).map((skill, index) => {

                      const name = getSkillName(skill);
                      const proficiency = getProficiency(skill);
                      const percentage = getPercentage(skill);

                      return (
                        <div key={skill.id || index}>

                          <div className="mb-2 flex justify-between gap-2 text-xs">

                            <span className="font-medium text-slate-600">
                              {name}
                            </span>

                            <span className="font-semibold text-violet-600">
                              {proficiency || "Not specified"}
                            </span>

                          </div>

                          {percentage !== null && (
                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                              <div
                                className={`h-full rounded-full ${
                                  index % 2 === 0
                                    ? "bg-violet-600"
                                    : "bg-fuchsia-500"
                                }`}
                                style={{ width: `${percentage}%` }}
                              />

                            </div>
                          )}

                        </div>
                      );

                    })

                  ) : (

                    <div className="py-5 text-center">

                      <p className="text-sm text-slate-500">
                        You haven't added any learning skills yet.
                      </p>

                      <Link
                        to="/profile"
                        className="mt-3 inline-block text-sm font-semibold text-violet-600"
                      >
                        Add Learning Skills →
                      </Link>

                    </div>

                  )}

                </div>
              </div>

            </section>

            
            {/* Recent Reviews */}
            <section className="mt-10">

              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-violet-600">
                  Feedback
                </p>

                <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                  Recent Reviews
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  See what other students say about learning with you.
                </p>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                {recentReviews.length > 0 ? (

                  recentReviews.map((review) => (

                    <div
                      key={review.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >

                      {/* Reviewer information */}
                      <div className="flex items-center gap-3">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-500 text-sm font-bold text-white">
                          {(review.reviewer_name || "Student")
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">

                          <h3 className="truncate font-bold text-slate-900">
                            {review.reviewer_name || "Student"}
                          </h3>

                          <p className="text-xs text-slate-400">
                            {review.created_at
                              ? new Date(review.created_at).toLocaleDateString()
                              : "Recently"}
                          </p>

                        </div>

                      </div>

                      {/* Rating */}
                      <div className="mt-5 flex items-center gap-1">

                        {[1, 2, 3, 4, 5].map((star) => (

                          <Star
                            key={star}
                            size={17}
                            className={
                              star <= Number(review.rating)
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-200"
                            }
                          />

                        ))}

                        <span className="ml-2 text-sm font-bold text-slate-700">
                          {review.rating}/5
                        </span>

                      </div>

                      {/* Review comment */}
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        {review.comment || "No written comment was provided."}
                      </p>

                    </div>

                  ))

                ) : (

                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center sm:col-span-2 lg:col-span-3">

                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                      <Star size={26} />
                    </div>

                    <h3 className="mt-4 font-bold text-slate-800">
                      No reviews yet
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      Once other students complete sessions with you and submit reviews, their feedback will appear here.
                    </p>

                  </div>

                )}

              </div>

            </section>


            {/* Requests Shortcut */}
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between">

              <div>
                <h3 className="font-bold text-slate-900">
                  Manage Your Exchanges
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Check your incoming and sent skill exchange requests.
                </p>
              </div>

              <Link
                to="/requests"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 sm:mt-0"
              >
                View Requests
                <ArrowRight size={17} />
              </Link>

            </section>

          </>
        )}

      </div>

    </main>
  );
}

export default Dashboard;
