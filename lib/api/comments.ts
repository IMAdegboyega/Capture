import { apiFetch } from "./client";
import { getVideoUnlockToken } from "../video-unlock";

export interface CommentApiUser {
  id: string;
  name: string | null;
  image: string | null;
}

export interface CommentApi {
  id: string;
  body: string;
  timestamp_seconds: number | null;
  created_at: string;
  user: CommentApiUser | null;
}

export interface CommentListResponse {
  comments: CommentApi[];
  count: number;
}

/**
 * Attach the per-video unlock JWT (set after a viewer enters a video's
 * password) to any comment/transcript request that needs it.
 */
function unlockHeaders(videoId: string): Record<string, string> {
  const token = getVideoUnlockToken(videoId);
  return token ? { "X-Video-Unlock": token } : {};
}

export async function listComments(videoId: string): Promise<CommentListResponse> {
  return apiFetch<CommentListResponse>(`/api/videos/${videoId}/comments`, {
    headers: unlockHeaders(videoId),
  });
}

export async function createComment(
  videoId: string,
  body: string,
  timestampSeconds: number | null
): Promise<CommentApi> {
  return apiFetch<CommentApi>(`/api/videos/${videoId}/comments`, {
    method: "POST",
    headers: unlockHeaders(videoId),
    body: JSON.stringify({
      body,
      timestamp_seconds: timestampSeconds,
    }),
  });
}

export async function deleteComment(
  videoId: string,
  commentId: string
): Promise<void> {
  await apiFetch(`/api/videos/${videoId}/comments/${commentId}`, {
    method: "DELETE",
  });
}
