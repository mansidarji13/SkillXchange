
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Clock,
  BookOpen,
  Users,
  CheckCircle,
  MessageCircle,
  MapPin,
  Laptop,
  Star,
} from "lucide-react";

import StudentNavbar from "../components/StudentNavbar";
import ExchangeRequestModal from "../components/dashboard/ExchangeRequestModal";

const API_URL = "http://127.0.0.1:5000/api/skills";

function SkillDetails() {
  const { id } = useParams();

  const [skill, setSkill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isRequestModalOpen, setIsRequestModalOpen] =
    useState(false);

  // Fetch selected skill from backend
  useEffect(() => {
    const fetchSkillDetails = async () => {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to view skill details.");
        }

        const response = await fetch(`${API_URL}/${id}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load skill details."
          );
        }

        setSkill(data.skill);

      } catch (err) {
        console.error("Skill Details Error:", err);
        setError(err.message || "Something went wrong.");

      } finally {
        setLoading(false);
      }
    };

    fetchSkillDetails();
  }, [id]);

  const initials = (skill?.teacher || "Student")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const profileImageUrl = skill?.profile_image
    ? skill.profile_image.startsWith("http")
      ? skill.profile_image
      : `http://127.0.0.1:5000${skill.profile_image}`
    : "";

  return (
    <div className="min-h-screen bg-[#f8f7fc] text-slate-900">

      <StudentNavbar />

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8 lg:px-10">
          <Link
            to="/browse-skills"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-600"
          >
            <ArrowLeft size={18} />
            Back to Browse Skills
          </Link>
        </div>
      </header>

      {/* Loading */}
      {loading && (
        <div className="mx-auto max-w-7xl px-5 py-20 text-center text-slate-500">
          Loading skill details...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="mx-auto max-w-7xl px-5 py-20 text-center">
          <h2 className="text-xl font-bold text-slate-900">
            Unable to load skill details
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            {error}
          </p>

          <Link
            to="/browse-skills"
            className="mt-6 inline-flex rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Back to Browse Skills
          </Link>
        </div>
      )}

      {/* Skill Details */}
      {!loading && !error && skill && (
        <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10 lg:py-16">

          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.8fr]">

            {/* Main Information */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">

              {/* Category and Level */}
              <div className="flex flex-wrap items-center gap-3">

                {skill.category && (
                  <span className="rounded-full bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700">
                    {skill.category}
                  </span>
                )}

                {skill.level && (
                  <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600">
                    {skill.level}
                  </span>
                )}

              </div>

              {/* Title */}
              <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                {skill.title}
              </h1>

              <p className="mt-5 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
                {skill.description ||
                  "Connect with this student to learn more about this skill."}
              </p>

              {/* Teacher */}
              <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-7 sm:flex-row sm:items-center">

                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-lg font-bold text-white">

                  {profileImageUrl ? (
                    <img
                      src={profileImageUrl}
                      alt={skill.teacher}
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    initials
                  )}

                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Can teach this skill
                  </p>

                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {skill.teacher}
                  </h2>
                </div>

                {/* <div className="flex items-center gap-1 sm:ml-auto">
                  <Star
                    size={18}
                    className="text-amber-400"
                  />

                  <span className="text-sm text-slate-500">
                    Ratings will appear after completed and reviewed sessions.
                  </span>
                </div> */}

              </div>

              {/* Other Skills Teacher Can Teach */}
              <div className="mt-10">

                <h2 className="text-xl font-bold text-slate-900">
                  Other skills this teacher can teach
                </h2>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">

                  {skill.teaches
                    ?.filter((item) => item.id !== skill.skill_id)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"
                      >
                        <CheckCircle
                          size={19}
                          className="mt-0.5 shrink-0 text-violet-600"
                        />

                        <div>
                          <p className="text-sm font-medium text-slate-700">
                            {item.title}
                          </p>

                          {item.level && (
                            <p className="mt-1 text-xs text-slate-400">
                              {item.level}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}

                  {(!skill.teaches ||
                    skill.teaches.filter(
                      (item) => item.id !== skill.skill_id
                    ).length === 0) && (
                    <p className="text-sm text-slate-500">
                      This is the only teaching skill currently listed.
                    </p>
                  )}

                </div>
              </div>

              {/* Teacher Bio */}
              {skill.bio && (
                <div className="mt-10 border-t border-slate-100 pt-7">

                  <h2 className="text-xl font-bold text-slate-900">
                    About the teacher
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {skill.bio}
                  </p>

                </div>
              )}

            </section>

            {/* Profile / Request Card */}
            <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

              {/* Teacher Profile */}
              <div className="flex items-center gap-4">

                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xl font-bold text-white">

                  {profileImageUrl ? (
                  <img
                    src={profileImageUrl}
                    alt={skill.teacher}
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  initials
                )}

                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Skill mentor
                  </p>

                  <h2 className="mt-1 text-xl font-bold">
                    {skill.teacher}
                  </h2>
                </div>

              </div>

              {/* Learning Mode */}
              <div className="mt-7 rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-3">
                  <Laptop size={19} className="text-violet-600" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Learning Mode
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {skill.learning_mode || "Not specified"}
                    </p>
                  </div>
                </div>

              </div>

              {/* Availability */}
              <div className="mt-4 rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-3">
                  <Clock size={19} className="text-violet-600" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Availability
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {skill.availability || "Not specified"}
                    </p>
                  </div>
                </div>

              </div>

              {/* Location */}
              {skill.location && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">

                  <div className="flex items-center gap-3">
                    <MapPin size={19} className="text-violet-600" />

                    <div>
                      <p className="text-xs text-slate-500">
                        Location
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {skill.location}
                      </p>
                    </div>
                  </div>

                </div>
              )}

              {/* Skills Teacher Wants to Learn */}
              <div className="mt-7 rounded-2xl bg-violet-50 p-5">

                <p className="text-sm font-semibold text-violet-700">
                  They want to learn
                </p>

                {skill.wants_to_learn?.length > 0 ? (

                  <div className="mt-3 flex flex-wrap gap-2">

                    {skill.wants_to_learn.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-900"
                      >
                        {item.title}
                      </span>
                    ))}

                  </div>

                ) : (
                  <p className="mt-2 text-sm text-slate-600">
                    No learning skills added yet.
                  </p>
                )}

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Offer a skill you know in exchange for learning{" "}
                  {skill.title}.
                </p>

              </div>

              {/* Request Button */}
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(true)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5"
              >
                <MessageCircle size={19} />
                Request Skill Exchange
              </button>

              <p className="mt-4 text-center text-xs leading-5 text-slate-400">
                Send a request and explain what you'd like to learn
                and what you can teach in return.
              </p>

            </aside>

          </div>

          {/* Bottom Information */}
          <section className="mt-8 grid gap-6 md:grid-cols-3">

            <div className="rounded-2xl border border-slate-200 bg-white p-6">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Users size={21} />
              </div>

              <h3 className="mt-5 font-bold text-slate-900">
                Peer Learning
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Learn directly from another student who has practical
                experience with this skill.
              </p>

            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <BookOpen size={21} />
              </div>

              <h3 className="mt-5 font-bold text-slate-900">
                Learn by Doing
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Exchange knowledge through practical sessions and
                real learning activities.
              </p>

            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Star size={21} />
              </div>

              <h3 className="mt-5 font-bold text-slate-900">
                Build Your Reputation
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Complete exchanges, receive ratings, and build your
                reputation in the SkillXchange community.
              </p>

            </div>

          </section>

        </main>
      )}

      {/* Exchange Request Modal */}
      {skill && (
        <ExchangeRequestModal
          skill={skill}
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
        />
      )}

    </div>
  );
}

export default SkillDetails;
