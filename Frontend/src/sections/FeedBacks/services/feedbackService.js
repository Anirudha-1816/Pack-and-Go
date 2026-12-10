import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export async function getFeedbackTrips() {
  const { data } = await api.get("/feedback/landing");
  if (!Array.isArray(data?.data)) {
    throw new Error("Feedback response must contain a data array");
  }
  return data.data;
}