// One function for each thing the app asks the backend to do.
import { request } from "./client.js";

// ---- Account ----------------------------------------------------------------

/** The logged-in user, or null when nobody is logged in. */
export async function fetchMe() {
  try {
    const data = await request("/auth/me");
    return data.user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function register(details) {
  const data = await request("/auth/register", { method: "POST", body: details });
  return data.user;
}

export async function login(details) {
  const data = await request("/auth/login", { method: "POST", body: details });
  return data.user;
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export async function updateProfile(changes) {
  const data = await request("/profile", { method: "PATCH", body: changes });
  return data.user;
}

// ---- Trades -----------------------------------------------------------------

const PAGE_SIZE = 200; // the most the server sends at once

/** Every trade, oldest logged first. The statistics need the whole journal. */
export async function fetchAllTrades() {
  // A Map keyed by id: if a trade shows up on two pages, it is kept only once.
  const tradesById = new Map();
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const data = await request(`/trades?limit=${PAGE_SIZE}&page=${page}`);
    for (const trade of data.trades) {
      tradesById.set(trade.id, trade);
    }
    totalPages = data.totalPages;
    page += 1;
  }

  const trades = [...tradesById.values()];
  return trades.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createTrade(trade) {
  const data = await request("/trades", { method: "POST", body: trade });
  return data.trade;
}

export async function updateTrade(id, changes) {
  const data = await request(`/trades/${id}`, { method: "PATCH", body: changes });
  return data.trade;
}

export function deleteTrade(id) {
  return request(`/trades/${id}`, { method: "DELETE" });
}

// ---- The trader's own options ----------------------------------------------

export async function fetchOptions() {
  const data = await request("/options");
  return data.options;
}

export async function createOption(option) {
  const data = await request("/options", { method: "POST", body: option });
  return data.option;
}

export function deleteOption(id) {
  return request(`/options/${id}`, { method: "DELETE" });
}

// ---- Photos -----------------------------------------------------------------

export async function fetchImages(tradeId) {
  const data = await request(`/trades/${tradeId}/images`);
  return data.images;
}

export function uploadImage(tradeId, file) {
  const form = new FormData();
  form.append("image", file);
  return request(`/trades/${tradeId}/images`, { method: "POST", body: form });
}

export function deleteImage(tradeId, imageId) {
  return request(`/trades/${tradeId}/images/${imageId}`, { method: "DELETE" });
}

// ---- Support ----------------------------------------------------------------

export function sendSupportMessage(message) {
  return request("/support", { method: "POST", body: message });
}
