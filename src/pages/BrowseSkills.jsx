
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Search,
  SlidersHorizontal,
  Star,
  Users,
  Clock3,
  ArrowRight,
  MapPin,
  Laptop,
} from "lucide-react";

import StudentNavbar from "../components/StudentNavbar";

const API_URL = "http://127.0.0.1:5000/api/skills/";

function BrowseSkills() {
  const [skills, setSkills] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [learningMode, setLearningMode] = useState("All");

  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // ==========================================
  // FETCH TEACHERS AND THEIR SKILLS FROM BACKEND
  // ==========================================

  useEffect(() => {
    const fetchSkills = async () => {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to browse skills.");
        }

        const response = await fetch(API_URL, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load available skills."
          );
        }

        setSkills(data.skills || []);

      } catch (err) {
        console.error("Browse Skills API Error:", err);
        setError(err.message || "Something went wrong.");

      } finally {
        setLoading(false);
      }
    };

    fetchSkills();
  }, [retry]);

  // ==========================================
  // DYNAMIC CATEGORIES
  // ==========================================

  const categories = useMemo(() => {
    const availableCategories = [
      ...new Set(
        skills.flatMap((teacher) =>
          teacher.skills
            .map((skill) => skill.category)
            .filter(Boolean)
        )
      ),
    ];

    return ["All", ...availableCategories];
  }, [skills]);

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredSkills = useMemo(() => {
    return skills.filter((teacher) => {

      const searchText = search.toLowerCase();

      // Search teacher details and all their skills
      const matchesSearch =
        (teacher.teacher || "").toLowerCase().includes(searchText) ||
        (teacher.bio || "").toLowerCase().includes(searchText) ||
        (teacher.location || "").toLowerCase().includes(searchText) ||
        teacher.skills.some((skill) =>
          [
            skill.title,
            skill.category,
            skill.description,
            skill.level,
          ].some((value) =>
            (value || "").toLowerCase().includes(searchText)
          )
        );

      // Category filter
      const matchesCategory =
        category === "All" ||
        teacher.skills.some(
          (skill) => skill.category === category
        );

      // Learning mode filter
      const mode = (teacher.learning_mode || "").toLowerCase();

      const matchesMode =
        learningMode === "All" ||
        mode === learningMode.toLowerCase() ||
        (learningMode === "Online" && mode === "both") ||
        (learningMode === "In Person" && mode === "both");

      return matchesSearch && matchesCategory && matchesMode;
    });
  }, [skills, search, category, learningMode]);

  // ==========================================
  // RESET FILTERS
  // ==========================================

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setLearningMode("All");
  };

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f8f7fc]">

      <StudentNavbar />

      {/* ================= HEADER ================= */}

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">

            <div>
              <p className="text-sm font-semibold text-violet-600">
                Skill Marketplace
              </p>

              <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Browse Skills
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                Discover students who can teach what you want to learn
                and exchange your own skills along the way.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Users size={18} className="text-violet-600" />

              <span>
                {skills.length} Skills available
              </span>
            </div>

          </div>
        </div>
      </section>

      {/* ================= SEARCH AND FILTERS ================= */}

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10">

          <div className="flex flex-col gap-4 lg:flex-row">

            {/* Search */}

            <div className="relative w-full lg:max-w-xl">

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Python, UI/UX, React..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />

            </div>

            {/* Filter Button */}

            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-600"
            >
              <SlidersHorizontal size={18} />
              Filters
            </button>

          </div>

          {/* Learning Mode Filters */}

          {showFilters && (
            <div className="mt-4 flex flex-wrap items-center gap-3">

              <span className="text-sm font-semibold text-slate-600">
                Learning Mode:
              </span>

              {["All", "Online", "In Person", "Both"].map((mode) => (

                <button
                  key={mode}
                  type="button"
                  onClick={() => setLearningMode(mode)}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    learningMode === mode
                      ? "bg-violet-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-violet-50"
                  }`}
                >
                  {mode}
                </button>

              ))}

            </div>
          )}

          {/* Dynamic Category Buttons */}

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

      {/* ================= SKILL CARDS ================= */}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-slate-900">
            Skills you may like
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {filteredSkills.length}{" "}
            {filteredSkills.length === 1 ? "skill" : "skills"} found
          </p>

        </div>

        {/* Loading */}

        {loading && (
          <div className="rounded-2xl bg-white p-12 text-center text-slate-500">
            Loading available skills...
          </div>
        )}

        {/* Error */}

        {!loading && error && (

          <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">

            <h3 className="text-lg font-bold text-slate-900">
              Unable to load skills
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-5 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Try Again
            </button>

          </div>
        )}

        {/* Cards */}

        {!loading && !error && filteredSkills.length > 0 && (

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            {filteredSkills.map((teacher) => (

              <SkillCard
                key={teacher.user_id}
                teacher={teacher}
              />

            ))}

          </div>

        )}

        {/* Empty State */}

        {!loading && !error && filteredSkills.length === 0 && (

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-violet-50 text-violet-600">
              <Search size={24} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              No skills found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {skills.length === 0
                ? "No other students have added teaching skills yet."
                : "Try another search term or change your filters."}
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Clear Filters
            </button>

          </div>

        )}

      </main>

    </div>
  );
}


// ==========================================
// INDIVIDUAL TEACHER CARD
// ONE CARD PER TEACHER
// ==========================================

function SkillCard({ teacher }) {

  const initials = (teacher.teacher || "Student")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const profileImageUrl = teacher.profile_image
    ? teacher.profile_image.startsWith("http")
      ? teacher.profile_image
      : `http://127.0.0.1:5000${teacher.profile_image}`
    : "";
  const uniqueCategories = [
    ...new Set(
      teacher.skills
        .map((skill) => skill.category)
        .filter(Boolean)
    ),
  ];

  const uniqueLevels = [
    ...new Set(
      teacher.skills
        .map((skill) => skill.level)
        .filter(Boolean)
    ),
  ];

  const description =
    teacher.bio ||
    teacher.skills.find((skill) => skill.description)?.description ||
    "Connect with this student to learn more about their skills.";

  const firstSkill = teacher.skills[0];

  return (

    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/50 sm:p-6">

      {/* Teacher Information */}

      <div className="flex items-start gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white">

          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt={teacher.teacher}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            initials
          )}

        </div>

        <div className="min-w-0 flex-1">

          <p className="truncate text-sm font-semibold text-slate-900">
            {teacher.teacher}
          </p>

          <p className="text-xs text-slate-400">
            Can teach {teacher.skills.length}{" "}
            {teacher.skills.length === 1 ? "skill" : "skills"}
          </p>

        </div>

      </div>


      {/* Category and Proficiency Badges */}

      <div className="mt-5 flex flex-wrap gap-2">

        {uniqueCategories.map((item) => (

          <span
            key={item}
            className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600"
          >
            {item}
          </span>

        ))}

        {uniqueLevels.map((level) => (

          <span
            key={level}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
          >
            {level}
          </span>

        ))}

      </div>


      {/* Skill Titles */}

      <div className="mt-4">

        <h3 className="text-xl font-bold text-slate-900">
          {teacher.skills.length === 1
            ? teacher.skills[0].title
            : "Skills I Can Teach"}
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          {description}
        </p>

      </div>


      {/* All Teaching Skills as Chips */}

      <div className="mt-4 flex flex-wrap gap-2">

        {teacher.skills.map((item) => (

          <Link
            key={item.id}
            to={`/skill/${item.id}`}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600"
          >
            {item.title}
          </Link>

        ))}

      </div>


      {/* Bottom Information */}

      <div className="mt-auto pt-5">

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">

          {teacher.location && (

            <div className="flex items-center gap-1.5">
              <MapPin size={15} />
              {teacher.location}
            </div>

          )}

          {teacher.availability && (

            <div className="flex items-center gap-1.5">
              <Clock3 size={15} />
              {teacher.availability}
            </div>

          )}

          {teacher.learning_mode && (

            <div className="flex items-center gap-1.5">
              <Laptop size={15} />
              {teacher.learning_mode}
            </div>

          )}

        </div>


        {/* View Skill Button */}

        {firstSkill && (

          <Link
            to={`/skill/${firstSkill.id}`}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            View Skill

            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />

          </Link>

        )}

      </div>

    </article>

  );
}

export default BrowseSkills;
