
import { useEffect, useState } from "react";
import {
  Check,
  X,
  Clock,
  MessageCircle,
  ArrowRight,
  Inbox,
  Send,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

const API_URL = "http://127.0.0.1:5000/api/exchanges";

function Requests() {
  const [activeTab, setActiveTab] = useState("incoming");
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("access_token");

      if (!token) {
        throw new Error("Please log in to view your requests.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [incomingResponse, sentResponse] = await Promise.all([
        fetch(`${API_URL}/incoming`, { headers }),
        fetch(`${API_URL}/sent`, { headers }),
      ]);

      const incomingData = await incomingResponse.json();
      const sentData = await sentResponse.json();

      if (!incomingResponse.ok) {
        throw new Error(
          incomingData.message || "Unable to load incoming requests."
        );
      }

      if (!sentResponse.ok) {
        throw new Error(
          sentData.message || "Unable to load sent requests."
        );
      }

      setIncomingRequests(incomingData.requests || []);
      setSentRequests(sentData.requests || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleRequestAction = async (exchangeId, status) => {
    try {
      setUpdatingId(exchangeId);

      const token = localStorage.getItem("access_token");

      const response = await fetch(`${API_URL}/${exchangeId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `Unable to ${status.toLowerCase()} request.`
        );
      }

      await fetchRequests();
    } catch (err) {
      alert(err.message || "Something went wrong.");
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "accepted":
        return "bg-green-100 text-green-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Recently";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Recently";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const displayedRequests =
    activeTab === "incoming" ? incomingRequests : sentRequests;

  const pendingIncomingCount = incomingRequests.filter(
    (request) => request.status?.toLowerCase() === "pending"
  ).length;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Exchange Requests
            </h1>
            <p className="mt-2 text-gray-600">
              Manage your incoming and sent skill exchange requests.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/messages"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 px-5 py-3 font-medium text-indigo-600 transition hover:bg-indigo-50"
            >
              <MessageCircle size={18} />
              Messages
            </Link>

            <Link
              to="/browse-skills"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-700"
            >
              Browse Skills
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>

        {/* Request Tabs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab("incoming")}
              className={`flex items-center gap-2 border-b-2 px-2 pb-4 font-semibold transition ${
                activeTab === "incoming"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Inbox size={18} />
              Incoming
              {pendingIncomingCount > 0 && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
                  {pendingIncomingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("sent")}
              className={`flex items-center gap-2 border-b-2 px-2 pb-4 font-semibold transition ${
                activeTab === "sent"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Send size={18} />
              Sent
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {sentRequests.length}
              </span>
            </button>
          </div>

          <button
            onClick={fetchRequests}
            disabled={loading}
            className="mb-3 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl bg-white py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="text-gray-600">Loading your requests...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-medium text-red-700">{error}</p>
            <button
              onClick={fetchRequests}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && displayedRequests.length === 0 && (
          <div className="rounded-xl bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
              {activeTab === "incoming" ? (
                <Inbox size={30} className="text-indigo-500" />
              ) : (
                <Send size={30} className="text-indigo-500" />
              )}
            </div>

            <h2 className="text-xl font-semibold text-gray-900">
              {activeTab === "incoming"
                ? "No incoming requests yet"
                : "No sent requests yet"}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-gray-500">
              {activeTab === "incoming"
                ? "When someone sends you a skill exchange request, it will appear here."
                : "Explore available skills and send an exchange request to get started."}
            </p>

            {activeTab === "sent" && (
              <Link
                to="/browse-skills"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700"
              >
                Explore Skills
                <ArrowRight size={18} />
              </Link>
            )}
          </div>
        )}

        {/* Request Cards */}
        {!loading && !error && displayedRequests.length > 0 && (
          <div className="space-y-5">
            {displayedRequests.map((request) => {
              const isIncoming = activeTab === "incoming";
              const isPending =
                request.status?.toLowerCase() === "pending";
              const isAccepted =
                request.status?.toLowerCase() === "accepted";

              const personName = isIncoming
                ? request.requester_name
                : request.receiver_name;

              return (
                <div
                  key={request.id}
                  className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                    {/* Person and Request Details */}
                    <div className="flex flex-1 gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                        {personName
                          ? personName
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()
                          : "U"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {personName || "Unknown user"}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              request.status
                            )}`}
                          >
                            {request.status || "Pending"}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-gray-500">
                          {isIncoming
                            ? "Sent you an exchange request"
                            : "You sent an exchange request"}
                        </p>

                        {/* Exchange Skills */}
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg bg-indigo-50 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-indigo-500">
                              {isIncoming ? "They offer" : "You offer"}
                            </p>
                            <p className="mt-1 font-semibold text-gray-900">
                              {request.skill_offered || "Not specified"}
                            </p>
                          </div>

                          <div className="rounded-lg bg-purple-50 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-purple-500">
                              {isIncoming ? "They want to learn" : "They offer"}
                            </p>
                            <p className="mt-1 font-semibold text-gray-900">
                              {request.skill_requested || "Not specified"}
                            </p>
                          </div>
                        </div>

                        {/* Message */}
                        {request.message && (
                          <div className="mt-4 rounded-lg bg-gray-50 p-3">
                            <div className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
                              <MessageCircle size={15} />
                              Message
                            </div>
                            <p className="text-sm leading-relaxed text-gray-600">
                              {request.message}
                            </p>
                          </div>
                        )}

                        {/* Date */}
                        <div className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                          <Clock size={15} />
                          {formatDate(request.created_at)}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 flex-row flex-wrap gap-2 lg:flex-col">
                      {isIncoming && isPending ? (
                        <>
                          <button
                            onClick={() =>
                              handleRequestAction(request.id, "Accepted")
                            }
                            disabled={updatingId === request.id}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Check size={17} />
                            {updatingId === request.id
                              ? "Updating..."
                              : "Accept"}
                          </button>

                          <button
                            onClick={() =>
                              handleRequestAction(request.id, "Rejected")
                            }
                            disabled={updatingId === request.id}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <X size={17} />
                            Reject
                          </button>
                        </>
                      ) : isAccepted ? (
                        <Link
                          to={`/messages/${request.id}`}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          <MessageCircle size={17} />
                          Start Conversation
                          <ArrowRight size={16} />
                        </Link>
                      ) : (
                        <span className="text-sm text-gray-400">
                          {request.status?.toLowerCase() === "rejected"
                            ? "Request rejected"
                            : "Waiting for response"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Requests;
