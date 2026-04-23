"use client";

import { useState, FormEvent, ChangeEvent, useEffect } from "react";
import {
  uploadVideo,
  uploadThumbnail,
  saveVideoDetails,
} from "@/lib/api/videos";
import { useRouter } from "next/navigation";
import { FileInput, FormField } from "@/components";
import { useFileInput } from "@/lib/hooks/useFileInput";
import { MAX_THUMBNAIL_SIZE, MAX_VIDEO_SIZE } from "@/constants";
import { buildAutoThumbnailUrl } from "@/lib/utils";
import { getBlob, deleteBlob } from "@/lib/blobStore";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

const UploadPage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [formData, setFormData] = useState<VideoFormValues>({
    title: "",
    description: "",
    tags: "",
    visibility: "public",
  });
  const video = useFileInput(MAX_VIDEO_SIZE);
  const thumbnail = useFileInput(MAX_THUMBNAIL_SIZE);

  useEffect(() => {
    if (video.duration !== null) {
      setVideoDuration(video.duration);
    }
  }, [video.duration]);

  useEffect(() => {
    let cancelled = false;

    const checkForRecordedVideo = async () => {
      const metaRaw = sessionStorage.getItem("recordedVideoMeta");
      if (!metaRaw) return;

      let meta: {
        name: string;
        type: string;
        size: number;
        duration: number;
      };
      try {
        meta = JSON.parse(metaRaw);
      } catch {
        sessionStorage.removeItem("recordedVideoMeta");
        return;
      }
      console.log("[UploadPage] Found recordedVideoMeta", meta);

      // Read the blob from IndexedDB without deleting it yet. Using a
      // non-destructive read means React Strict Mode's double-invocation
      // doesn't race: the first (cancelled) run leaves the blob intact so
      // the second run can still pick it up.
      let blob: Blob | null = null;
      try {
        blob = await getBlob("recordedVideo");
      } catch (err) {
        console.warn("[UploadPage] getBlob failed:", err);
      }

      if (cancelled) {
        console.log("[UploadPage] Effect cancelled after getBlob");
        return;
      }
      if (!blob) {
        console.warn(
          "[UploadPage] No blob in IndexedDB — clearing stale meta entry",
        );
        sessionStorage.removeItem("recordedVideoMeta");
        return;
      }

      const file = new File([blob], meta.name, {
        type: meta.type || blob.type,
        lastModified: Date.now(),
      });

      if (video.inputRef.current) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        video.inputRef.current.files = dataTransfer.files;

        video.handleFileChange({
          target: { files: dataTransfer.files },
        } as ChangeEvent<HTMLInputElement>);

        console.log(
          "[UploadPage] Recorded video attached to file input:",
          file.size,
          "bytes",
        );

        // Clean up only after the file is successfully handed to React state.
        // Doing this earlier (or unconditionally) means a Strict Mode second
        // run finds nothing and silently fails.
        if (meta.duration) setVideoDuration(meta.duration);
        try { await deleteBlob("recordedVideo"); } catch {}
        sessionStorage.removeItem("recordedVideoMeta");
      } else {
        console.warn(
          "[UploadPage] video.inputRef.current is null — leaving blob+meta for retry",
        );
      }
    };

    checkForRecordedVideo();

    return () => {
      cancelled = true;
    };
    // We intentionally run this only once on mount. `video` is a new object
    // each render, so including it caused an infinite loop of fetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!video.file) {
      const msg = "Please upload a video file.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!formData.title || !formData.description) {
      const msg = "Please fill in all required fields.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    const uploadToast = toast.loading("Uploading video...");

    try {
      // Upload video directly to Cloudinary (signed upload)
      const videoResult = await uploadVideo(video.file);
      const videoPublicId = videoResult.public_id;

      // If the user provided a thumbnail, upload it. Otherwise let Cloudinary
      // auto-generate one from a frame of the video.
      const thumbnailUrl = thumbnail.file
        ? (await uploadThumbnail(thumbnail.file)).secure_url
        : buildAutoThumbnailUrl(videoPublicId);

      // Save metadata to our backend
      await saveVideoDetails({
        videoId: videoPublicId,
        thumbnailUrl,
        ...formData,
        duration: videoResult.duration
          ? Math.round(videoResult.duration)
          : videoDuration,
      });

      toast.success("Video uploaded successfully!", { id: uploadToast });
      router.push(`/video/${videoPublicId}`);
    } catch (error) {
      console.error("Error submitting form:", error);
      const msg = "Upload failed. Please try again.";
      setError(msg);
      toast.error(msg, { id: uploadToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="wrapper-md upload-page">
      <h1>Upload a video</h1>
      {error && <div className="error-field">{error}</div>}
      <motion.form
        className="rounded-20 gap-6 w-full flex flex-col shadow-10 px-5 py-7.5"
        onSubmit={onSubmit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <FormField
          id="title"
          label="Title"
          value={formData.title}
          onChange={handleInputChange}
          placeholder="Enter a clear and concise video title"
        />

        <FormField
          id="description"
          label="Description"
          value={formData.description}
          onChange={handleInputChange}
          placeholder="Briefly describe what this video is about"
          as="textarea"
        />

        <FileInput
          id="video"
          label="Video"
          accept="video/*"
          file={video.file}
          previewUrl={video.previewUrl}
          inputRef={video.inputRef}
          onChange={video.handleFileChange}
          onReset={video.resetFile}
          type="video"
        />

        <FileInput
          id="thumbnail"
          label="Thumbnail"
          accept="image/*"
          file={thumbnail.file}
          previewUrl={thumbnail.previewUrl}
          inputRef={thumbnail.inputRef}
          onChange={thumbnail.handleFileChange}
          onReset={thumbnail.resetFile}
          type="image"
          optional
          helperText="Leave empty and we'll generate one from your video."
        />

        <FormField
          id="visibility"
          label="Visibility"
          value={formData.visibility}
          onChange={handleInputChange}
          as="select"
          options={[
            { value: "public", label: "Public" },
            { value: "private", label: "Private" },
          ]}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="submit-button transition-all duration-150 ease-out hover:scale-[1.02] active:scale-[0.97] disabled:hover:scale-100"
        >
          {isSubmitting ? "Uploading..." : "Upload Video"}
        </button>
      </motion.form>
    </main>
  );
};

export default UploadPage;
