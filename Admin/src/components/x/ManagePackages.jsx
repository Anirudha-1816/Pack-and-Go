
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  deleteTrip,
  getAllTrips,
  updateTripVisibility,
} from "../../api/trips/tripsApi";
import {
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import { queryKeys } from "../../config/queryKeys";

// ---------- Settings ----------

const ADD_PAGE = "/admin/add-package";
const TRIPS_QUERY_KEY = queryKeys.trips.list;
const DAY = 86400000;

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN")}`;

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const small = (url, width) =>
  url?.includes("/upload/")
    ? url.replace(
        "/upload/",
        `/upload/w_${width},q_auto,f_auto/`
      )
    : url;

// ---------- Helpers ----------

function getTripStatus(trip) {
  const start = new Date(trip.date);
  const end = new Date(start.getTime() + trip.duration * DAY);
  const now = new Date();

  if (now < start) return "upcoming";
  if (now < end) return "running";

  return "completed";
}

function formatTrip(t) {
  return {
    id: t._id,
    code: t.tripIdentifier,
    title: `${t.from} to ${t.to}`,
    guide: t.guide,
    type: t.tripType,
    image: t.thumbnail?.url || t.banner?.url,
    date: t.date,
    duration: t.duration,
    price: t.pricePerHead,
    visible: t.isActive !== false,
    status: getTripStatus(t),
    deleted: t.isDeleted === true,
  };
}

// ---------- Styles ----------

const smallBtn =
  "inline-flex h-9 items-center justify-center rounded-lg border px-3.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a1a] disabled:cursor-not-allowed disabled:opacity-50";

const btnNormal = `${smallBtn} border-[#cfd8cb] bg-white text-[#0f3d2a] hover:bg-[#f1f5ee]`;

const btnDanger = `${smallBtn} border-[#e6c4c0] bg-white text-[#b3261e] hover:bg-[#fdf0ee]`;

const STATUS_STYLE = {
  upcoming: "bg-[#ffe9d6] text-[#8a3f00]",
  running: "bg-[#dff1e6] text-[#14633c]",
  completed: "bg-[#ececea] text-[#4a4f4b]",
  deleted: "bg-[#fbe3e0] text-[#8f1d17]",
};

const FILTERS = [
  ["all", "All"],
  ["upcoming", "Upcoming"],
  ["running", "Running"],
  ["completed", "Completed"],
  ["hidden", "Hidden"],
  ["deleted", "Deleted"],
];

// ---------- Reusable Components ----------

function Cell({ label, children }) {
  return (
    <div>
      <span className="mb-0.5 block text-xs text-[#7a877f] lg:hidden">
        {label}
      </span>
      {children}
    </div>
  );
}

function Badge({ className, children }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {children}
    </span>
  );
}

function DeleteDialog({ busy, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0a2b1e]/60 p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="delete-title"
          className="text-xl font-bold text-[#14211a]"
        >
          Delete this package?
        </h2>

        <p className="mt-3 rounded-lg bg-[#fff1e3] px-3 py-2 text-sm text-[#7a3a00]">
          This will soft delete the package. It will be hidden
          from all listings but not permanently removed.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            className={btnNormal}
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            className="inline-flex h-9 items-center rounded-lg bg-[#b3261e] px-4 text-sm font-semibold text-white transition hover:bg-[#8f1d17] disabled:opacity-50"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Deleting..." : "Yes, delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TripRow({ trip, busy, onToggle, onDelete }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-[#e3e8de] bg-white p-4 lg:grid-cols-[2.6fr_1fr_0.8fr_1fr_1.1fr_260px] lg:items-center lg:rounded-none lg:border-0 lg:border-b lg:px-5 lg:py-4 lg:last:border-b-0">
      <div className="flex items-center gap-4">
        <div
          className="h-16 w-16 shrink-0 rounded-xl bg-[linear-gradient(135deg,#ff9d2e,#1b7a4b)] bg-cover bg-center"
          style={
            trip.image
              ? {
                  backgroundImage: `url(${small(trip.image, 160)})`,
                }
              : undefined
          }
        />

        <div className="min-w-0">
          <p className="truncate font-semibold text-[#14211a]">
            {trip.title}
          </p>

          <p className="truncate text-sm text-[#55655b]">
            {trip.type}, guide {trip.guide}
          </p>

          <p className="truncate text-xs text-[#8a958d]">
            {trip.code}
          </p>
        </div>
      </div>

      <Cell label="Start date">
        <span className="text-sm">
          {formatDate(trip.date)}
        </span>
      </Cell>

      <Cell label="Duration">
        <span className="text-sm">
          {trip.duration} days
        </span>
      </Cell>

      <Cell label="Price">
        <span className="font-semibold text-[#0f3d2a]">
          {money(trip.price)}
        </span>

        <span className="text-xs text-[#7a877f]">
          {" "}/ person
        </span>
      </Cell>

      <Cell label="Status">
        <div className="flex flex-wrap gap-1.5">
          <Badge className={STATUS_STYLE[trip.status]}>
            {trip.status}
          </Badge>

          {!trip.visible && (
            <Badge className="border border-[#cfd8cb] bg-white text-[#55655b]">
              Hidden
            </Badge>
          )}

          {trip.deleted && (
            <Badge className="bg-[#fbe3e0] text-[#8f1d17]">
              Deleted
            </Badge>
          )}
        </div>
      </Cell>

      <div className="flex flex-wrap gap-2 lg:justify-end">
        <button
          className={btnNormal}
          onClick={() => onToggle(trip)}
          disabled={busy || trip.deleted}
        >
          {trip.visible ? "Hide" : "Show"}
        </button>

        <button
          className={btnDanger}
          onClick={() => onDelete(trip)}
          disabled={busy || trip.deleted}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

// ---------- Main Page ----------

export default function ManagePackages() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("soonest");

  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  // 1. Fetch trips using TanStack Query

  const {
    data: showTrips = [],
    isLoading,
    isError,
    refetch,
    error,
  } = useQuery({
    queryKey: TRIPS_QUERY_KEY,
    queryFn: getAllTrips,
    select: (data) => data.map(formatTrip),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ tripId, isActive }) =>
      updateTripVisibility(tripId, isActive),
  });

  const deleteMutation = useMutation({
    mutationFn: (tripId) => deleteTrip(tripId),
  });

  // 2. Show or hide a trip

  const toggleVisible = async (trip) => {
    try {
      setBusyId(trip.id);
      await toggleMutation.mutateAsync({
        tripId: trip.id,
        isActive: !trip.visible,
      });

      // Update the original API data in the query cache.
      // The cache contains raw trips, not formatted trips.

      queryClient.setQueryData(
        TRIPS_QUERY_KEY,
        (oldTrips) =>
          oldTrips?.map((t) =>
            t._id === trip.id
              ? {
                  ...t,
                  isActive: !trip.visible,
                }
              : t
          )
      );

      toast.success(
        trip.visible
          ? "Package hidden from the website"
          : "Package is live again"
      );
    } catch (err) {
      console.error("Toggle package visibility error:", err);

      toast.error(
        err.response?.data?.message ||
          "Could not update the package"
      );
    } finally {
      setBusyId(null);
    }
  };

  // 3. Soft delete a trip

  const deleteTrips = async () => {
    if (!toDelete) return;

    try {
      setBusyId(toDelete.id);
      await deleteMutation.mutateAsync(toDelete.id);

      // Keep the trip in the cache so it can appear
      // under the Deleted filter.

      queryClient.setQueryData(
        TRIPS_QUERY_KEY,
        (oldTrips) =>
          oldTrips?.map((t) =>
            t._id === toDelete.id
              ? {
                  ...t,
                  isDeleted: true,
                }
              : t
          )
      );

      toast.success("Package deleted");
      setToDelete(null);
    } catch (err) {
      console.error("Delete package error:", err);

      toast.error(
        err.response?.data?.message ||
          "Could not delete the package"
      );
    } finally {
      setBusyId(null);
    }
  };

  // 4. Calculate counts

  const counts = {
    all: showTrips.length,

    upcoming: showTrips.filter(
      (t) => t.status === "upcoming"
    ).length,

    running: showTrips.filter(
      (t) => t.status === "running"
    ).length,

    completed: showTrips.filter(
      (t) => t.status === "completed"
    ).length,

    hidden: showTrips.filter(
      (t) => !t.visible
    ).length,

    deleted: showTrips.filter(
      (t) => t.deleted === true
    ).length,
  };

  // 5. Search, filter and sorting

  const shown = showTrips
    .filter((t) =>
      filter === "hidden"
        ? !t.visible && !t.deleted
        : filter === "deleted"
          ? t.deleted === true
          : filter === "all"
            ? !t.deleted
            : !t.deleted && t.status === filter
    )
    .filter((t) =>
      `${t.title} ${t.code || ""} ${t.guide || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "latest") {
        return new Date(b.date) - new Date(a.date);
      }

      if (sortBy === "low") {
        return a.price - b.price;
      }

      if (sortBy === "high") {
        return b.price - a.price;
      }

      return new Date(a.date) - new Date(b.date);
    });

  const clearFilters = () => {
    setSearch("");
    setFilter("all");
  };

  // ---------- UI ----------

  return (
    <div className="min-h-screen bg-[#f5f7f2] px-5 py-8 font-['Figtree',system-ui,sans-serif] text-[#14211a] sm:px-8">
      <div className="mx-auto max-w-[1200px]">

        {/* Header */}

        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-['Instrument_Serif',Georgia,serif] text-[40px] font-normal leading-none text-[#0f3d2a]">
              Manage packages
            </h1>

            <p className="mt-2 text-[#55655b]">
              {isLoading
                ? "Loading packages..."
                : `${showTrips.length} packages in total`}
            </p>
          </div>

          <Link
            to={ADD_PAGE}
            className="inline-flex h-11 items-center rounded-[10px] bg-[#0f3d2a] px-5 text-[15px] font-semibold text-white transition hover:bg-[#0a2b1e] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#ff7a1a]"
          >
            Add trip or experience
          </Link>
        </header>

        {/* Filters and search */}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  filter === key
                    ? "border-[#0f3d2a] bg-[#0f3d2a] text-white"
                    : "border-[#d9ddd4] bg-white text-[#2b3a31] hover:border-[#1b7a4b]"
                }`}
              >
                {label}{" "}
                <span className="opacity-70">
                  {counts[key]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search by place, guide or trip ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-[#d9ddd4] bg-white px-4 text-sm placeholder:text-[#9aa59d] focus:border-[#0f3d2a] focus:outline-none focus:ring-4 focus:ring-[#0f3d2a]/10 sm:w-72"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-10 rounded-[10px] border border-[#d9ddd4] bg-white px-3 text-sm focus:border-[#0f3d2a] focus:outline-none focus:ring-4 focus:ring-[#0f3d2a]/10"
            >
              <option value="soonest">
                Date: soonest first
              </option>

              <option value="latest">
                Date: latest first
              </option>

              <option value="low">
                Price: low to high
              </option>

              <option value="high">
                Price: high to low
              </option>
            </select>
          </div>
        </div>

        {/* Loading */}

        {isLoading && (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-[92px] animate-pulse rounded-2xl bg-[#e6ece2]"
              />
            ))}
          </div>
        )}

        {/* Error */}

        {isError && (
          <div className="rounded-2xl border border-[#e3e8de] bg-white px-6 py-12 text-center">
            <p className="mb-4 text-[#55655b]">
              {error?.response?.data?.message ||
                error?.message ||
                "We could not load packages. Please try again."}
            </p>

            <button
              className={btnNormal}
              onClick={() => refetch()}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}

        {!isLoading &&
          !isError &&
          showTrips.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#bcc8b9] bg-white px-6 py-14 text-center">
              <h2 className="text-xl font-bold">
                No packages yet
              </h2>

              <p className="mb-5 mt-2 text-[#55655b]">
                Create your first package and it will show up here.
              </p>

              <Link
                to={ADD_PAGE}
                className={`${btnNormal} h-10`}
              >
                Add new package
              </Link>
            </div>
          )}

        {/* No search results */}

        {!isLoading &&
          !isError &&
          showTrips.length > 0 &&
          shown.length === 0 && (
            <div className="rounded-2xl border border-[#e3e8de] bg-white px-6 py-12 text-center">
              <p className="mb-4 text-[#55655b]">
                No packages match your search.
              </p>

              <button
                className={btnNormal}
                onClick={clearFilters}
              >
                Clear search and filters
              </button>
            </div>
          )}

        {/* Trip list */}

        {!isLoading &&
          !isError &&
          shown.length > 0 && (
            <div className="flex flex-col gap-3 lg:gap-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-[#e3e8de] lg:bg-white">

              <div className="hidden grid-cols-[2.6fr_1fr_0.8fr_1fr_1.1fr_260px] gap-4 border-b border-[#e3e8de] bg-[#f5f7f2] px-5 py-3 text-sm font-medium text-[#55655b] lg:grid">
                <span>Package</span>
                <span>Start date</span>
                <span>Duration</span>
                <span>Price</span>
                <span>Status</span>
                <span className="text-right">
                  Actions
                </span>
              </div>

              {shown.map((trip) => (
                <TripRow
                  key={trip.id}
                  trip={trip}
                  busy={busyId === trip.id}
                  onToggle={toggleVisible}
                  onDelete={setToDelete}
                />
              ))}
            </div>
          )}
      </div>

      {/* Delete confirmation */}

      {toDelete && (
        <DeleteDialog
          busy={busyId === toDelete.id}
          onCancel={() => setToDelete(null)}
          onConfirm={deleteTrips}
        />
      )}
    </div>
  );
}
