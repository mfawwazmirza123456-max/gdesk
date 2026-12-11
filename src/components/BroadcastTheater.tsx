import {
  Bookmark,
  ExternalLink,
  Play,
  X,
  Clock,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NewsStory, StoryCluster } from '../types/news.ts';
import {
  formatRelativeTime,
  formatViews,
  isValidYouTubeId,
} from '../utils/format.ts';
import { StoryThumbnail } from './StoryThumbnail.tsx';

interface BroadcastTheaterProps {
  story: NewsStory;
  clusterStories: NewsStory[];
  cluster?: StoryCluster;
  isSaved: boolean;
  onToggleSave: (story: NewsStory) => void;
  onSelectStory: (story: NewsStory) => void;
  onSelectChannel: (channelId: string) => void;
}

export function BroadcastTheater({
  story,
  clusterStories,
  cluster,
  isSaved,
  onToggleSave,
  onSelectStory,
  onSelectChannel,
}: BroadcastTheaterProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [startSeconds, setStartSeconds] = useState(0);
  const [showFullNotes, setShowFullNotes] = useState(false);

  useEffect(() => {
    setStartSeconds(0);
    setShowFullNotes(false);
  }, [story.id]);

  const validVideoId = isValidYouTubeId(story.videoId);
  const embedSrc = validVideoId
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        story.videoId,
      )}?autoplay=1&rel=0&start=${startSeconds}`
    : '';

  const handlePlayChapter = (seconds: number) => {
    setStartSeconds(seconds);
    setIsPlaying(true);
  };

  return (
    <article className="flex flex-col">
      <div className="relative overflow-hidden border border-stone-200 bg-stone-950">
        {isPlaying && embedSrc ? (
          <div className="relative aspect-video w-full bg-black">
            <iframe
              key={`${story.videoId}-${startSeconds}`}
              src={embedSrc}
              title={story.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
            <button
              type="button"
              onClick={() => setIsPlaying(false)}
              aria-label="Close video player"
              className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded bg-stone-950/90 px-3 py-1.5 text-xs font-medium text-stone-100 ring-1 ring-white/20 transition-colors hover:bg-stone-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Close Player</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setStartSeconds(0);
              setIsPlaying(true);
            }}
            aria-label={`Play broadcast: ${story.title}`}
            className="group block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            <StoryThumbnail
              videoId={story.videoId}
              title={story.title}
              channelName={story.channelName}
              category={story.category}
              isBreaking={story.isBreaking}
              priority
            />
          </button>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
        {story.isBreaking && (
          <>
            <span className="font-semibold tracking-wide text-red-800 uppercase">
              Breaking
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <button
          type="button"
          onClick={() => onSelectChannel(story.channelId)}
          className="font-semibold text-stone-900 hover:underline cursor-pointer"
        >
          {story.channelName}
        </button>
        <span aria-hidden="true">·</span>
        <span>{story.category}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          {formatRelativeTime(story.publishedAt)}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{formatViews(story.views)}</span>
        {story.crucialReasons.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-stone-800 font-medium">
              {story.crucialReasons[0]}
            </span>
          </>
        )}
      </div>

      <h1 className="mt-3 font-serif text-2xl font-semibold leading-[1.18] tracking-tight text-stone-900 sm:text-3xl lg:text-[2.2rem]">
        {story.title}
      </h1>

      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-stone-700">
        {story.summary}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
        <button
          type="button"
          onClick={() => {
            setStartSeconds(0);
            setIsPlaying(true);
          }}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-red-800 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-red-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
        >
          <Play className="h-3.5 w-3.5" fill="currentColor" />
          <span>{isPlaying ? 'Playing Report' : 'Watch Broadcast'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(story)}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isSaved
              ? 'border-stone-900 bg-stone-900 text-stone-50'
              : 'border-stone-300 bg-transparent text-stone-800 hover:border-stone-500 hover:bg-stone-100'
          }`}
        >
          <Bookmark
            className="h-3.5 w-3.5"
            fill={isSaved ? 'currentColor' : 'none'}
          />
          <span>{isSaved ? 'Saved' : 'Save Story'}</span>
        </button>

        <a
          href={story.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 underline-offset-4 hover:text-stone-950 hover:underline whitespace-nowrap shrink-0"
        >
          <span>Open on YouTube</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        {story.description.length > story.summary.length + 20 && (
          <button
            type="button"
            onClick={() => setShowFullNotes((v) => !v)}
            className="ml-auto text-xs font-medium text-stone-600 hover:text-stone-900 underline-offset-4 hover:underline cursor-pointer"
          >
            {showFullNotes ? 'Hide Broadcast Notes' : 'Read Broadcast Notes'}
          </button>
        )}
      </div>

      {showFullNotes && (
        <div className="mt-4 border-t border-stone-200 pt-4 text-sm leading-relaxed text-stone-700 whitespace-pre-line max-w-2xl">
          {story.description}
        </div>
      )}

      {story.chapters.length > 0 && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-stone-700">
            <Clock className="h-3.5 w-3.5 text-stone-500" />
            <span>Broadcast Segments</span>
          </div>
          <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {story.chapters.map((ch) => (
              <button
                key={`${ch.seconds}-${ch.title}`}
                type="button"
                onClick={() => handlePlayChapter(ch.seconds)}
                className="flex items-baseline gap-2.5 py-1 text-left text-xs text-stone-700 hover:text-red-800 transition-colors cursor-pointer group"
              >
                <span className="font-mono tabular-nums font-medium text-stone-500 group-hover:text-red-800 shrink-0">
                  {ch.timeLabel}
                </span>
                <span className="truncate">{ch.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {cluster && clusterStories.length > 1 && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <p className="text-xs font-semibold text-stone-700">
            Additional coverage from {cluster.networkCount} networks
          </p>
          <div className="mt-2.5 divide-y divide-stone-200">
            {clusterStories
              .filter((item) => item.id !== story.id)
              .slice(0, 4)
              .map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    onSelectStory(alt);
                  }}
                  className="flex w-full items-baseline justify-between gap-4 py-2 text-left text-sm transition-colors hover:text-red-800 cursor-pointer group"
                >
                  <span className="min-w-0 truncate text-stone-800 group-hover:text-red-800">
                    <span className="font-semibold text-stone-900">
                      {alt.channelName}
                    </span>
                    <span className="mx-2 text-stone-400">·</span>
                    <span>{alt.title}</span>
                  </span>
                  <span className="font-mono tabular-nums text-xs text-stone-500 shrink-0">
                    {formatRelativeTime(alt.publishedAt)}
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}
    </article>
  );
}
