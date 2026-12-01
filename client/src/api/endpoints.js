// One function per server action. Each returns plain objects.
import { request } from "./client.js";

/** The signed-in account, or null. */
export async function fetchMe() {
  try {
    return (await request("/auth/me")).user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export const register = async (body) => (await request("/auth/register", { method: "POST", body })).user;
export const login = async (body) => (await request("/auth/login", { method: "POST", body })).user;
export const logout = () => request("/auth/logout", { method: "POST" });
export const updateProfile = async (body) => (await request("/profile", { method: "PATCH", body })).user;

const PAGE_SIZE = 200;
const tradePage = (page) => request(`/trades?limit=${PAGE_SIZE}&page=${page}`);

/** Every trade, oldest logged first. The statistics need the whole journal. */
export async function fetchAllTrades() {
  const first = await tradePage(1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => tradePage(i + 2)));
  // A trade added elsewhere while paging could appear twice, so key by id.
  const byId = new Map([first, ...rest].flatMap((p) => p.trades).map((t) => [t.id, t]));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export const createTrade = async (body) => (await request("/trades", { method: "POST", body })).trade;
export const updateTrade = async (id, body) => (await request(`/trades/${id}`, { method: "PATCH", body })).trade;
export const deleteTrade = (id) => request(`/trades/${id}`, { method: "DELETE" });

export const fetchOptions = async () => (await request("/options")).options;
export const createOption = async (body) => (await request("/options", { method: "POST", body })).option;
export const deleteOption = (id) => request(`/options/${id}`, { method: "DELETE" });

export const fetchFeatures = () => request("/features");
export const fetchImages = async (tradeId) => (await request(`/trades/${tradeId}/images`)).images;
export const uploadImage = (tradeId, file) => {
  const body = new FormData();
  body.append("image", file);
  return request(`/trades/${tradeId}/images`, { method: "POST", body });
};
export const deleteImage = (tradeId, imageId) => request(`/trades/${tradeId}/images/${imageId}`, { method: "DELETE" });

export const sendSupportMessage = (body) => request("/support", { method: "POST", body });
