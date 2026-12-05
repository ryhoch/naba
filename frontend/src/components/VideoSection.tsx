"use client";

import { useState, useEffect } from "react";

interface VideoConfig {
  id: string;
  type: string;
  title: string;
  url: string;
  sortOrder: number;
}

function getThumbnail(embedUrl: string): string {
  const match = embedUrl.match(/embed\/([^?/]+)/);
  if (match) return `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg`;
  return "";
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function VideoSection() {
  const [videos, setVideos] = useState<VideoConfig[]>([]);
  const [active, setActive] = useState<{ url: string; title: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/videos")
      .then((r) => r.json())
      .then((data: VideoConfig[]) => {
        setVideos(data);
        const featured = data.find((v) => v.type === "featured");
        if (featured) setActive({ url: featured.url, title: featured.title });
      })
      .finally(() => setLoading(false));
  }, []);

  const highlights = videos.filter((v) => v.type === "highlight");

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 espn-card overflow-hidden">
          <div className="bg-[#16191f] aspect-video animate-pulse" />
        </div>
        <div>
          <p className="espn-section-header mb-3">HIGHLIGHTS</p>
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-[#1e2230]/50">
              <div className="w-20 h-12 bg-[#1e2230] rounded animate-pulse flex-shrink-0" />
              <div className="flex-1 h-4 bg-[#1e2230] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 espn-card overflow-hidden">
        {active?.url ? (
          <>
            <iframe
              src={active.url}
              title={active.title}
              className="w-full aspect-video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <p className="font-heading font-bold text-white text-lg px-4 py-3">
              {active.title}
            </p>
          </>
        ) : (
          <div className="bg-[#16191f] aspect-video flex flex-col items-center justify-center">
            <PlayIcon className="w-16 h-16 text-[#7a8599]/30" />
            <span className="text-[#7a8599] text-sm mt-2">No featured video</span>
          </div>
        )}
      </div>

      <div>
        <p className="espn-section-header mb-3">HIGHLIGHTS</p>
        <div>
          {highlights.length === 0 ? (
            <p className="text-muted text-xs py-4">No highlights yet</p>
          ) : (
            highlights.map((v) => {
              const thumb = getThumbnail(v.url);
              return (
                <div
                  key={v.id}
                  onClick={() => setActive({ url: v.url, title: v.title })}
                  className="flex items-center gap-3 py-2.5 border-b border-[#1e2230]/50 cursor-pointer hover:bg-[#1c2029] px-2 rounded transition-colors"
                >
                  <div className="w-20 h-12 bg-[#0d0f14] rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                    {thumb ? (
                      <img src={thumb} alt={v.title} className="w-full h-full object-cover" />
                    ) : (
                      <PlayIcon className="w-6 h-6 text-[#7a8599]/30" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-body line-clamp-2">{v.title}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
