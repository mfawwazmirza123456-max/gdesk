import { Play } from 'lucide-react';
import { useState } from 'react';
import type { NewsCategory } from '../types/news.ts';

interface StoryThumbnailProps {
  videoId: string;
  title: string;
  channelName: string;
  category: NewsCategory;
  isBreaking?: boolean;
  priority?: boolean;
}

export function StoryThumbnail({
  videoId,
  title,
  channelName,
  category,
  isBreaking = false,
  priority = false,
}: StoryThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  const safeSrc = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-stone-900">
      {!hasError ? (
        <img
          src={safeSrc}
          alt={title}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-stone-900 via-stone-800 to-stone-950 p-5 text-stone-100">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="font-medium tracking-wide">{channelName}</span>
            <span>{category}</span>
          </div>
          <p className="font-serif text-base font-medium leading-snug text-stone-100 line-clamp-3">
            {title}
          </p>
          <div className="text-xs text-stone-400">YouTube Broadcast Report</div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-90" />

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
        <span className="text-xs font-medium tracking-wide text-stone-100/95">
          {isBreaking ? 'Breaking Broadcast' : channelName}
        </span>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-950/85 text-stone-50 ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
          <Play className="h-4 w-4 translate-x-[1px]" fill="currentColor" />
        </span>
      </div>
    </div>
  );
}
