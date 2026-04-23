"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import {
  incrementVideoViews,
  getVideoProcessingStatus,
} from "@/lib/api/videos";
import { initialVideoState } from "@/constants";
import toast from "react-hot-toast";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";

const VideoPlayer = ({
  videoId,
  className,
  seekTo,
  onTimeUpdate,
  onPlayerReady,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<any>(null);
  // Stable refs so event listeners never capture stale callbacks.
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const onPlayerReadyRef = useRef(onPlayerReady);
  useEffect(() => { onTimeUpdateRef.current = onTimeUpdate; }, [onTimeUpdate]);
  useEffect(() => { onPlayerReadyRef.current = onPlayerReady; }, [onPlayerReady]);

  const [sdkReady, setSdkReady] = useState(false);
  const [state, setState] = useState(initialVideoState);

  useEffect(() => {
    let cancelled = false;

    const checkProcessingStatus = async () => {
      try {
        const status = await getVideoProcessingStatus(videoId);
        if (cancelled) return status.is_processed;
        setState((prev) => ({
          ...prev,
          isProcessing: !status.is_processed,
        }));
        return status.is_processed;
      } catch {
        return false;
      }
    };

    checkProcessingStatus();

    const intervalId = setInterval(async () => {
      const isProcessed = await checkProcessingStatus();
      if (isProcessed) {
        clearInterval(intervalId);
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [videoId]);

  // Initialise the Cloudinary Player SDK once the script is loaded and
  // the video is not still processing (so the <video> element is mounted).
  useEffect(() => {
    if (!sdkReady || state.isProcessing || !videoRef.current) return;

    const cld = (window as any).cloudinary;
    if (!cld) return;

    const player = cld.videoPlayer(videoRef.current, {
      cloud_name: CLOUD_NAME,
      controls: true,
      fluid: true,
    });

    player.source(videoId);

    player.on("timeupdate", () => {
      onTimeUpdateRef.current?.(player.currentTime());
    });

    player.on("loadedmetadata", () => {
      setState((prev) => ({ ...prev, isLoaded: true }));
    });

    playerRef.current = player;
    onPlayerReadyRef.current?.(player);

    return () => {
      try {
        player.dispose();
      } catch {}
      playerRef.current = null;
    };
  // Re-init when the script loads, processing finishes, or the video changes.
  // Callback refs handle onTimeUpdate/onPlayerReady without causing re-init.
  }, [sdkReady, state.isProcessing, videoId]);

  // Allow callers to seek by updating the seekTo prop.
  useEffect(() => {
    if (playerRef.current && typeof seekTo === "number") {
      playerRef.current.currentTime(seekTo);
    }
  }, [seekTo]);

  useEffect(() => {
    if (state.isLoaded && !state.hasIncrementedView && !state.isProcessing) {
      const incrementView = async () => {
        try {
          await incrementVideoViews(videoId);
          setState((prev) => ({ ...prev, hasIncrementedView: true }));
        } catch (error) {
          console.error("Failed to increment view count:", error);
          toast.error("Failed to record view");
        }
      };

      incrementView();
    }
  }, [videoId, state.isLoaded, state.hasIncrementedView, state.isProcessing]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/cloudinary-video-player/dist/cld-video-player.min.css"
      />
      <Script
        src="https://unpkg.com/cloudinary-video-player/dist/cld-video-player.min.js"
        onLoad={() => setSdkReady(true)}
      />
      <div className={cn("video-player", className)}>
        {state.isProcessing ? (
          <div className="processing-state">
            <div className="processing-spinner" />
            <h3>Processing your video</h3>
            <p>This usually takes a few moments. The page will update automatically.</p>
            <div className="processing-bar">
              <div className="processing-bar-fill" />
            </div>
          </div>
        ) : (
          <video ref={videoRef} className="cld-video-player cld-fluid" />
        )}
      </div>
    </>
  );
};

export default VideoPlayer;
