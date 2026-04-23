"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import {
  CommentApi,
  createComment,
  deleteComment,
  listComments,
} from "@/lib/api/comments";

interface CommentSectionProps {
  videoId: string;
  /** Called when a user clicks a timestamped comment; jumps the player. */
  onSeek?: (seconds: number) => void;
  /** Current playback position (approximate) so "attach timestamp" works. */
  currentSeconds?: number;
  /** When the video is locked behind a password, comments are unreachable. */
  locked?: boolean;
}

function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const CommentSection = ({
  videoId,
  onSeek,
  currentSeconds,
  locked,
}: CommentSectionProps) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [body, setBody] = useState("");
  const [attachTimestamp, setAttachTimestamp] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await listComments(videoId);
      setComments(data.comments);
    } catch (err) {
      console.error("Failed to load comments", err);
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    if (!locked) refresh();
  }, [refresh, locked]);

  if (locked) {
    return (
      <section className="comments-section">
        <h3 className="text-lg font-semibold mb-2">Comments</h3>
        <p className="text-gray-500 text-sm">
          Unlock this video with its password to view and post comments.
        </p>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || submitting) return;
    if (!user) {
      toast.error("Sign in to leave a comment");
      return;
    }
    setSubmitting(true);
    try {
      const ts =
        attachTimestamp && typeof currentSeconds === "number"
          ? Math.max(0, Math.floor(currentSeconds))
          : null;
      const created = await createComment(videoId, body.trim(), ts);
      setComments((prev) => [...prev, created]);
      setBody("");
      setAttachTimestamp(false);
      toast.success("Comment posted");
    } catch (err) {
      console.error(err);
      toast.error("Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;
    try {
      await deleteComment(videoId, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete comment");
    }
  };

  return (
    <section className="comments-section mt-8">
      <h3 className="text-lg font-semibold mb-4">
        Comments {comments.length > 0 && (
          <span className="text-gray-400 font-normal">({comments.length})</span>
        )}
      </h3>

      {user ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-6">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Add a comment..."
            rows={2}
            maxLength={2000}
            className="border rounded-lg p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={attachTimestamp}
                onChange={(e) => setAttachTimestamp(e.target.checked)}
                disabled={typeof currentSeconds !== "number"}
              />
              Attach current timestamp
              {attachTimestamp && typeof currentSeconds === "number" && (
                <span className="text-pink-400">
                  ({formatTimestamp(currentSeconds)})
                </span>
              )}
            </label>
            <button
              type="submit"
              disabled={submitting || !body.trim()}
              className="px-4 py-2 rounded-lg bg-pink-400 text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Posting..." : "Post"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-gray-500 mb-4">
          Sign in to join the conversation.
        </p>
      )}

      {loading ? (
        <div className="animate-pulse space-y-3">
          <div className="h-16 rounded bg-gray-100" />
          <div className="h-16 rounded bg-gray-100" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-gray-400">
          No comments yet — be the first to leave feedback.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {comments.map((c) => {
            const isMine = user && c.user?.id === user.id;
            return (
              <li key={c.id} className="flex gap-3 items-start">
                {c.user?.image ? (
                  <Image
                    src={c.user.image}
                    alt={c.user.name ?? "User"}
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gray-200" />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold">
                      {c.user?.name ?? "Someone"}
                    </span>
                    <span className="text-gray-400 text-xs">
                      {timeAgo(c.created_at)}
                    </span>
                    {typeof c.timestamp_seconds === "number" && (
                      <button
                        type="button"
                        onClick={() => onSeek?.(c.timestamp_seconds!)}
                        className="text-pink-400 text-xs font-mono hover:underline"
                        title="Jump to this moment"
                      >
                        @ {formatTimestamp(c.timestamp_seconds)}
                      </button>
                    )}
                  </div>
                  <p className="text-sm mt-1 whitespace-pre-wrap break-words">
                    {c.body}
                  </p>
                </div>
                {isMine && (
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-xs text-gray-400 hover:text-red-500"
                    aria-label="Delete comment"
                  >
                    Delete
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default CommentSection;
