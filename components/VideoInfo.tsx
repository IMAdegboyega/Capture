"use client";
import { cn, parseTranscript } from "@/lib/utils";
import { useState } from "react";
import EmptyState from "./EmptyState";
import { infos } from "@/constants";

/**
 * Convert an `HH:MM:SS` timestamp string (as produced by `parseTranscript`)
 * into a seconds offset, suitable for the Cloudinary player's `#t=` fragment.
 */
function timestampToSeconds(time: string): number {
  const parts = time.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  return parts[0] ?? 0;
}

const VideoInfo = ({
  transcript,
  createdAt,
  description,
  videoId,
  videoUrl,
  title,
  onSeek,
}: VideoInfoProps) => {
  const [info, setInfo] = useState("transcript");
  const parsedTranscript = parseTranscript(transcript || "");

  const renderTranscript = () => (
    <ul className="transcript">
      {parsedTranscript.length > 0 ? (
        parsedTranscript.map((item, index) => {
          const seconds = timestampToSeconds(item.time);
          return (
            <li key={index}>
              <button
                type="button"
                onClick={() => onSeek?.(seconds)}
                className="text-left w-full hover:bg-pink-50 dark:hover:bg-gray-800 rounded px-2 py-1 transition-colors"
                title={`Jump to ${item.time}`}
              >
                <h2 className="text-pink-400 font-semibold">[{item.time}]</h2>
                <p>{item.text}</p>
              </button>
            </li>
          );
        })
      ) : (
        <EmptyState
          icon="/assets/icons/copy.svg"
          title="No transcript available"
          description="This video doesn’t include any transcribed content!"
        />
      )}
    </ul>
  );

  const metaDatas = [
    {
      label: "Video title",
      value: `${title} - ${new Date(createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })}`,
    },
    {
      label: "Video description",
      value: description,
    },
    {
      label: "Video id",
      value: videoId,
    },
    {
      label: "Video url",
      value: videoUrl,
    },
  ];

  const renderMetadata = () => (
    <div className="metadata">
      {metaDatas.map(({ label, value }, index) => (
        <article key={index}>
          <h2>{label}</h2>
          <p
            className={cn({
              "text-pink-400 truncate": label === "Video url",
            })}
          >
            {value}
          </p>
        </article>
      ))}
    </div>
  );

  return (
    <section className="video-info">
      <nav>
        {infos.map((item) => (
          <button
            key={item}
            className={cn({
              "text-pink-400 border-b-2 border-pink-400": info === item,
            })}
            onClick={() => setInfo(item)}
          >
            {item}
          </button>
        ))}
      </nav>
      {info === "transcript" ? renderTranscript() : renderMetadata()}
    </section>
  );
};

export default VideoInfo;
