"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getEmbedCode } from "@/lib/api/videos";

interface EmbedDialogProps {
  videoId: string;
  open: boolean;
  onClose: () => void;
}

const EmbedDialog = ({ videoId, open, onClose }: EmbedDialogProps) => {
  const [code, setCode] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    getEmbedCode(videoId)
      .then((data) => setCode(data.iframe_html))
      .catch((err) => {
        console.error(err);
        setError(
          "Embedding is disabled for this video. " +
            "It must be public and not password-protected."
        );
      })
      .finally(() => setLoading(false));
  }, [open, videoId]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Embed code copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Embed this video</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="animate-pulse h-28 bg-gray-100 rounded" />
        ) : error ? (
          <p className="text-sm text-gray-600">{error}</p>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-2">
              Paste this HTML into any site (Notion, docs, blog…) to embed the
              video.
            </p>
            <textarea
              readOnly
              value={code}
              rows={4}
              className="w-full font-mono text-xs border rounded-lg p-3 bg-gray-50"
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="flex justify-end mt-3">
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2 rounded-lg bg-pink-400 text-white text-sm font-medium"
              >
                Copy embed code
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EmbedDialog;
