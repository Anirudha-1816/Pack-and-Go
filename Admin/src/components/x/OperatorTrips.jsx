import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../config/queryKeys";
import {
  FaCalendar,
  FaCheckCircle,
  FaClock,
  FaFileAlt,
  FaMapMarkerAlt,
  FaRoute,
  FaSyncAlt,
  FaTimes,
  FaTimesCircle,
  FaTrashAlt,
  FaUtensils,
} from "react-icons/fa";
import toast from "react-hot-toast";
import {
  fetchOperatorTrips,
  approveOperatorTrip,
  rejectOperatorTrip,
  deleteOperatorTrip,
} from "../../api/trips/operatorTripsApi.js";
import styles from "./OperatorTrips.module.css";

// ---------- Constants ----------
const MIN_REJECTION_REASON = 10;
const TABS = ["pending", "approved", "rejected", "all"];

const STATUS_STYLE = {
  pending: "bg-[#fff1d6] text-[#8a5a00]",
  approved: "bg-[#dff1e6] text-[#14633c]",
  rejected: "bg-[#fbe3e0] text-[#8f1d17]",
};

const DEFAULT_TERMS = [
  "Your seat is confirmed only after the payment is complete.",
  "Carry a valid government ID proof on the trip.",
  "Reach the pickup point 15 minutes before the pickup time.",
  "Cancellation and refund follow the Pack&Go cancellation policy.",
  "The plan can change because of weather or road conditions.",
];

// What each admin action calls, and the toast messages for it
const ACTIONS = {
  approve: {
    call: approveOperatorTrip,
    done: "approved and published for travelers.",
    fail: "Could not approve the package.",
  },
  reject: {
    call: rejectOperatorTrip,
    done: "was rejected.",
    fail: "Could not reject the package.",
  },
  delete: {
    call: deleteOperatorTrip,
    done: "was deleted.",
    fail: "Could not delete the package.",
  },
};

// Text for the approve and delete confirmation dialogs
const CONFIRM = {
  approve: {
    verb: "Approve",
    text: "This will publish the package to the public trips list where travelers can discover and book it. The operator will be able to see bookings.",
    note: 'The status will change to "Approved" and the package will be live immediately.',
    label: "Approve and publish",
    busyLabel: "Approving...",
  },
  delete: {
    verb: "Delete",
    text: "Please confirm that you want to delete this operator trip.",
    note: "The operator trip will be soft deleted and removed from all listings.",
    label: "Yes, delete",
    busyLabel: "Deleting...",
    danger: true,
  },
};

// ---------- Toasts ----------
const notify = (type, message, color) =>
  toast[type](message, {
    style: {
      background: "#ffffff",
      color: "#0f172a",
      border: "1px solid #e2e8f0",
      borderLeft: `4px solid ${color}`,
      borderRadius: "12px",
      padding: "12px 16px",
      fontSize: "14px",
      boxShadow: "0 4px 16px rgba(15, 23, 42, 0.08)",
    },
    iconTheme: { primary: color, secondary: "#ffffff" },
  });

const showSuccess = (message) => notify("success", message, "#0f766e");
const showError = (message) => notify("error", message, "#dc2626");

// ---------- Helpers ----------
const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const formatTime = (time) => {
  if (!time) return "";
  const [hour, minute] = time.split(":");
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
};

const formatPrice = (price) => `₹${Number(price || 0).toLocaleString("en-IN")}`;

const initials = (name = "") =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// ---------- Shared styles ----------
const btnBase =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a1a] disabled:cursor-not-allowed disabled:opacity-50";
const btnNormal = `${btnBase} border-[#cfd8cb] bg-white text-[#0f3d2a] hover:bg-[#f1f5ee]`;
const btnPrimary = `${btnBase} border-[#0f3d2a] bg-[#0f3d2a] text-white hover:bg-[#0a2b1e]`;
const btnDanger = `${btnBase} border-[#e6c4c0] bg-white text-[#b3261e] hover:bg-[#fdf0ee]`;
const btnDangerSolid = `${btnBase} border-[#b3261e] bg-[#b3261e] text-white hover:bg-[#8f1d17]`;

const fieldStyle =
  "rounded-[10px] border border-[#d9ddd4] bg-white text-sm focus:border-[#0f3d2a] focus:outline-none focus:ring-4 focus:ring-[#0f3d2a]/10";
const fontStyle = "font-['Figtree',system-ui,sans-serif] text-[#14211a]";
const factsGrid = "grid gap-3 sm:grid-cols-2";
const asideCard = "rounded-xl border border-[#e3e8de] p-4";

// ---------- Small UI pieces ----------
function StatusPill({ status, className = "" }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        STATUS_STYLE[status] || "bg-gray-100 text-gray-700"
      } ${className}`}
    >
      {status}
    </span>
  );
}

function TierBadge({ label, value }) {
  const off = value === "Not included" || value === "Not needed";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        off ? "bg-[#f4f4f2] text-[#8a8f8c]" : "bg-[#e8eff1] text-[#24566f]"
      }`}
    >
      <span className="font-bold">{off ? "✕" : "✓"}</span>
      {label}: {value}
    </span>
  );
}

function ImagePreview({ url, alt, className = "" }) {
  if (!url) return null;
  const optimizedUrl = url.includes("/upload/")
    ? url.replace("/upload/", "/upload/w_800,q_auto,f_auto/")
    : url;
  return (
    <img src={optimizedUrl} alt={alt} className={`object-cover ${className}`} loading="lazy" />
  );
}

function FactRow({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div>
      <p className="text-xs text-[#61717b]">{label}</p>
      <p className="break-words text-sm font-semibold text-[#243746]">{value}</p>
    </div>
  );
}

function DetailSection({ title, icon: Icon, children }) {
  return (
    <section className="border-b border-[#e8e5de] py-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#142b3b]">
        <Icon size={18} className="text-[#2f6b8a]" />
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

// ---------- Modal pieces ----------
function ModalOverlay({ onClose, wide = false, children }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Rendered on document.body so the admin layout (sidebar, sticky header,
  // animated route wrapper) cannot cover, clip or offset it.
  return createPortal(
    <div
      className={`fixed inset-0 z-50 grid place-items-center bg-[#0d202d]/65 p-4 ${fontStyle}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ${
          wide ? "max-w-5xl" : "max-w-lg"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

function CloseButton({ onClose }) {
  return (
    <button
      type="button"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8eff1] text-[#142b3b] transition hover:bg-[#b3261e] hover:text-white"
      onClick={onClose}
      aria-label="Close"
    >
      <FaTimes size={18} />
    </button>
  );
}

function ModalHeader({ title, onClose }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#e8e5de] px-6 py-4">
      <h2 className="text-xl font-bold text-[#142b3b]">{title}</h2>
      <CloseButton onClose={onClose} />
    </div>
  );
}

function DialogFooter({ onClose, busy, disabled, danger, label }) {
  return (
    <div className="flex justify-end gap-3 pt-2">
      <button type="button" className={btnNormal} onClick={onClose} disabled={busy}>
        Cancel
      </button>
      <button type="submit" className={danger ? btnDangerSolid : btnPrimary} disabled={busy || disabled}>
        {label}
      </button>
    </div>
  );
}

// ---------- Dialogs ----------
function RejectDialog({ trip, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const length = reason.trim().length;
  const tooShort = length < MIN_REJECTION_REASON;

  return (
    <ModalOverlay onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(reason.trim());
        }}
      >
        <ModalHeader title={`Reject "${trip.title}"?`} onClose={onClose} />
        <div className="flex flex-col gap-3 px-6 pb-6 pt-2">
          <p className="text-sm text-[#55655b]">
            Write a reason. The operator will see it, so keep it clear and polite.
          </p>
          <label htmlFor="rejection-reason" className="text-sm font-medium text-[#2b3a31]">
            Reason for rejection
          </label>
          <textarea
            id="rejection-reason"
            rows={4}
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Tell the operator why the package was not approved"
            disabled={busy}
            className={`${fieldStyle} w-full resize-none px-4 py-3 text-[15px] placeholder:text-[#9aa59d]`}
          />
          <p className="text-[13px] text-[#7a877f]">
            {tooShort ? `At least ${MIN_REJECTION_REASON} characters (${length} so far)` : `${length} characters`}
          </p>
          <DialogFooter
            onClose={onClose}
            busy={busy}
            disabled={tooShort}
            danger
            label={busy ? "Rejecting..." : "Reject package"}
          />
        </div>
      </form>
    </ModalOverlay>
  );
}

function ConfirmDialog({ trip, verb, text, note, label, busyLabel, danger, busy, onClose, onConfirm }) {
  const NoteIcon = danger ? FaTimesCircle : FaCheckCircle;

  return (
    <ModalOverlay onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm();
        }}
      >
        <ModalHeader title={`${verb} "${trip.title}"?`} onClose={onClose} />
        <div className="flex flex-col gap-4 px-6 pb-6 pt-2">
          <p className="text-sm text-[#55655b]">{text}</p>
          <div
            className={`rounded-xl p-4 ${danger ? "bg-[#fdf0ee] text-[#8f1d17]" : "bg-[#eef7f1] text-[#14633c]"}`}
          >
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <NoteIcon size={16} /> This action cannot be undone.
            </p>
            <p className="mt-1 text-xs">{note}</p>
          </div>
          <DialogFooter onClose={onClose} busy={busy} danger={danger} label={busy ? busyLabel : label} />
        </div>
      </form>
    </ModalOverlay>
  );
}

// ---------- Trip card (list view) ----------
function OperatorTripCard({ trip, onClick }) {
  const operator = trip.operator || {};

  return (
    <article
      className={styles.card}
      onClick={() => onClick(trip)}
      onKeyDown={(e) => e.key === "Enter" && onClick(trip)}
      role="button"
      tabIndex={0}
    >
      <div className={styles.cardImage}>
        <ImagePreview url={trip.thumbnail?.url} alt={trip.title} className="h-full w-full" />
        <StatusPill status={trip.status} className={styles.cardStatus} />
      </div>

      <div className={styles.cardContent}>
        <h3 className={styles.cardTitle}>{trip.title}</h3>
        <p className={styles.cardDestination}>
          <FaMapMarkerAlt size={14} />
          {trip.destination}
        </p>

        <div className={styles.cardMeta}>
          <span className={styles.metaItem}>
            <FaCalendar size={14} />
            {formatDate(trip.date)}
          </span>
          <span className={styles.metaItem}>{formatPrice(trip.pricePerHead)} / person</span>
        </div>

        <div className={styles.cardFooter}>
          <div className={styles.operatorInfo}>
            <span className={styles.operatorAvatar}>{initials(operator.name)}</span>
            <span className={styles.operatorName}>{operator.name || "Unknown"}</span>
          </div>
          <span className={styles.submittedDate}>Submitted {formatDate(trip.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}

// ---------- Detail modal ----------
function DetailView({ trip, busy, onClose, onAction }) {
  const operator = trip.operator || {};
  const details = trip.categoryDetails || {};
  const isCurated = trip.category === "curated-trips";
  const isSelfDrop = trip.pickupDropType === "self";
  const nights = Math.max(trip.duration - 1, 0);
  const eventType = details.eventType || details.activityType || trip.tripType || "Event";

  const eventRows = [
    ["Category", trip.category?.replace(/-/g, " ")],
    ["Type", details.eventType || details.activityType],
    ["Event time", [details.startTime, details.endTime].filter(Boolean).join(" - ")],
    ["Activity duration", details.duration && `${details.duration} ${details.durationUnit || ""}`.trim()],
    ["Difficulty", details.difficultyLevel],
    [
      "Age group",
      details.ageGroup === "custom" ? `${details.minimumAge}-${details.maximumAge}` : details.ageGroup,
    ],
    ["Atmosphere", details.atmosphere],
    ["Dress code", details.dressCode],
    ["Food & drinks", details.foodAndDrinks],
    ["Guide included", details.guideIncluded],
    ["Safety instructions", details.safetyInstructions],
    ["What's included", details.whatsIncluded],
    ["What's excluded", details.whatsExcluded],
  ].filter(([, value]) => value);

  // Give every roadmap stop its "Day 1" / "Day 2-3" label
  let day = 1;
  const stops = (trip.roadmap || []).map((stop) => {
    const days = stop.days || 1;
    const label = days === 1 ? `Day ${day}` : `Day ${day}-${day + days - 1}`;
    // eslint-disable-next-line react-hooks/immutability
    day += days;
    return { ...stop, days, label };
  });

  return (
    <ModalOverlay onClose={onClose} wide>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e5de] px-6 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold text-[#142b3b]">{trip.title}</h2>
          <p className="text-sm text-[#55655b]">
            {trip.destination} • {formatDate(trip.date)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusPill status={trip.status} />
          {trip.status === "pending" && (
            <>
              <button className={btnDanger} onClick={() => onAction("reject")} disabled={busy}>
                <FaTimesCircle size={14} /> Reject
              </button>
              <button className={btnPrimary} onClick={() => onAction("approve")} disabled={busy}>
                <FaCheckCircle size={14} /> Approve
              </button>
            </>
          )}
          <CloseButton onClose={onClose} />
        </div>
      </div>

      {/* Content */}
      <div className="grid overflow-y-auto lg:grid-cols-[1fr_340px]">
        <div className="px-6 py-2">
          <div className="grid gap-4 py-4 md:grid-cols-2">
            <ImagePreview url={trip.banner?.url} alt={`${trip.title} banner`} className="h-64 w-full rounded-2xl" />
            <ImagePreview
              url={trip.thumbnail?.url}
              alt={`${trip.title} thumbnail`}
              className="h-64 w-full rounded-2xl"
            />
          </div>

          <DetailSection title="Description" icon={FaFileAlt}>
            <p className="text-sm leading-relaxed text-[#2b3a31]">{trip.description}</p>
          </DetailSection>

          <DetailSection title="Quick checks" icon={FaRoute}>
            <div className={factsGrid}>
              <FactRow label="Start date" value={formatDate(trip.date)} />
              <FactRow label="Duration" value={`${trip.duration} days / ${nights} nights`} />
              <FactRow label={isCurated ? "Trip type" : "Event type"} value={eventType} />
              <FactRow label="Guide" value={trip.guide} />
              <FactRow label="Max travelers" value={trip.maxTravelers} />
              <FactRow label="Price per head" value={formatPrice(trip.pricePerHead)} />
              <FactRow label="Operator" value={operator.name || "Unknown"} />
              <FactRow label="Submitted" value={formatDate(trip.createdAt)} />
            </div>
          </DetailSection>

          {!isCurated && eventRows.length > 0 && (
            <DetailSection title="Event details" icon={FaCalendar}>
              <div className={factsGrid}>
                {eventRows.map(([label, value]) => (
                  <FactRow key={label} label={label} value={value} />
                ))}
              </div>
            </DetailSection>
          )}

          <DetailSection title="Pickup & Drop" icon={FaMapMarkerAlt}>
            <div className={factsGrid}>
              {isSelfDrop ? (
                <FactRow label="Meetup point" value={trip.meetupPoint || "Not specified"} />
              ) : (
                <>
                  <FactRow label="Pickup time" value={formatTime(trip.pickupTime)} />
                  <FactRow label="Pickup location" value={trip.pickupLocation} />
                  <FactRow label="Drop time" value={formatTime(trip.dropTime)} />
                  <FactRow label="Drop location" value={trip.dropLocation} />
                </>
              )}
            </div>
            <FactRow
              label="Service type"
              value={
                isSelfDrop
                  ?  
                  "Self drop & pickup (travelers come and go on their own If you need Pikup & drop service, please check our contacts service we share operator contacts for pickup & drop service)"
                  
                  : "Pickup & drop service (operator provides transport)"
              }
            />
          </DetailSection>

          <DetailSection title="Includes" icon={FaUtensils}>
            <div>
              <p className="text-xs text-[#61717b]">Meals</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {trip.meals?.length > 0 ? (
                  trip.meals.map((meal) => (
                    <span key={meal} className="rounded-full bg-[#142b3b] px-2.5 py-0.5 text-xs font-semibold text-white">
                      {meal}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-[#8a8f8c]">Not included</span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <TierBadge label="Stay" value={trip.stays} />
              <TierBadge label="Travel" value={trip.travel} />
            </div>
          </DetailSection>

          <DetailSection title="Roadmap" icon={FaRoute}>
            {stops.map((stop, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-xl border border-[#e8e5de] p-4 sm:flex-row sm:items-center"
              >
                <span className="shrink-0 self-start rounded-full bg-[#142b3b] px-3 py-1 text-xs font-bold text-white">
                  {stop.label}
                </span>
                <div>
                  <h4 className="font-semibold text-[#142b3b]">{stop.place}</h4>
                  <p className="text-sm text-[#61717b]">
                    {stop.days} {stop.days === 1 ? "day" : "days"} here
                  </p>
                  {stop.note && <p className="mt-1 text-sm text-[#2b3a31]">{stop.note}</p>}
                </div>
              </div>
            ))}
            <p className="pt-1 text-center text-sm font-semibold text-[#142b3b]">
              {stops.length} places, {day - 1} days in total
            </p>
          </DetailSection>

          <DetailSection title="Terms" icon={FaFileAlt}>
            {trip.termsType === "custom" ? (
              <p className="whitespace-pre-line text-sm leading-relaxed">{trip.customTerms}</p>
            ) : (
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
                {DEFAULT_TERMS.map((term) => (
                  <li key={term}>{term}</li>
                ))}
              </ol>
            )}
          </DetailSection>
        </div>

        {/* Side panel */}
        <aside className="space-y-4 border-t border-[#e8e5de] bg-[#fafbfa] p-6 lg:border-l lg:border-t-0">
          <div className={`${asideCard} bg-white`}>
            <h4 className="mb-3 font-semibold text-[#142b3b]">Operator</h4>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e4efe8] font-semibold text-[#0f3d2a]">
                {initials(operator.name)}
              </span>
              <div className="min-w-0">
                <p className="font-medium text-[#142b3b]">{operator.name || "Unknown"}</p>
                <p className="break-words text-sm text-[#55655b]">{operator.email}</p>
              </div>
            </div>
          </div>

          {trip.status === "approved" && trip.approvedTrip && (
            <div className={`${asideCard} bg-white`}>
              <h4 className="mb-2 font-semibold text-[#142b3b]">Live trip</h4>
              <p className="text-sm text-[#55655b]">This package is live and travelers can book it.</p>
            </div>
          )}

          {trip.status === "rejected" && (
            <div className={`${asideCard} bg-[#fdf0ee] text-[#8f1d17]`}>
              <h4 className="mb-2 flex items-center gap-1.5 font-semibold">
                <FaTimesCircle size={16} /> Rejection reason
              </h4>
              <p className="text-sm">{trip.rejectionReason || "No reason was given."}</p>
            </div>
          )}

          {trip.status === "pending" && (
            <div className={`${asideCard} bg-[#fff1d6] text-[#8a5a00]`}>
              <h4 className="mb-2 flex items-center gap-1.5 font-semibold">
                <FaClock size={16} /> Pending approval
              </h4>
              <p className="text-sm">
                Waiting for admin review. Once approved, it will be published for travelers.
              </p>
            </div>
          )}

          <button className={btnDanger} onClick={() => onAction("delete")} disabled={busy}>
            <FaTrashAlt size={14} /> Delete
          </button>
        </aside>
      </div>
    </ModalOverlay>
  );
}

// ---------- Main page ----------
export default function OperatorTrips() {
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [selected, setSelected] = useState(null); // trip open in the detail modal
  const [action, setAction] = useState(null); // "approve" | "reject" | "delete" | null
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  // Fetch every trip once. Tabs, counts, search and sorting all happen on this list.
  const {
    data: trips = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.operatorTrips.list(),
    queryFn: () => fetchOperatorTrips(),
  });

  // Stop the page behind the modal from scrolling
  useEffect(() => {
    if (!selected) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selected]);

  const runAction = async (reason) => {
    const { call, done, fail } = ACTIONS[action];
    setBusy(true);
    try {
      await call(selected._id, reason);
      showSuccess(`${selected.title} ${done}`);
      setAction(null);
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.operatorTrips.all });
    } catch (err) {
      console.error(`Could not ${action}:`, err);
      showError(err.response?.data?.message || fail);
    } finally {
      setBusy(false);
    }
  };

  // Escape or an outside click should close only the top-most modal
  const closeDetail = () => !action && setSelected(null);

  const countOf = (key) =>
    key === "all" ? trips.length : trips.filter((trip) => trip.status === key).length;
  const pending = countOf("pending");

  const query = search.toLowerCase();
  const shown = trips
    .filter(
      (trip) =>
        (tab === "all" || trip.status === tab) &&
        `${trip.title} ${trip.destination} ${trip.operator?.name || ""}`.toLowerCase().includes(query)
    )
    .sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)) * (sortBy === "oldest" ? -1 : 1));

  const subtitle = isLoading
    ? "Loading trips..."
    : pending > 0
    ? `${pending} ${pending === 1 ? "trip is" : "trips are"} waiting for your review.`
    : "No pending trips waiting for review.";

  const empty = search
    ? { title: "No trips match your search", text: "Try a different title, destination or operator." }
    : tab === "pending"
    ? { title: "You are all caught up", text: "New operator trip submissions will show up here." }
    : { title: "Nothing here yet", text: "Trips with this status will show up here." };

  return (
    <div className={`min-h-screen bg-[#f5f7f2] px-5 py-8 sm:px-8 ${fontStyle}`}>
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-['Instrument_Serif',Georgia,serif] text-[40px] font-normal leading-none text-[#0f3d2a]">
              Operator trips
            </h1>
            <p className="mt-2 text-[#55655b]">{subtitle}</p>
          </div>
          <button className={btnNormal} onClick={() => refetch()} disabled={isLoading || isFetching}>
            <FaSyncAlt size={13} className={isFetching ? "animate-spin" : ""} />
            {isFetching ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {/* Tabs, search, sort */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {TABS.map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition ${
                  tab === key
                    ? "border-[#0f3d2a] bg-[#0f3d2a] text-white"
                    : "border-[#d9ddd4] bg-white text-[#2b3a31] hover:border-[#1b7a4b]"
                }`}
              >
                {key}{" "}
                <span
                  className={
                    key === "pending" && pending > 0 && tab !== key
                      ? "rounded-full bg-[#ff7a1a] px-1.5 text-xs font-semibold text-[#17261e]"
                      : "opacity-70"
                  }
                >
                  {countOf(key)}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Search by title, destination, operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${fieldStyle} h-10 w-full px-4 placeholder:text-[#9aa59d] sm:w-80`}
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`${fieldStyle} h-10 px-3`}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-[#e6ece2]" />
            ))}
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="rounded-2xl border border-[#e3e8de] bg-white px-6 py-12 text-center">
            <p className="mb-4 text-[#55655b]">
              {error?.response?.data?.message ||
                error?.message ||
                "We could not load the operator trips. Please try again."}
            </p>
            <button className={btnNormal} onClick={() => refetch()}>
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && shown.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#bcc8b9] bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-bold">{empty.title}</h2>
            <p className="mt-2 text-[#55655b]">{empty.text}</p>
            {search && (
              <button className={`${btnNormal} mt-5`} onClick={() => setSearch("")}>
                Clear search
              </button>
            )}
          </div>
        )}

        {/* Trip list */}
        {!isLoading && !isError && shown.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((trip) => (
              <OperatorTripCard key={trip._id} trip={trip} onClick={setSelected} />
            ))}
          </div>
        )}

        {/* Detail modal and dialogs */}
        {selected && <DetailView trip={selected} busy={busy} onClose={closeDetail} onAction={setAction} />}

        {action === "reject" && (
          <RejectDialog trip={selected} busy={busy} onClose={() => setAction(null)} onConfirm={runAction} />
        )}

        {(action === "approve" || action === "delete") && (
          <ConfirmDialog
            {...CONFIRM[action]}
            trip={selected}
            busy={busy}
            onClose={() => setAction(null)}
            onConfirm={runAction}
          />
        )}
      </div>
    </div>
  );
}