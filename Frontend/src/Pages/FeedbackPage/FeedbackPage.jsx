import { useEffect, useState } from "react";
import { getFeedback, getTargets } from "./feedbackApi";
import AddFeedbackModal from "./AddFeedbackModal";

/* ============================================================
   CARDS: stars, normal review card, photo/video post card
   ============================================================ */

function Stars({ value = 0 }) {
  return (
    <span className="text-lg leading-none text-amber-400" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="text-slate-300">{"★".repeat(5 - value)}</span>
    </span>
  );
}

// Cloudinary can give a still frame of a video if we ask for .jpg
function posterOf(url) {
  return url.replace(/\.[^./]+$/, ".jpg");
}

function UserRow({ feedback }) {
  const { user, createdAt, isVerified } = feedback;
  const date = new Date(createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="flex items-center gap-3">
      {user.image ? (
        <img src={user.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-100 font-semibold text-teal-700">
          {user.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
        <p className="text-xs text-slate-500">
          {date}
          {isVerified && <span className="ml-2 font-medium text-teal-700">Verified traveler</span>}
        </p>
      </div>
    </div>
  );
}

function NormalFeedbackCard({ feedback }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
      <UserRow feedback={feedback} />
      <Stars value={feedback.rating} />
      <p className="break-words text-sm leading-relaxed text-slate-700">{feedback.comment}</p>
    </article>
  );
}

// onOpenMedia(mediaList, startIndex) opens the viewer with ONLY this post's media
function SpecialFeedbackCard({ feedback, onOpenMedia }) {
  const { media, title } = feedback;
  const preview = media.slice(0, 4);
  const extra = media.length - preview.length;
  const photos = media.filter((m) => m.mediaType === "image").length;
  const videos = media.length - photos;
  const single = preview.length === 1;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className={`grid gap-0.5 bg-white ${single ? "grid-cols-1" : "grid-cols-2"}`}>
        {preview.map((item, index) => (
          <button
            key={item.publicId || index}
            type="button"
            onClick={() => onOpenMedia(media, index)}
            aria-label={`Open ${item.mediaType} ${index + 1} of ${media.length}`}
            className={`relative overflow-hidden bg-slate-100 ${single ? "aspect-video" : "aspect-square"}`}
          >
            <img
              src={item.mediaType === "video" ? posterOf(item.url) : item.url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {item.mediaType === "video" && (
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white">▶</span>
              </span>
            )}
            {index === 3 && extra > 0 && (
              <span className="absolute inset-0 grid place-items-center bg-black/60 text-xl font-semibold text-white">
                +{extra}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 p-4">
        {title && <h3 className="break-words font-semibold text-slate-900">{title}</h3>}
        <UserRow feedback={feedback} />
        <p className="text-xs text-slate-500">
          {photos > 0 && `${photos} ${photos === 1 ? "photo" : "photos"}`}
          {photos > 0 && videos > 0 && ", "}
          {videos > 0 && `${videos} ${videos === 1 ? "video" : "videos"}`}
        </p>
      </div>
    </article>
  );
}

/* ============================================================
   VIEWER: full-screen preview of one post's images and videos
   ============================================================ */

// Full-screen viewer. It only gets the media of ONE post, so galleries never mix.
function MediaViewer({ media, startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const [touchStartX, setTouchStartX] = useState(null);
  const item = media[index];
  const many = media.length > 1;

  function goNext() {
    setIndex((i) => (i + 1) % media.length);
  }
  function goPrev() {
    setIndex((i) => (i - 1 + media.length) % media.length);
  }

  // Keyboard: Esc closes, arrows move. Also stop the page behind from scrolling.
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % media.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + media.length) % media.length);
    }
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [media.length, onClose]);

  // Swipe on phones
  function handleTouchEnd(e) {
    if (touchStartX === null) return;
    const distance = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 50) distance < 0 ? goNext() : goPrev();
    setTouchStartX(null);
  }

  const stop = (e) => e.stopPropagation();
  const arrow = "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/25 sm:grid";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95" onClick={onClose} role="dialog" aria-modal="true">
      <div className="flex items-center justify-between p-4 text-white" onClick={stop}>
        <span className="text-sm">
          {index + 1} of {media.length}
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/15 px-3 py-1 text-lg hover:bg-white/25">
          ✕
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6 sm:px-16"
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={handleTouchEnd}
      >
        {many && (
          <button type="button" aria-label="Previous" className={`${arrow} left-3`} onClick={(e) => { stop(e); goPrev(); }}>
            ‹
          </button>
        )}

        {item.mediaType === "video" ? (
          <video
            key={item.url}
            src={item.url}
            poster={posterOf(item.url)}
            controls
            autoPlay
            playsInline
            onClick={stop}
            className="max-h-full max-w-full rounded-lg"
          />
        ) : (
          <img key={item.url} src={item.url} alt="" onClick={stop} className="max-h-full max-w-full rounded-lg object-contain" />
        )}

        {many && (
          <button type="button" aria-label="Next" className={`${arrow} right-3`} onClick={(e) => { stop(e); goNext(); }}>
            ›
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   PAGE: tabs, filter, trip/event sections
   ============================================================ */

const TABS = [
  { id: "NORMAL", label: "Reviews" },
  { id: "SPECIAL", label: "Photos and videos" },
];

// Put feedback of the same trip/event together, so every trip/event has its own section
function groupByTarget(items) {
  const groups = {};
  items.forEach((item) => {
    const key = `${item.targetType}:${item.targetId}`;
    if (!groups[key]) {
      groups[key] = { key, type: item.targetType, name: item.targetName, image: item.targetImage, items: [] };
    }
    groups[key].items.push(item);
  });
  return Object.values(groups);
}

function TargetGroup({ group, tab, onOpenMedia }) {
  const count = group.items.length;
  const noun = tab === "NORMAL" ? "review" : "post";

  return (
    <section className="mt-10">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        {group.image ? (
          <img src={group.image} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
        ) : (
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-xl">
            {group.type === "Trip" ? "🧳" : "🎉"}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold text-slate-900">{group.name}</h2>
          <p className="text-sm text-slate-500">
            {count} {noun}{count === 1 ? "" : "s"}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{group.type}</span>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map((item) =>
          tab === "NORMAL" ? (
            <NormalFeedbackCard key={item.id} feedback={item} />
          ) : (
            <SpecialFeedbackCard key={item.id} feedback={item} onOpenMedia={onOpenMedia} />
          )
        )}
      </div>
    </section>
  );
}

export default function FeedbackPage() {
  const [tab, setTab] = useState("NORMAL");
  const [filter, setFilter] = useState(""); // "" or "Trip:<id>" / "Event:<id>"
  const [targets, setTargets] = useState([]);

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [viewer, setViewer] = useState(null); // { media, index }
  const [notice, setNotice] = useState("");

  // Trips and events for the filter and for the Add feedback form
  useEffect(() => {
    getTargets()
      .then(setTargets)
      .catch((error) => {
        console.error("Could not load feedback targets:", error);
      });
  }, []);

  // Load feedback whenever the tab, filter or page changes
  useEffect(() => {
    let ignore = false;
    const [targetType, targetId] = filter ? filter.split(":") : [];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus("loading");

    getFeedback({ feedbackType: tab, targetType, targetId, page })
      .then((result) => {
        if (ignore) return;
        setItems((old) => (page === 1 ? result.items : [...old, ...result.items]));
        setTotalPages(result.totalPages);
        setStatus("ready");
      })
      .catch(() => !ignore && setStatus("error"));

    return () => {
      ignore = true;
    };
  }, [tab, filter, page, reloadKey]);

  function startOver() {
    setItems([]);
    setPage(1);
  }

  function changeTab(id) {
    startOver();
    setTab(id);
  }

  function changeFilter(value) {
    startOver();
    setFilter(value);
  }

  function handleSuccess(kind) {
    setModalOpen(false);
    if (kind === "normal") {
      startOver();
      setTab("NORMAL");
      setReloadKey((k) => k + 1);
      showNotice("Thanks! Your review is live.");
    } else {
      showNotice("Thanks! Your photos and videos will appear after admin approval.");
    }
  }

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => setNotice(""), 5000);
  }

  const groups = groupByTarget(items);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">What travelers say</h1>
          <p className="mt-2 max-w-xl text-slate-600">
            Honest reviews, photos and videos from our trips and events, shared by the people who went.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="rounded-full bg-teal-600 px-5 py-3 font-medium text-white hover:bg-teal-700"
        >
          Share your experience
        </button>
      </header>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" className="inline-flex self-start rounded-full bg-slate-100 p-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => changeTab(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                tab === item.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          value={filter}
          onChange={(e) => changeFilter(e.target.value)}
          aria-label="Filter by trip or event"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm sm:w-64"
        >
          <option value="">All trips and events</option>
          {targets.map((t) => (
            <option key={`${t.targetType}:${t.targetId}`} value={`${t.targetType}:${t.targetId}`}>
              {t.name} ({t.targetType})
            </option>
          ))}
        </select>
      </div>

      {status === "loading" && items.length === 0 && (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      )}

      {status === "error" && (
        <div className="mt-10 rounded-2xl bg-red-50 p-6 text-center text-red-700">
          <p>We could not load the feedback.</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-2 font-medium underline">
            Try again
          </button>
        </div>
      )}

      {status === "ready" && items.length === 0 && (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p className="font-medium text-slate-900">
            {tab === "NORMAL" ? "No reviews here yet" : "No photos or videos here yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Went on this trip? Be the first to share.</p>
          <button type="button" onClick={() => setModalOpen(true)} className="mt-4 rounded-full bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700">
            Share your experience
          </button>
        </div>
      )}

      {groups.map((group) => (
        <TargetGroup
          key={group.key}
          group={group}
          tab={tab}
          onOpenMedia={(media, index) => setViewer({ media, index })}
        />
      ))}

      {items.length > 0 && page < totalPages && (
        <div className="mt-10 text-center">
          <button
            type="button"
            disabled={status === "loading"}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-slate-300 px-6 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
          >
            {status === "loading" ? "Loading..." : "Show more"}
          </button>
        </div>
      )}

      {modalOpen && (
        <AddFeedbackModal targets={targets} onClose={() => setModalOpen(false)} onSuccess={handleSuccess} />
      )}

      {viewer && <MediaViewer media={viewer.media} startIndex={viewer.index} onClose={() => setViewer(null)} />}

      {notice && (
        <p role="status" className="fixed bottom-4 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-blue-300 px-5 py-3 text-sm text-blue-900 shadow-lg">
          {notice}
        </p>
      )}
    </main>
  );
}
