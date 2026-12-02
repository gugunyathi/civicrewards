import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

const HERO_VIDEO_SRC = "/assets/aistudio/CivicRewardsFinal_720074ab.mp4";

export function HeroProcessVideoLoop() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const mq =
      typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (mq?.matches) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    video.muted = true;
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        setIsPlaying(false);
      });
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-[#DFD9CC] bg-[#0B0F17] shadow-[0_20px_44px_-22px_rgba(11,15,23,0.35)]"
      aria-label="CivicRewards How It Works Explainer Video"
    >
      <video
        ref={videoRef}
        src={HERO_VIDEO_SRC}
        autoPlay
        loop
        muted={isMuted}
        playsInline
        preload="auto"
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="block aspect-video w-full object-cover bg-[#0B0F17] cursor-pointer"
      />

      {/* Minimal Floating Audio & Playback Controls */}
      <div className="absolute right-2.5 bottom-2.5 sm:right-3 sm:bottom-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute video audio" : "Mute video audio"}
          className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-[#0B0F17]/70 px-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-[#0B0F17]/85 active:scale-95 cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="size-3.5 text-white/85" />
              <span>Sound</span>
            </>
          ) : (
            <>
              <Volume2 className="size-3.5 text-[#34D399]" />
              <span>On</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause video" : "Play video"}
          className="grid size-10 sm:size-9 place-items-center rounded-lg border border-white/20 bg-[#0B0F17]/70 text-white backdrop-blur-md transition hover:bg-[#0B0F17]/85 active:scale-95 cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="size-3.5" />
          ) : (
            <Play className="size-3.5 translate-x-px" />
          )}
        </button>
      </div>
    </div>
  );
}
