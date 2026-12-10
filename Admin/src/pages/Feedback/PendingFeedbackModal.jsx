import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { getPendingFeedback, moderateFeedback } from "./feedbackApi";

export default function PendingFeedbackModal({ onClose }) {
  const [pendingFeedback, setPendingFeedback] = useState([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState("");
  const [queueNotice, setQueueNotice] = useState("");
  const [busyFeedbackId, setBusyFeedbackId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    let active = true;
    getPendingFeedback()
      .then((items) => {
        if (active) setPendingFeedback(items);
      })
      .catch((error) => {
        if (active) {
          setQueueError(error.response?.data?.message || "Could not load pending feedback.");
        }
      })
      .finally(() => {
        if (active) setQueueLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function handleModeration(item, status) {
    setBusyFeedbackId(item._id);
    setQueueError("");
    setQueueNotice("");
    try {
      await moderateFeedback(item._id, status);
      setPendingFeedback((items) => items.filter((feedback) => feedback._id !== item._id));
      setQueueNotice(`Feedback ${status.toLowerCase()}.`);
    } catch (error) {
      setQueueError(error.response?.data?.message || "Could not update feedback status.");
    } finally {
      setBusyFeedbackId("");
    }
  }

  function retryLoading() {
    setQueueLoading(true);
    setQueueError("");
    setReloadKey((key) => key + 1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pending-feedback-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[#fafaf7] text-[#243746] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#e4e6e3] bg-white p-5 sm:p-6">
          <div>
            <h2 id="pending-feedback-title" className="text-xl font-semibold">
              Pending photo and video submissions
            </h2>
            <p className="mt-1 text-sm text-[#61717b]">Approve posts to make them visible to travelers.</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="rounded-full bg-[#e8eff1] px-3 py-1 text-sm font-semibold text-[#2f6b8a]">
              {pendingFeedback.length} pending
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close pending feedback"
              className="rounded-full p-2 text-[#61717b] hover:bg-[#e8eff1] hover:text-[#243746]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="overflow-y-auto p-5 sm:p-6">
          {queueError && (
            <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <span>{queueError}</span>
              {queueLoading === false && pendingFeedback.length === 0 && (
                <button type="button" onClick={retryLoading} className="font-semibold underline">
                  Try again
                </button>
              )}
            </div>
          )}
          {queueNotice && (
            <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {queueNotice}
            </p>
          )}

          {queueLoading ? (
            <p className="py-8 text-center text-sm text-[#61717b]">Loading pending submissions…</p>
          ) : pendingFeedback.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#61717b]">No pending submissions.</p>
          ) : (
            <div className="grid gap-4">
              {pendingFeedback.map((item) => (
                <article key={item._id} className="rounded-xl border border-[#e4e6e3] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {item.user?.name || "Traveler"} · {item.targetName}
                      </p>
                      <p className="mt-1 text-sm text-[#61717b]">
                        {item.feedbackType === "SPECIAL" ? "Photos and videos" : "Review"} ·{" "}
                        {new Date(item.createdAt).toLocaleDateString("en-IN")}
                      </p>
                      {item.title && <p className="mt-3 font-medium">{item.title}</p>}
                      {item.comment && <p className="mt-2 whitespace-pre-wrap text-sm">{item.comment}</p>}
                    </div>
                    {item.isVerified && (
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                        Verified traveler
                      </span>
                    )}
                  </div>

                  {item.media?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      {item.media.map((media, index) =>
                        media.mediaType === "video" ? (
                          <video
                            key={media.publicId || index}
                            src={media.url}
                            controls
                            className="max-h-48 max-w-full rounded-lg"
                          />
                        ) : (
                          <img
                            key={media.publicId || index}
                            src={media.url}
                            alt=""
                            className="h-36 w-36 rounded-lg object-cover"
                          />
                        )
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyFeedbackId === item._id}
                      onClick={() => handleModeration(item, "APPROVED")}
                      className="rounded-lg bg-[#14633c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {busyFeedbackId === item._id ? "Saving…" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={busyFeedbackId === item._id}
                      onClick={() => handleModeration(item, "REJECTED")}
                      className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
