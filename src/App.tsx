import { Bookmark, ExternalLink, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BroadcastTheater } from './components/BroadcastTheater.tsx';
import { HeaderBar, type NavSection } from './components/HeaderBar.tsx';
import { NetworkDirectory } from './components/NetworkDirectory.tsx';
import { StoryThumbnail } from './components/StoryThumbnail.tsx';
import type {
  NewsCategory,
  NewsFeedResponse,
  NewsStory,
} from './types/news.ts';
import {
  formatEditionDate,
  formatRelativeTime,
  formatTimeStamp,
  formatViews,
} from './utils/format.ts';

type TopicFilter = 'All' | 'Breaking' | NewsCategory;
type SortMode = 'crucial' | 'recent' | 'views';

const SAVED_STORAGE_KEY = 'global_desk_saved_stories_v1';

const TOPIC_FILTERS: Array<{ id: TopicFilter; label: string }> = [
  { id: 'All', label: 'All Crucial' },
  { id: 'Breaking', label: 'Breaking' },
  { id: 'Geopolitics', label: 'Geopolitics' },
  { id: 'Markets & Economy', label: 'Markets & Economy' },
  { id: 'Conflict & Security', label: 'Conflict & Security' },
  { id: 'Climate & Science', label: 'Climate & Science' },
  { id: 'Technology', label: 'Technology' },
];

function loadSavedStories(): NewsStory[] {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [feed, setFeed] = useState<NewsFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('crucial');
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('crucial');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [savedStories, setSavedStories] = useState<NewsStory[]>(() =>
    loadSavedStories(),
  );

  const theaterRef = useRef<HTMLDivElement>(null);
  const networksRef = useRef<HTMLDivElement>(null);

  const fetchNews = useCallback(async (forceRefresh = false) => {
    try {
      setError(null);
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const res = await fetch(forceRefresh ? '/api/news?refresh=1' : '/api/news');
      if (!res.ok) {
        throw new Error(`Feed request failed (${res.status})`);
      }
      const data = (await res.json()) as NewsFeedResponse;
      setFeed(data);

      setActiveStoryId((prev) => {
        if (prev && data.stories.some((s) => s.id === prev)) {
          return prev;
        }
        return data.stories[0]?.id ?? null;
      });
    } catch {
      setError(
        'Could not load the latest YouTube news feeds. Check your connection and try refreshing.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNews(false);
  }, [fetchNews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_STORAGE_KEY,
        JSON.stringify(savedStories),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedStories]);

  const savedIdSet = useMemo(
    () => new Set(savedStories.map((s) => s.id)),
    [savedStories],
  );

  const handleToggleSave = useCallback((story: NewsStory) => {
    setSavedStories((prev) => {
      const exists = prev.some((item) => item.id === story.id);
      if (exists) {
        return prev.filter((item) => item.id !== story.id);
      }
      return [story, ...prev];
    });
  }, []);

  const handleSelectSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    if (section === 'crucial') {
      setTopicFilter('All');
      setSelectedChannelId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (section === 'markets') {
      setTopicFilter('Markets & Economy');
      setSelectedChannelId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (section === 'networks') {
      networksRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'saved') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectStory = useCallback((story: NewsStory) => {
    setActiveStoryId(story.id);
    theaterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectChannel = useCallback((channelId: string | null) => {
    setSelectedChannelId(channelId);
    setActiveSection('crucial');
  }, []);

  const storiesSource = useMemo(() => {
    if (activeSection === 'saved') {
      return savedStories;
    }
    return feed?.stories ?? [];
  }, [activeSection, feed?.stories, savedStories]);

  const filteredStories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = storiesSource.filter((story) => {
      if (selectedChannelId && story.channelId !== selectedChannelId) {
        return false;
      }
      if (topicFilter === 'Breaking' && !story.isBreaking) {
        return false;
      }
      if (
        topicFilter !== 'All' &&
        topicFilter !== 'Breaking' &&
        story.category !== topicFilter
      ) {
        return false;
      }
      if (query) {
        const haystack =
          `${story.title} ${story.channelName} ${story.category} ${story.summary}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'recent') {
      sorted.sort(
        (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
      );
    } else if (sortMode === 'views') {
      sorted.sort((a, b) => b.views - a.views);
    } else {
      sorted.sort(
        (a, b) =>
          b.crucialRankScore - a.crucialRankScore ||
          Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
      );
    }
    return sorted;
  }, [storiesSource, selectedChannelId, topicFilter, searchQuery, sortMode]);

  const activeStory = useMemo(() => {
    const allAvailable = [...(feed?.stories ?? []), ...savedStories];
    return (
      allAvailable.find((s) => s.id === activeStoryId) ||
      filteredStories[0] ||
      feed?.stories[0] ||
      null
    );
  }, [feed?.stories, savedStories, activeStoryId, filteredStories]);

  const activeCluster = useMemo(() => {
    if (!activeStory?.clusterId || !feed?.clusters) return undefined;
    return feed.clusters.find((c) => c.id === activeStory.clusterId);
  }, [activeStory, feed?.clusters]);

  const activeClusterStories = useMemo(() => {
    if (!activeCluster || !feed?.stories) return [];
    const idSet = new Set(activeCluster.storyIds);
    return feed.stories.filter((s) => idSet.has(s.id));
  }, [activeCluster, feed?.stories]);

  const selectedChannelName = useMemo(() => {
    if (!selectedChannelId || !feed?.channels) return null;
    return feed.channels.find((c) => c.id === selectedChannelId)?.name ?? null;
  }, [selectedChannelId, feed?.channels]);

  const topWireStories = useMemo(() => {
    if (!feed?.stories) return [];
    return feed.stories
      .filter((s) => s.id !== activeStory?.id)
      .slice(0, 6);
  }, [feed?.stories, activeStory?.id]);

  const gridStories = useMemo(() => {
    if (activeSection === 'saved') return filteredStories;
    const isUnfiltered =
      topicFilter === 'All' && !selectedChannelId && !searchQuery.trim();
    if (isUnfiltered && activeStory) {
      return filteredStories.filter((s) => s.id !== activeStory.id);
    }
    return filteredStories;
  }, [
    activeSection,
    filteredStories,
    topicFilter,
    selectedChannelId,
    searchQuery,
    activeStory,
  ]);

  const resetFilters = () => {
    setTopicFilter('All');
    setSelectedChannelId(null);
    setSearchQuery('');
    setActiveSection('crucial');
  };

  return (
    <div id="top" className="min-h-screen bg-[#FBF9F5] text-stone-900">
      <HeaderBar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onRefresh={() => fetchNews(true)}
        isRefreshing={refreshing}
        savedCount={savedStories.length}
      />

      <main className="mx-auto max-w-[1360px] px-4 pb-20 sm:px-6 lg:px-8">
        {/* Operational Dateline Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-stone-200 py-3 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-medium text-stone-900">
              {formatEditionDate(feed?.fetchedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {feed
                ? `${feed.stats.activeNetworks} of ${feed.channels.length} YouTube news networks live`
                : 'Connecting to YouTube news networks'}
            </span>
            {feed?.fetchedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Updated {formatTimeStamp(feed.fetchedAt)}
                </span>
              </>
            )}
          </div>

          {feed && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums text-stone-600">
              <span>{feed.stats.totalReports} reports</span>
              <span aria-hidden="true">·</span>
              <span className="text-red-800 font-medium">
                {feed.stats.breakingCount} breaking
              </span>
              <span aria-hidden="true">·</span>
              <span>{feed.stats.convergingTopics} multi-network stories</span>
            </div>
          )}
        </div>

        {/* Error State */}
        {error && !loading && (
          <div className="mt-8 border border-stone-300 bg-[#F3EFE7] p-6">
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Feed temporarily unavailable
            </h2>
            <p className="mt-2 max-w-xl text-sm text-stone-700">{error}</p>
            <button
              type="button"
              onClick={() => fetchNews(true)}
              className="mt-4 min-h-[40px] rounded-md bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800 cursor-pointer"
            >
              Retry Feed
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="aspect-video w-full animate-pulse bg-stone-200" />
              <div className="h-4 w-56 animate-pulse bg-stone-200" />
              <div className="h-9 w-4/5 animate-pulse bg-stone-200" />
              <div className="h-4 w-full animate-pulse bg-stone-200" />
            </div>
            <div className="lg:col-span-5 space-y-5">
              <div className="h-6 w-48 animate-pulse bg-stone-200" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="border-b border-stone-200 pb-4 space-y-2"
                >
                  <div className="h-3 w-36 animate-pulse bg-stone-200" />
                  <div className="h-5 w-full animate-pulse bg-stone-200" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Populated Frontpage */}
        {!loading && feed && (
          <>
            {/* Saved View Header Banner when in Saved Tab */}
            {activeSection === 'saved' ? (
              <section className="pt-8 pb-6 border-b border-stone-200">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-3xl font-semibold text-stone-900">
                      Saved Broadcasts
                    </h1>
                    <p className="mt-1 text-sm text-stone-600">
                      Reports you bookmarked for follow-up viewing. Stored locally in this browser.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('crucial')}
                    className="min-h-[40px] rounded-md border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 cursor-pointer"
                  >
                    Back to Crucial Wire
                  </button>
                </div>
              </section>
            ) : (
              /* Lead Split: Broadcast Theater (7 cols) + Converging Wire (5 cols) */
              activeStory && (
                <section
                  ref={theaterRef}
                  aria-label="Lead Broadcast and Developing Wire"
                  className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <BroadcastTheater
                      story={activeStory}
                      cluster={activeCluster}
                      clusterStories={activeClusterStories}
                      isSaved={savedIdSet.has(activeStory.id)}
                      onToggleSave={handleToggleSave}
                      onSelectStory={handleSelectStory}
                      onSelectChannel={handleSelectChannel}
                    />
                  </div>

                  <aside className="lg:col-span-5 lg:border-l lg:border-stone-200 lg:pl-8">
                    {feed.clusters.length > 0 && (
                      <div className="pb-8">
                        <div className="flex items-baseline justify-between border-b border-stone-900 pb-2.5">
                          <h2 className="font-serif text-lg font-semibold text-stone-900">
                            Developing Across Networks
                          </h2>
                          <span className="text-xs text-stone-500">
                            Multi-source convergence
                          </span>
                        </div>

                        <div className="divide-y divide-stone-200">
                          {feed.clusters.slice(0, 4).map((cluster) => {
                            const clusterLead = feed.stories.find(
                              (s) => s.id === cluster.leadStoryId,
                            );
                            const clusterItems = feed.stories.filter((s) =>
                              cluster.storyIds.includes(s.id),
                            );
                            if (!clusterLead) return null;

                            return (
                              <div key={cluster.id} className="py-4">
                                <div className="flex items-center gap-2 text-xs text-stone-500">
                                  <span className="font-semibold text-red-800">
                                    {cluster.networkCount} Networks
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{cluster.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {formatRelativeTime(
                                      cluster.latestPublishedAt,
                                    )}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleSelectStory(clusterLead)}
                                  className={`mt-1.5 block text-left font-serif text-base font-semibold leading-snug transition-colors hover:text-red-800 cursor-pointer ${
                                    activeStory.id === clusterLead.id
                                      ? 'text-red-800'
                                      : 'text-stone-900'
                                  }`}
                                >
                                  {cluster.topicTitle}
                                </button>

                                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
                                  {clusterItems.slice(0, 4).map((item, idx) => (
                                    <span
                                      key={item.id}
                                      className="inline-flex items-center gap-2"
                                    >
                                      {idx > 0 && (
                                        <span
                                          aria-hidden="true"
                                          className="text-stone-300"
                                        >
                                          /
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleSelectStory(item)}
                                        className={`hover:text-stone-950 hover:underline underline-offset-2 cursor-pointer ${
                                          activeStory.id === item.id
                                            ? 'font-semibold text-stone-950 underline'
                                            : ''
                                        }`}
                                      >
                                        {item.channelName}
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-baseline justify-between border-b border-stone-900 pb-2.5">
                        <h2 className="font-serif text-lg font-semibold text-stone-900">
                          Top Wire Dispatches
                        </h2>
                        <span className="text-xs text-stone-500">
                          Ranked by urgency & reach
                        </span>
                      </div>

                      <div className="divide-y divide-stone-200">
                        {topWireStories.map((story, idx) => (
                          <button
                            key={story.id}
                            type="button"
                            onClick={() => handleSelectStory(story)}
                            className="group flex w-full items-start gap-3.5 py-3.5 text-left transition-colors hover:bg-[#F3EFE7]/70 cursor-pointer"
                          >
                            <span className="font-mono tabular-nums text-xs font-medium text-stone-400 pt-0.5 shrink-0">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 text-xs text-stone-500">
                                {story.isBreaking && (
                                  <>
                                    <span className="font-semibold text-red-800">
                                      Breaking
                                    </span>
                                    <span aria-hidden="true">·</span>
                                  </>
                                )}
                                <span className="font-medium text-stone-800">
                                  {story.channelName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatRelativeTime(story.publishedAt)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatViews(story.views)}
                                </span>
                              </div>
                              <p className="mt-1 font-serif text-[15px] font-medium leading-snug text-stone-900 group-hover:text-red-800">
                                {story.title}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </aside>
                </section>
              )
            )}

            {/* Workspace Toolbar: Topic Filters, Search & Sort */}
            <section
              aria-label="Filter crucial news"
              className="mt-12 border-y border-stone-200 py-4"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div
                  role="tablist"
                  aria-label="News topics"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {TOPIC_FILTERS.map((item) => {
                    const active = topicFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTopicFilter(item.id)}
                        className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-stone-900 text-stone-50'
                            : 'bg-[#F3EFE7] text-stone-700 hover:bg-stone-200 hover:text-stone-950'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 sm:w-64 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search headlines or networks..."
                      aria-label="Search headlines or networks"
                      className="min-h-[40px] w-full rounded-md border border-stone-300 bg-white pl-8 pr-8 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-stone-600">
                    <span className="whitespace-nowrap">Sort by</span>
                    <select
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className="min-h-[40px] rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-900 focus:border-stone-900 focus:outline-none cursor-pointer"
                    >
                      <option value="crucial">Crucial Priority</option>
                      <option value="recent">Most Recent</option>
                      <option value="views">Most Viewed</option>
                    </select>
                  </label>
                </div>
              </div>

              {(selectedChannelName ||
                topicFilter !== 'All' ||
                searchQuery.trim()) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-3 text-xs text-stone-600">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      Showing{' '}
                      <strong className="font-mono tabular-nums text-stone-900">
                        {gridStories.length}
                      </strong>{' '}
                      reports
                    </span>
                    {selectedChannelName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Network:{' '}
                          <strong className="text-stone-900">
                            {selectedChannelName}
                          </strong>
                        </span>
                      </>
                    )}
                    {topicFilter !== 'All' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Topic:{' '}
                          <strong className="text-stone-900">
                            {topicFilter}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-medium text-red-800 hover:underline underline-offset-4 cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </section>

            {/* Tier 2: Crucial Broadcasts 3-Column Editorial Grid */}
            <section
              aria-label="Crucial broadcast reports"
              className="mt-8 pb-14"
            >
              {gridStories.length === 0 ? (
                <div className="border border-stone-200 bg-[#F3EFE7]/60 px-6 py-12 text-center">
                  <h3 className="font-serif text-xl font-semibold text-stone-900">
                    {activeSection === 'saved'
                      ? 'No saved broadcasts yet'
                      : 'No matching broadcasts found'}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
                    {activeSection === 'saved'
                      ? 'Save any report from the Crucial Wire to keep it ready for viewing here.'
                      : 'Try clearing your search query or switching back to all monitored networks.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 min-h-[40px] rounded-md bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800 cursor-pointer"
                  >
                    {activeSection === 'saved'
                      ? 'Browse Crucial Wire'
                      : 'Show All Reports'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                  {gridStories.map((story) => {
                    const isSaved = savedIdSet.has(story.id);
                    const isSelected = activeStory?.id === story.id;

                    return (
                      <article
                        key={story.id}
                        className="flex flex-col justify-between border-b border-stone-200 pb-6"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => handleSelectStory(story)}
                            className="group block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
                          >
                            <StoryThumbnail
                              videoId={story.videoId}
                              title={story.title}
                              channelName={story.channelName}
                              category={story.category}
                              isBreaking={story.isBreaking}
                            />
                          </button>

                          <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
                            {story.isBreaking && (
                              <>
                                <span className="font-semibold text-red-800">
                                  Breaking
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectChannel(story.channelId)
                              }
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
                            <span className="font-mono tabular-nums">
                              {formatViews(story.views)}
                            </span>
                          </div>

                          <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-stone-900">
                            <button
                              type="button"
                              onClick={() => handleSelectStory(story)}
                              className={`text-left transition-colors hover:text-red-800 cursor-pointer ${
                                isSelected ? 'text-red-800' : ''
                              }`}
                            >
                              {story.title}
                            </button>
                          </h3>

                          <p className="mt-2 text-sm leading-relaxed text-stone-600 line-clamp-2">
                            {story.summary}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 pt-2 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleSelectStory(story)}
                              className="font-semibold text-stone-900 hover:text-red-800 underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isSelected ? 'In Theater' : 'Watch Report'}
                            </button>

                            {story.crucialReasons[0] && (
                              <span className="truncate text-stone-500">
                                {story.crucialReasons[0]}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleSave(story)}
                              aria-label={
                                isSaved
                                  ? `Remove ${story.title} from saved`
                                  : `Save ${story.title}`
                              }
                              className={`inline-flex items-center gap-1 py-1 cursor-pointer transition-colors ${
                                isSaved
                                  ? 'font-semibold text-red-800'
                                  : 'text-stone-500 hover:text-stone-900'
                              }`}
                            >
                              <Bookmark
                                className="h-3.5 w-3.5"
                                fill={isSaved ? 'currentColor' : 'none'}
                              />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            <a
                              href={story.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${story.title} on YouTube`}
                              className="inline-flex items-center text-stone-500 hover:text-stone-900"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Tier 3: Network Directory */}
            <div ref={networksRef}>
              <NetworkDirectory
                channels={feed.channels}
                stories={feed.stories}
                selectedChannelId={selectedChannelId}
                onSelectChannel={(id) => {
                  handleSelectChannel(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 bg-[#F3EFE7]/50 py-8 text-xs text-stone-600">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-serif text-sm font-medium text-stone-800">
            The Global Desk — Live Broadcast Index from Top YouTube News Channels
          </p>
          <p className="text-stone-500">
            All video feeds and broadcasts belong to their respective news organizations on YouTube.
          </p>
        </div>
      </footer>
    </div>
  );
}
