import baseApi from "../../api/baseApi";

export async function getPendingFeedback() {
  const { data } = await baseApi.get("/feedback/admin", {
    params: { status: "PENDING", limit: 50 },
  });
  return data.data;
}

export async function moderateFeedback(id, status) {
  const { data } = await baseApi.patch(`/feedback/admin/${id}/status`, { status });
  return data.data;
}
