import { ExternalLink } from 'lucide-react';
import type { ChannelStatus, NewsStory } from '../types/news.ts';
import { formatRelativeTime } from '../utils/format.ts';

interface NetworkDirectoryProps {
  channels: ChannelStatus[];
  stories: NewsStory[];
  selectedChannelId: string | null;
  onSelectChannel: (channelId: string | null) => void;
}

export function NetworkDirectory({
  channels,
  stories,
  selectedChannelId,
  onSelectChannel,
}: NetworkDirectoryProps) {
  return (
    <section
      id="networks-directory"
      aria-labelledby="networks-heading"
      className="border-t border-stone-200 pt-10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h2
            id="networks-heading"
            className="font-serif text-2xl font-semibold tracking-tight text-stone-900"
          >
            Monitored YouTube News Networks
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Select a channel to isolate its broadcast dispatches, or return to the combined crucial wire.
          </p>
        </div>

        {selectedChannelId && (
          <button
            type="button"
            onClick={() => onSelectChannel(null)}
            className="min-h-[40px] rounded-md border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Show All Networks
          </button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map((channel) => {
          const isSelected = selectedChannelId === channel.id;
          const latestStory = stories.find((s) => s.channelId === channel.id);

          return (
            <div
              key={channel.id}
              className={`flex flex-col justify-between border-b border-stone-200 py-4 transition-colors ${
                isSelected ? 'bg-[#F3EFE7] px-3 -mx-3 rounded' : ''
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectChannel(isSelected ? null : channel.id)
                    }
                    className="text-left font-serif text-base font-semibold text-stone-900 hover:text-red-800 cursor-pointer"
                  >
                    {channel.name}
                  </button>
                  <span className="font-mono tabular-nums text-xs text-stone-500 shrink-0">
                    {channel.status === 'ok'
                      ? `${channel.storyCount} reports`
                      : 'Feed offline'}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-2 text-xs text-stone-500">
                  <span>{channel.region}</span>
                  <span aria-hidden="true">·</span>
                  <span>{channel.specialty}</span>
                </div>

                {latestStory && (
                  <p className="mt-2 text-xs leading-relaxed text-stone-700 line-clamp-2">
                    Latest: {latestStory.title}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onSelectChannel(isSelected ? null : channel.id)
                  }
                  className={`font-medium cursor-pointer ${
                    isSelected
                      ? 'text-red-800 underline underline-offset-4'
                      : 'text-stone-800 hover:text-red-800 hover:underline underline-offset-4'
                  }`}
                >
                  {isSelected ? 'Filtering this network' : 'Filter reports'}
                </button>

                <div className="flex items-center gap-3 text-stone-500">
                  {channel.latestStoryAt && (
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(channel.latestStoryAt)}
                    </span>
                  )}
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${channel.name} on YouTube`}
                    className="inline-flex items-center gap-1 hover:text-stone-900"
                  >
                    <span>Channel</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
