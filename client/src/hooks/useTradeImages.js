// A trade's photos, and the changes made to them when the trade is saved.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "../api/endpoints.js";
import { useProfile } from "../context/ProfileContext.jsx";

const NONE = [];

export function useTradeImages(tradeId) {
  const { profile } = useProfile();
  const queryClient = useQueryClient();
  const features = useQuery({ queryKey: ["features", profile?.id], queryFn: api.fetchFeatures, enabled: !!profile, staleTime: Infinity });
  const enabled = !!features.data?.photos;
  const images = useQuery({
    queryKey: ["images", profile?.id, tradeId],
    queryFn: () => api.fetchImages(tradeId),
    enabled: enabled && !!tradeId,
  });

  /** Removes and uploads photos. Returns the first error message, or null when everything worked. */
  const apply = async (id, { add, remove }) => {
    if (!add.length && !remove.length) return null;
    let problem = null;
    // One at a time: removals first so they free up room under the per-trade limit.
    for (const action of [...remove.map((imageId) => () => api.deleteImage(id, imageId)), ...add.map((file) => () => api.uploadImage(id, file))]) {
      try {
        await action();
      } catch (error) {
        problem ??= error.message;
      }
    }
    await queryClient.invalidateQueries({ queryKey: ["images", profile?.id, id] });
    return problem;
  };

  return { enabled, images: images.data ?? NONE, error: images.error, apply };
}
