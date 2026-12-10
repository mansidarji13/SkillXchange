
import {
  Search,
  Clock3,
  ArrowRight,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Users,
  Star,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";

function Matches() {
  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH REAL MATCHES FROM BACKEND
  const fetchMatches = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("access_token");

      if (!token) {
        setError("Please log in to view your matches.");
        return;
      }

      const response = await fetch(
        "http://127.0.0.1:5000/api/skills/matches",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load matches."
        );
      }

      setMatches(data.matches || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  // DYNAMIC CATEGORIES
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        matches.map((person) => person.category).filter(Boolean)
      ),
    ];

    return ["All", ...uniqueCategories];
  }, [matches]);

  // SEARCH AND FILTER
  const filteredMatches = useMemo(() => {
    return matches.filter((person) => {
      const matchesCategory =
        category === "All" ||
        person.category === category;

      const searchText = search.toLowerCase().trim();

      const searchableText = [
        person.name,
        person.role,
        person.skill,
        person.wants_to_learn,
        person.bio,
        ...(person.tags || []),
        ...(person.teaching_matches || []).map(
          (skill) => skill.title
        ),
        ...(person.learning_matches || []).map(
          (skill) => skill.title
        ),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchableText.includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [matches, search, category]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f7fc] text-slate-900">

      <StudentNavbar />

      {/* HEADER */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-600">
                <Sparkles size={17} />
                Smart Recommendations
              </div>

              <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Your Matches
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                Find students whose skills and learning goals match
                what you're looking for.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Users size={18} className="text-violet-600" />

              <span>
                {filteredMatches.length}{" "}
                {filteredMatches.length === 1
                  ? "match"
                  : "matches"}{" "}
                found
              </span>
            </div>

          </div>
        </div>
      </section>

      {/* SEARCH AND FILTERS */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10">

          <div className="flex flex-col gap-4 lg:flex-row">

            {/* SEARCH */}
            <div className="relative w-full lg:max-w-xl">

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search people, Python, UI/UX..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />

            </div>

            {/* REFRESH */}
            <button
              type="button"
              onClick={fetchMatches}
              disabled={loading}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-600 disabled:opacity-50"
            >
              <SlidersHorizontal size={18} />
              Refresh
            </button>

          </div>

          {/* DYNAMIC CATEGORIES */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">

            {categories.map((item) => (

              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  category === item
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-200"
                    : "bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-600"
                }`}
              >
                {item}
              </button>

            ))}

          </div>
        </div>
      </section>

      {/* MATCHES */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">

        <div className="mb-6">

          <p className="text-sm font-bold uppercase tracking-widest text-violet-600">
            Recommended for you
          </p>

          <h2 className="mt-2 text-2xl font-black sm:text-3xl">
            People You May Connect With
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            These recommendations are based on your skills and
            learning interests.
          </p>

        </div>

        {/* LOADING */}
        {loading ? (

          <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">

            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-violet-100 border-t-violet-600" />

            <p className="mt-5 text-sm font-medium text-slate-500">
              Finding your best skill matches...
            </p>

          </div>

        ) : error ? (

          /* ERROR */
          <div className="rounded-3xl border border-red-100 bg-white px-6 py-16 text-center">

            <h3 className="text-lg font-bold text-red-600">
              Unable to load matches
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={fetchMatches}
              className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Try Again
            </button>

          </div>

        ) : filteredMatches.length > 0 ? (

          /* MATCH CARDS */
          <div className="grid gap-5 lg:grid-cols-2">

            {filteredMatches.map((person) => (

              <MatchCard
                key={person.user_id}
                person={person}
              />

            ))}

          </div>

        ) : (

          /* EMPTY STATE */
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <Search size={24} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              {matches.length === 0
                ? "No matches available yet"
                : "No matches found"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {matches.length === 0
                ? "Add skills to teach and learn in your profile, or wait for more students to join."
                : "Try another search term or select a different category."}
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("All");
                fetchMatches();
              }}
              className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Refresh Matches
            </button>

          </div>

        )}

      </section>
    </main>
  );
}


// MATCH CARD
function MatchCard({ person }) {

  const initials = person.name
    ?.split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "ST";
  
  const profileImageUrl = person.profile_image
    ? person.profile_image.startsWith("http")
      ? person.profile_image
      : `http://127.0.0.1:5000${person.profile_image}`
    : "";

  const teachingSkills =
    person.teaching_matches?.map((skill) => skill.title) || [];

  const learningSkills =
    person.learning_matches?.map((skill) => skill.title) || [];

  return (

    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/50 sm:p-6">

      {/* TOP */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div className="flex items-center gap-4">

          {profileImageUrl ? (

            <img
              src={profileImageUrl}
              alt={person.name}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />

          ) : (

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold text-white">
              {initials}
            </div>

          )}

          <div>

            <h3 className="text-lg font-bold text-slate-900">
              {person.name}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {person.role || "Student"}
            </p>

            <div className="mt-2 flex items-center gap-1.5">

              <Star
                size={14}
                className="text-amber-400"
              />

              <span className="text-xs text-slate-500">
                SkillXchange member
              </span>

            </div>

          </div>
        </div>

        {/* MATCH SCORE */}
        <div className="w-fit rounded-xl bg-violet-50 px-3 py-2">

          <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-500">
            Match
          </p>

          <p className="mt-0.5 text-lg font-black text-violet-700">
            {person.match}%
          </p>

        </div>

      </div>

      {/* SKILLS */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">

        <div className="rounded-2xl bg-violet-50 p-4">

          <p className="text-xs font-semibold text-violet-600">
            Can teach you
          </p>

          <p className="mt-1.5 font-bold text-slate-900">
            {teachingSkills.length
              ? teachingSkills.join(", ")
              : person.skill}
          </p>

        </div>

        <div className="rounded-2xl bg-slate-50 p-4">

          <p className="text-xs font-semibold text-slate-500">
            Wants to learn
          </p>

          <p className="mt-1.5 font-bold text-slate-900">
            {learningSkills.length
              ? learningSkills.join(", ")
              : "Not specified"}
          </p>

        </div>

      </div>

      {/* DESCRIPTION */}
      <p className="mt-5 text-sm leading-6 text-slate-500">
        {person.bio || "This student is interested in sharing skills and learning together."}
      </p>

      {/* TAGS */}
      <div className="mt-5 flex flex-wrap gap-2">

        {(person.tags || []).map((tag) => (

          <span
            key={tag}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-500"
          >
            {tag}
          </span>

        ))}

      </div>

      {/* INFO */}
      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">

        <div className="flex items-center gap-1.5">
          <Clock3 size={15} />
          {person.availability}
        </div>

        {person.location && (
          <div>
            {person.location}
          </div>
        )}

      </div>

      {/* ACTIONS */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">

        <Link
          to={`/skill/${person.id}`}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
        >
          View Profile
          <ArrowRight size={16} />
        </Link>

        <Link
          to={`/skill/${person.id}`}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/15 transition hover:bg-violet-700"
        >
          <MessageCircle size={17} />
          Request Exchange
        </Link>

      </div>

    </article>
  );
}

export default Matches;
