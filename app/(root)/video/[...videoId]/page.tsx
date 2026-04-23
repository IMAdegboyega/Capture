"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CommentSection,
  PasswordGate,
  VideoDetailHeader,
  VideoInfo,
  VideoPlayer,
} from "@/components";
import { getVideoById, getTranscript } from "@/lib/api/videos";

const VideoPage = () => {
  const params = useParams();
  const router = useRouter();
  const videoId = Array.isArray(params.videoId)
    ? params.videoId.join("/")
    : (params.videoId as string);

  const [videoData, setVideoData] = useState<{
    video: any;
    user: any;
    locked?: boolean;
  } | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const playerRef = useRef<any>(null);

  const loadVideo = useCallback(async () => {
    setIsLoading(true);
    try {
      const videoResult = await getVideoById(videoId);
      if (!videoResult.video) {
        router.push("/404");
        return;
      }
      setVideoData(videoResult);
      // Only fetch transcript if we actually have access.
      if (!videoResult.locked) {
        const t = await getTranscript(videoId);
        setTranscript(t);
      } else {
        setTranscript("");
      }
    } catch (error) {
      console.error("Failed to fetch video:", error);
      router.push("/404");
    } finally {
      setIsLoading(false);
    }
  }, [videoId, router]);

  useEffect(() => {
    loadVideo();
  }, [loadVideo]);

  if (isLoading || !videoData) {
    return (
      <main className="wrapper page">
        <div className="animate-pulse flex flex-col gap-2.5">
          <div className="h-8 w-2/3 rounded-lg bg-gray-200 dark:bg-gray-700" />
          <div className="h-4 w-48 rounded bg-gray-100 dark:bg-gray-600" />
        </div>
        <section className="video-details">
          <div className="content">
            <div className="animate-pulse aspect-video w-full rounded-2xl bg-gray-200 dark:bg-gray-700" />
          </div>
          <div className="animate-pulse flex flex-col gap-4 lg:max-w-[350px] xl:max-w-[410px] w-full">
            <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-5/6 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-4/6 rounded bg-gray-100 dark:bg-gray-600" />
          </div>
        </section>
      </main>
    );
  }

  const { video, user, locked } = videoData;

  if (locked) {
    return (
      <main className="wrapper page">
        <PasswordGate
          videoId={video.video_id}
          title={video.title}
          onUnlocked={loadVideo}
        />
      </main>
    );
  }

  return (
    <main className="wrapper page">
      <VideoDetailHeader
        title={video.title}
        createdAt={new Date(video.created_at)}
        userImg={user?.image}
        username={user?.name}
        videoId={video.video_id}
        ownerId={video.user_id}
        visibility={video.visibility}
        thumbnailUrl={video.thumbnail_url}
        passwordProtected={video.password_protected}
        embedEnabled={video.embed_enabled}
      />

      <section className="video-details">
        <div className="content">
          <VideoPlayer
            videoId={video.video_id}
            onTimeUpdate={setCurrentTime}
            onPlayerReady={(p) => { playerRef.current = p; }}
          />
        </div>

        <VideoInfo
          transcript={transcript}
          title={video.title}
          createdAt={new Date(video.created_at)}
          description={video.description}
          videoId={videoId}
          videoUrl={video.video_url}
          onSeek={(s) => playerRef.current?.currentTime(s)}
        />
      </section>

      <CommentSection
        videoId={video.video_id}
        onSeek={(s) => playerRef.current?.currentTime(s)}
        currentSeconds={currentTime}
        locked={locked}
      />
    </main>
  );
};

export default VideoPage;
