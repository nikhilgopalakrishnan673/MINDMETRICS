// A trade's photos, and the changes made to them when the trade is saved.
import { useEffect, useState } from "react";
import * as api from "../api/endpoints.js";

const NO_IMAGES = [];

/** @param {string} [tradeId] leave out for a trade that isn't saved yet */
export function useTradeImages(tradeId) {
  const [result, setResult] = useState({ tradeId: null, images: NO_IMAGES, error: null });

  useEffect(() => {
    if (!tradeId) return;
    let stillOpen = true;

    api
      .fetchImages(tradeId)
      .then((images) => {
        if (stillOpen) setResult({ tradeId, images, error: null });
      })
      .catch((error) => {
        if (stillOpen) setResult({ tradeId, images: NO_IMAGES, error });
      });

    return () => {
      stillOpen = false;
    };
  }, [tradeId]);

  // Don't show another trade's photos while this one is loading.
  const isCurrentTrade = result.tradeId === tradeId;

  /**
   * Removes and uploads photos, one at a time.
   * Returns the first error message, or null when everything worked.
   */
  async function apply(id, { add, remove }) {
    let problem = null;

    // Removals go first, so they make room under the per-trade limit.
    for (const imageId of remove) {
      try {
        await api.deleteImage(id, imageId);
      } catch (error) {
        problem ??= error.message;
      }
    }
    for (const file of add) {
      try {
        await api.uploadImage(id, file);
      } catch (error) {
        problem ??= error.message;
      }
    }
    return problem;
  }

  return {
    images: isCurrentTrade ? result.images : NO_IMAGES,
    error: isCurrentTrade ? result.error : null,
    apply,
  };
}
