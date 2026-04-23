"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { verifyVideoPassword } from "@/lib/api/videos";
import { setVideoUnlockToken } from "@/lib/video-unlock";

interface PasswordGateProps {
  videoId: string;
  title: string;
  /** Called with the unlock token once the password is verified. */
  onUnlocked: () => void;
}

const PasswordGate = ({ videoId, title, onUnlocked }: PasswordGateProps) => {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || submitting) return;
    setSubmitting(true);
    try {
      const { unlock_token } = await verifyVideoPassword(videoId, password);
      setVideoUnlockToken(videoId, unlock_token);
      toast.success("Unlocked");
      onUnlocked();
    } catch (err) {
      console.error(err);
      toast.error("Incorrect password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-md mx-auto mt-16 p-8 rounded-2xl border bg-white shadow-sm">
      <h1 className="text-xl font-semibold mb-2">{title}</h1>
      <p className="text-sm text-gray-500 mb-6">
        This video is password-protected. Enter the password to watch.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoFocus
          className="border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
        />
        <button
          type="submit"
          disabled={submitting || !password}
          className="px-4 py-3 rounded-lg bg-pink-400 text-white font-medium disabled:opacity-50"
        >
          {submitting ? "Checking..." : "Unlock"}
        </button>
      </form>
    </section>
  );
};

export default PasswordGate;
