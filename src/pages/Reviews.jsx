
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StudentNavbar from "../components/StudentNavbar";
import {
  Star,
  MessageSquare,
  Send,
  X,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Award,
  User,
  CalendarDays,
  BookOpen,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api";

function Reviews() {
  const [sessions, setSessions] = useState([]);
  const [receivedReviews, setReceivedReviews] = useState([]);
  const [reviewedSessionIds, setReviewedSessionIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedSession, setSelectedSession] = useState(null);

  const [form, setForm] = useState({
    rating: 5,
    comment: "",
  });

  const token = localStorage.getItem("access_token");
  const currentUser = JSON.parse(localStorage.getItem("user") || "null");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // Load sessions, received reviews and submitted review information.
  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      if (!token || !currentUser?.id) {
        throw new Error("Please log in to view your reviews.");
      }

      const [sessionResponse, reviewResponse] = await Promise.all([
        fetch(`${API_URL}/sessions/`, { headers }),
        fetch(`${API_URL}/reviews/my`, { headers }),
      ]);

      const sessionData = await sessionResponse.json();
      const reviewData = await reviewResponse.json();

      if (!sessionResponse.ok || !reviewResponse.ok) {
        throw new Error(
          sessionData.message ||
          reviewData.message ||
          "Unable to load reviews."
        );
      }

      const allSessions = sessionData.sessions || [];
      setSessions(allSessions);
      setReceivedReviews(reviewData.reviews || []);

      // Check which completed sessions the current user has reviewed.
      const completedSessions = allSessions.filter(
        (session) => session.status === "Completed"
      );

      const reviewChecks = await Promise.all(
        completedSessions.map(async (session) => {
          try {
            const response = await fetch(
              `${API_URL}/reviews/session/${session.id}`,
              { headers }
            );

            if (!response.ok) return null;

            const data = await response.json();

            const alreadyReviewed = (data.reviews || []).some(
              (review) =>
                Number(review.reviewer_id) === Number(currentUser.id)
            );

            return alreadyReviewed ? session.id : null;
          } catch {
            return null;
          }
        })
      );

      setReviewedSessionIds(reviewChecks.filter(Boolean));
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const completedSessions = sessions.filter(
    (session) => session.status === "Completed"
  );

  const pendingReviews = completedSessions.filter(
    (session) => !reviewedSessionIds.includes(session.id)
  );

  const averageRating =
    receivedReviews.length > 0
      ? (
          receivedReviews.reduce(
            (total, review) => total + Number(review.rating),
            0
          ) / receivedReviews.length
        ).toFixed(1)
      : "0.0";

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const getOtherPerson = (session) => {
    return Number(session.teacher_id) === Number(currentUser?.id)
      ? session.learner_name
      : session.teacher_name;
  };

  const openReviewForm = (session) => {
    setSelectedSession(session);
    setForm({ rating: 5, comment: "" });
    setError("");
    setSuccess("");
  };

  const closeReviewForm = () => {
    setSelectedSession(null);
    setForm({ rating: 5, comment: "" });
  };

  const submitReview = async (event) => {
    event.preventDefault();

    if (!selectedSession) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/reviews/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          session_id: selectedSession.id,
          rating: form.rating,
          comment: form.comment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setSuccess("Your review has been submitted successfully!");
      closeReviewForm();

      await fetchData();
    } catch (err) {
      setError(err.message || "Unable to submit your review.");
    } finally {
      setSaving(false);
    }
  };

  const renderStars = (rating, size = 18) => (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= Number(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-slate-300"
          }
        />
      ))}
    </div>
  );

  return (
    <>
      <StudentNavbar />

      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

          {/* Header */}
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold text-violet-600">
              COMMUNITY FEEDBACK
            </p>

            <h1 className="text-3xl font-black text-slate-900">
              Reviews & Ratings
            </h1>

            <p className="mt-2 text-slate-500">
              Share your learning experience and see what others think about you.
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle size={19} className="shrink-0" />
              {success}
            </div>
          )}

          {/* Rating Statistics */}
          <div className="mb-8 grid gap-5 sm:grid-cols-3">

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                <Star size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Average Rating
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-3xl font-black text-slate-900">
                  {averageRating}
                </span>
                <span className="text-sm text-slate-400">/ 5.0</span>
              </div>

              <div className="mt-2">
                {renderStars(Number(averageRating))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <MessageSquare size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Reviews Received
              </p>

              <p className="mt-2 text-3xl font-black text-slate-900">
                {receivedReviews.length}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Feedback from your learning partners
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
                <Award size={24} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Pending Reviews
              </p>

              <p className="mt-2 text-3xl font-black text-slate-900">
                {pendingReviews.length}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Completed sessions awaiting your feedback
              </p>
            </div>
          </div>

          {/* Pending Reviews */}
          <section className="mb-10">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Sessions Awaiting Your Review
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Give feedback to people you've completed a session with.
                </p>
              </div>

              <button
                onClick={fetchData}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-white"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-slate-500">
                Loading your reviews...
              </div>
            ) : pendingReviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <CheckCircle size={28} />
                </div>

                <h3 className="text-lg font-bold text-slate-800">
                  You're All Caught Up!
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {completedSessions.length === 0
                    ? "Complete a learning session to unlock the review feature."
                    : "You've already reviewed all your completed sessions."}
                </p>

                <Link
                  to="/sessions"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
                >
                  <BookOpen size={17} />
                  View Sessions
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {pendingReviews.map((session) => (
                  <div
                    key={session.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
                        {session.skill_name}
                      </span>

                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                        Completed
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">
                      Learning Session
                    </h3>

                    <div className="mt-4 space-y-3 text-sm text-slate-600">
                      <div className="flex items-center gap-3">
                        <User size={17} className="text-violet-500" />
                        Review: <strong>{getOtherPerson(session)}</strong>
                      </div>

                      <div className="flex items-center gap-3">
                        <CalendarDays size={17} className="text-violet-500" />
                        {formatDate(session.scheduled_at)}
                      </div>

                      <div className="flex items-center gap-3">
                        <BookOpen size={17} className="text-violet-500" />
                        {Number(session.teacher_id) === Number(currentUser?.id)
                          ? "You were the teacher"
                          : "You were the learner"}
                      </div>
                    </div>

                    <button
                      onClick={() => openReviewForm(session)}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-700"
                    >
                      <Star size={18} />
                      Write a Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Received Reviews */}
          <section>
            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                Reviews Received
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Feedback shared by your learning partners.
              </p>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-slate-500">
                Loading received reviews...
              </div>
            ) : receivedReviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                  <Star size={28} />
                </div>

                <h3 className="text-lg font-bold text-slate-800">
                  No Reviews Yet
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Once someone reviews your completed session, their feedback will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {receivedReviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-lg font-bold text-violet-700">
                          {review.reviewer_name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900">
                            {review.reviewer_name}
                          </h3>

                          <p className="mt-1 text-xs text-slate-400">
                            Session #{review.session_id}
                          </p>

                          <div className="mt-2">
                            {renderStars(review.rating)}
                          </div>
                        </div>
                      </div>

                      <span className="text-xs text-slate-400">
                        {formatDate(review.created_at)}
                      </span>
                    </div>

                    {review.comment ? (
                      <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                        "{review.comment}"
                      </div>
                    ) : (
                      <p className="mt-4 text-sm italic text-slate-400">
                        No written comment provided.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Review Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-violet-600">
                  SHARE YOUR EXPERIENCE
                </p>

                <h2 className="mt-1 text-2xl font-black text-slate-900">
                  Write a Review
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Reviewing {getOtherPerson(selectedSession)}
                </p>
              </div>

              <button
                onClick={closeReviewForm}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={submitReview}>
              <div className="mb-6">
                <label className="mb-3 block text-sm font-semibold text-slate-700">
                  How was your experience?
                </label>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          rating: star,
                        }))
                      }
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        size={34}
                        className={
                          star <= form.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        }
                      />
                    </button>
                  ))}
                </div>

                <p className="mt-2 text-sm font-semibold text-amber-600">
                  {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][
                    form.rating
                  ]}
                </p>
              </div>

              <div className="mb-6">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Your Feedback (Optional)
                </label>

                <textarea
                  rows="5"
                  maxLength={2000}
                  value={form.comment}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      comment: event.target.value,
                    }))
                  }
                  placeholder="Share your experience with this learning partner..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.comment.length}/2000 characters
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeReviewForm}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  <Send size={17} />
                  {saving ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Reviews;
