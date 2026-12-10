import { useEffect, useState } from "react";

const MAX_FILES = 10; // same limit as your Feedback model
const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 100;

const toMb = (bytes) => (bytes / 1024 / 1024).toFixed(1);

// Controlled uploader: "value" is an array of File objects, "onChange" gets the new array.
// Nothing is uploaded here. The form uploads when the user presses submit.
export default function MediaUploader({ value, onChange, error }) {
  const [previews, setPreviews] = useState([]);
  const [problems, setProblems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  // Make a preview URL for every file and clean them up afterwards
  useEffect(() => {
    const list = value.map((file) => ({ file, url: URL.createObjectURL(file) }));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviews(list);
    return () => list.forEach((item) => URL.revokeObjectURL(item.url));
  }, [value]);

  function addFiles(fileList) {
    const accepted = [];
    const messages = [];

    for (const file of fileList) {
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      const maxMb = isImage ? MAX_IMAGE_MB : MAX_VIDEO_MB;

      if (!isImage && !isVideo) messages.push(`${file.name}: only images and videos are allowed.`);
      else if (file.size > maxMb * 1024 * 1024) messages.push(`${file.name}: too large (max ${maxMb} MB).`);
      else accepted.push(file);
    }

    const room = MAX_FILES - value.length;
    if (accepted.length > room) messages.push(`You can add up to ${MAX_FILES} files in one post.`);

    setProblems(messages);
    onChange([...value, ...accepted.slice(0, room)]);
  }

  function removeFile(index) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
          isDragging ? "border-teal-600 bg-teal-50" : "border-slate-300 hover:border-teal-600"
        }`}
      >
        <span className="text-3xl">📸</span>
        <span className="font-medium text-slate-800">Add photos and videos</span>
        <span className="text-sm text-slate-500">Drag them here or tap to choose</span>
        <span className="text-xs text-slate-400">
          Up to {MAX_FILES} files. Photos {MAX_IMAGE_MB} MB, videos {MAX_VIDEO_MB} MB each.
        </span>
        <input
          type="file"
          multiple
          accept="image/*,video/*"
          className="sr-only"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
        />
      </label>

      {error && <p className="mt-2 text-sm text-red-600">{error.message}</p>}
      {problems.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          {problems.map((text) => <li key={text}>{text}</li>)}
        </ul>
      )}

      {previews.length > 0 && (
        <>
          <p className="mt-4 text-sm font-medium text-slate-800">
            {previews.length} of {MAX_FILES} selected
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {previews.map(({ file, url }, index) => (
              <li key={url} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="relative aspect-square bg-slate-100">
                  {file.type.startsWith("video/") ? (
                    <video src={`${url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  ) : (
                    <img src={url} alt={file.name} className="h-full w-full object-cover" />
                  )}
                  {file.type.startsWith("video/") && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">Video</span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={`Remove ${file.name}`}
                    className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-sm text-white hover:bg-red-600"
                  >
                    ✕
                  </button>
                </div>
                <div className="p-2">
                  <p className="truncate text-xs text-slate-700">{file.name}</p>
                  <p className="text-xs text-slate-400">{toMb(file.size)} MB</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
