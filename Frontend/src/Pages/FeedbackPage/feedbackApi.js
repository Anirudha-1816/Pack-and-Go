import axios from "axios";

// This is the ONLY file you need to adapt to your backend:
// change the axios setup (baseURL / auth) and, if your field names differ, normalize().
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// Backend feedback -> the shape the UI uses ("user" and "targetId" must be populated)
function normalize(item) {
  const target = item.targetId || {};
  return {
    id: item._id,
    feedbackType: item.feedbackType, // "NORMAL" | "SPECIAL"
    targetType: item.targetType, // "Trip" | "Event"
    targetId: target._id,
    targetName: target.name || target.title || target.destination || "Trip",
    targetImage: target.image || "",
    user: {
      name: item.user?.name || item.user?.fullName || "Traveler",
      image: item.user?.image || item.user?.profileImage || "",
    },
    rating: item.rating,
    comment: item.comment,
    title: item.title,
    media: [...(item.media || [])].sort((a, b) => a.order - b.order),
    isVerified: item.isVerified,
    createdAt: item.createdAt,
  };
}

// GET /feedback/page?feedbackType=&targetType=&targetId=&page=&limit=
// Only approved feedback is returned.
export async function getFeedback({ feedbackType, targetType, targetId, page }) {
  const { data } = await api.get("/feedback/page", {
    params: { feedbackType, targetType, targetId, page, limit: 12 },
  });
  return { items: data.data.map(normalize), totalPages: data.totalPages || 1 };
}

// GET /feedback/targets -> { data: [{ targetType: "Trip", targetId: "...", name: "..." }] }
export async function getTargets() {
  const { data } = await api.get("/feedback/targets");
  if (!Array.isArray(data?.data)) {
    throw new Error("Feedback targets response must contain a data array");
  }
  return data.data;
}

// POST /feedback/normal (JSON)
export function createNormalFeedback({ target, rating, comment }) {
  const [targetType, targetId] = target.split(":");
  return api.post("/feedback/normal", { targetType, targetId, rating, comment });
}

// POST /feedback/special (multipart: targetType, targetId, title, media[])
export function createSpecialFeedback({ target, title, files }, onProgress) {
  const [targetType, targetId] = target.split(":");
  const form = new FormData();
  form.append("targetType", targetType);
  form.append("targetId", targetId);
  if (title) form.append("title", title);
  files.forEach((file) => form.append("media", file));

  return api.post("/feedback/special", form, {
    onUploadProgress: (e) => e.total && onProgress(Math.round((e.loaded * 100) / e.total)),
  });
}
