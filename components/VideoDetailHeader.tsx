"use client";
import { daysAgo } from "@/lib/utils";
import {
  deleteVideo,
  setVideoPassword,
  updateVideoVisibility,
} from "@/lib/api/videos";
import Image from "next/image";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { visibilities } from "@/constants";
import DropdownList from "./DropdownList";
import ImageWithFallback from "./ImageWithFallback";
import EmbedDialog from "./EmbedDialog";
import toast from "react-hot-toast";

const VideoDetailHeader = ({
  title,
  createdAt,
  userImg,
  username,
  videoId,
  ownerId,
  visibility,
  thumbnailUrl,
  passwordProtected,
  embedEnabled = true,
}: VideoDetailHeaderProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [visibilityState, setVisibilityState] = useState<Visibility>(
    visibility as Visibility
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [isProtected, setIsProtected] = useState(!!passwordProtected);
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const isOwner = userId === ownerId;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteVideo(videoId);
      toast.success("Video deleted");
      router.push("/");
    } catch (error) {
      console.error("Error deleting video:", error);
      toast.error("Failed to delete video");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleVisibilityChange = async (option: string) => {
    if (option !== visibilityState) {
      setIsUpdating(true);
      try {
        await updateVideoVisibility(videoId, option as Visibility);
        setVisibilityState(option as Visibility);
        toast.success("Visibility updated");
      } catch (error) {
        console.error("Error updating visibility:", error);
        toast.error("Failed to update visibility");
      } finally {
        setIsUpdating(false);
      }
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/video/${videoId}`);
    setCopied(true);
    toast.success("Link copied!");
  };

  const handleSetPassword = async () => {
    // null/empty clears; otherwise set.
    if (isProtected) {
      if (!confirm("Remove the password on this video?")) return;
      try {
        await setVideoPassword(videoId, null);
        setIsProtected(false);
        toast.success("Password removed");
      } catch (err) {
        console.error(err);
        toast.error("Failed to remove password");
      }
      return;
    }
    const pw = prompt("Set a password for this video (leave empty to cancel):");
    if (!pw) return;
    try {
      await setVideoPassword(videoId, pw);
      setIsProtected(true);
      toast.success("Password set — viewers will need it to watch");
    } catch (err) {
      console.error(err);
      toast.error("Failed to set password");
    }
  };

  const TriggerVisibility = (
    <div className="visibility-trigger">
      <div>
        <Image
          src="/assets/icons/eye.svg"
          alt="Views"
          width={16}
          height={16}
          className="mt-0.5"
        />
        <p>{visibilityState}</p>
      </div>
      <Image
        src="/assets/icons/arrow-down.svg"
        alt="Arrow Down"
        width={16}
        height={16}
      />
    </div>
  );

  const canEmbed =
    embedEnabled && visibilityState === "public" && !isProtected;

  return (
    <header className="detail-header">
      <aside className="user-info">
        <h1>{title}</h1>
        <figure>
          <button onClick={() => router.push(`/profile/${ownerId}`)}>
            <ImageWithFallback
              src={userImg ?? ""}
              alt="Jason"
              width={24}
              height={24}
              className="rounded-full"
            />
            <h2>{username ?? "Guest"}</h2>
          </button>
          <figcaption>
            <span className="mt-1">・</span>
            <p>{daysAgo(createdAt)}</p>
          </figcaption>
        </figure>
      </aside>
      <aside className="cta">
        <button onClick={copyLink} title="Copy link">
          <Image
            src={
              copied ? "/assets/images/checked.png" : "/assets/icons/link.svg"
            }
            alt="Copy Link"
            width={24}
            height={24}
          />
        </button>
        {canEmbed && (
          <button
            type="button"
            onClick={() => setShowEmbed(true)}
            className="text-sm px-3 py-1.5 rounded-md border hover:bg-gray-50"
            title="Get embed code"
          >
            Embed
          </button>
        )}
        {isOwner && (
          <div className="user-btn">
            <button
              type="button"
              onClick={handleSetPassword}
              className="text-sm px-3 py-1.5 rounded-md border hover:bg-gray-50"
              title={isProtected ? "Remove password" : "Add password"}
            >
              {isProtected ? "🔒 Password on" : "Set password"}
            </button>
            <div className="bar" />
            <button
              className="delete-btn"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete video"}
            </button>
            <div className="bar" />
            {isUpdating ? (
              <div className="update-stats">
                <p>Updating...</p>
              </div>
            ) : (
              <DropdownList
                options={visibilities}
                selectedOption={visibilityState}
                onOptionSelect={handleVisibilityChange}
                triggerElement={TriggerVisibility}
              />
            )}
          </div>
        )}
      </aside>

      <EmbedDialog
        videoId={videoId}
        open={showEmbed}
        onClose={() => setShowEmbed(false)}
      />
    </header>
  );
};

export default VideoDetailHeader;
