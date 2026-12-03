import axios from  'axios'
import { apiBaseUrl } from "../../config/apiBaseUrl";

export const tripsBaseUrlApi = axios.create({
  baseURL : `${apiBaseUrl}/trip`,
    withCredentials : true,
}) 
// Get all trips
export const getAllTrips = async () => {
  const { data } = await tripsBaseUrlApi.get("/manage");

  return Array.isArray(data)
    ? data
    : data.trips || data.data || [];
};

export const updateTripVisibility = async (tripId, isActive) => {
  const { data } = await tripsBaseUrlApi.patch(`/visibility/${tripId}`, {
    isActive,
  });

  return data;
};

// Delete a trip by ID
export const deleteTrip = async (tripId) => {

  const { data } = await tripsBaseUrlApi.delete(`/delete/${tripId}`);

  return Array.isArray(data)
    ? data
    : data.trips || data.data || [];
};




