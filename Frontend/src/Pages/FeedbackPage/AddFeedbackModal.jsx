import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import MediaUploader from "./MediaUploader";
import { createNormalFeedback, createSpecialFeedback } from "./feedbackApi";

/* ============================================================
   SHARED: input style and the trip/event dropdown
   ============================================================ */
// Shared input style for both forms
const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

// Dropdown to pick the Trip or Event. Value looks like "Trip:<id>" or "Event:<id>".
function TargetSelect({ targets, register, error }) {
  const trips = targets.filter((t) => t.targetType === "Trip");
  const events = targets.filter((t) => t.targetType === "Event");
  const option = (t) => (
    <option key={t.targetId} value={`${t.targetType}:${t.targetId}`}>
      {t.name}
    </option>
  );

  return (
    <div>
      <label htmlFor="target" className="mb-1 block text-sm font-medium text-slate-800">
        Which trip or event?
      </label>
      <select id="target" className={inputClass} {...register("target", { required: "Please choose a trip or event" })}>
        <option value="">Select one</option>
        {trips.length > 0 && <optgroup label="Trips">{trips.map(option)}</optgroup>}
        {events.length > 0 && <optgroup label="Events">{events.map(option)}</optgroup>}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error.message}</p>}
    </div>
  );
}

/* ============================================================
   FORM 1: normal feedback (stars + text)
   ============================================================ */

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          className={`text-4xl leading-none transition ${n <= (hover || value) ? "text-amber-400" : "text-slate-300"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function NormalFeedbackForm({ targets, onDone }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { target: "", rating: 0, comment: "" } });

  async function onSubmit(values) {
    try {
      await createNormalFeedback(values);
      reset();
      onDone();
    } catch (err) {
      setError("root", { message: err.response?.data?.message || "Could not submit your review. Please try again." });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <TargetSelect targets={targets} register={register} error={errors.target} />

      <div>
        <p className="mb-1 text-sm font-medium text-slate-800">Your rating</p>
        <Controller
          name="rating"
          control={control}
          rules={{ validate: (v) => v > 0 || "Please choose a star rating" }}
          render={({ field }) => <StarInput value={field.value} onChange={field.onChange} />}
        />
        {errors.rating && <p className="mt-1 text-sm text-red-600">{errors.rating.message}</p>}
      </div>

      <div>
        <label htmlFor="comment" className="mb-1 block text-sm font-medium text-slate-800">
          Tell us about your trip
        </label>
        <textarea
          id="comment"
          rows={5}
          maxLength={2000}
          placeholder="What did you enjoy? What could be better?"
          className={inputClass}
          {...register("comment", {
            validate: (v) => v.trim().length >= 10 || "Please write at least 10 characters",
          })}
        />
        {errors.comment && <p className="mt-1 text-sm text-red-600">{errors.comment.message}</p>}
      </div>

      {errors.root && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors.root.message}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-full bg-teal-600 px-5 py-3 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {isSubmitting ? "Submitting..." : "Submit review"}
      </button>
    </form>
  );
}

/* ============================================================
   FORM 2: special feedback (title + images and videos)
   ============================================================ */

function SpecialFeedbackForm({ targets, onDone }) {
  const [progress, setProgress] = useState(0);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { target: "", title: "", files: [] } });

  async function onSubmit(values) {
    try {
      setProgress(0);
      await createSpecialFeedback(values, setProgress);
      reset();
      onDone();
    } catch (err) {
      setError("root", { message: err.response?.data?.message || "Upload failed. Please try again." });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <TargetSelect targets={targets} register={register} error={errors.target} />

      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-800">
          Title <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          id="title"
          maxLength={120}
          placeholder="Sunrise at the dunes"
          className={inputClass}
          {...register("title", { maxLength: { value: 120, message: "Title can be 120 characters at most" } })}
        />
        {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
      </div>

      <Controller
        name="files"
        control={control}
        rules={{ validate: (files) => files.length > 0 || "Add at least one photo or video" }}
        render={({ field }) => <MediaUploader value={field.value} onChange={field.onChange} error={errors.files} />}
      />

      {errors.root && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors.root.message}</p>}

      {isSubmitting && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-full bg-teal-600 px-5 py-3 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {isSubmitting ? `Uploading ${progress}%` : "Share photos and videos"}
      </button>
    </form>
  );
}

/* ============================================================
   MODAL: choose the kind of feedback, then show its form
   ============================================================ */

const TITLES = {
  choose: "Share your experience ",
  normal: "Rate your trip",
  special: "Share photos and videos",
};

// Step 1: choose the kind of feedback. Step 2: the matching form.
export default function AddFeedbackModal({ targets, onClose, onSuccess }) {
  const [step, setStep] = useState("choose");

  useEffect(() => {
    const handleKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const choice = "flex flex-col gap-1 rounded-2xl border border-slate-200 p-4 text-left hover:border-teal-600 hover:bg-teal-50";

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={TITLES[step]}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step !== "choose" && (
              <button type="button" onClick={() => setStep("choose")} aria-label="Back" className="rounded-full px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">
                ‹
              </button>
            )}
            <h2 className="text-lg font-semibold text-slate-900">{TITLES[step]}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full px-2 py-1 text-slate-500 hover:bg-slate-100">
            ✕
          </button>
        </div>

        {step === "choose" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" className={choice} onClick={() => setStep("normal")}>
              <span className="text-2xl">⭐</span>
              <span className="font-semibold text-slate-900">Rate and review</span>
              <span className="text-sm text-slate-500">Give stars and write a few lines. It shows up right away.</span>
            </button>
            <button type="button" className={choice} onClick={() => setStep("special")}>
              <span className="text-2xl">📸</span>
              <span className="font-semibold text-slate-900">Photos and videos</span>
              <span className="text-sm text-slate-500">Show your real moments. Admin approves it before it goes live.</span>
            </button>
          </div>
        )}

        {step === "normal" && <NormalFeedbackForm targets={targets} onDone={() => onSuccess("normal")} />}
        {step === "special" && <SpecialFeedbackForm targets={targets} onDone={() => onSuccess("special")} />}
      </div>
    </div>
  );
}
