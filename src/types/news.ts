export type NewsCategory =
  | 'Geopolitics'
  | 'Markets & Economy'
  | 'Conflict & Security'
  | 'Climate & Science'
  | 'Technology'
  | 'General';

export type NetworkRegion = 'Global' | 'US' | 'UK' | 'Europe' | 'Asia';

export interface NewsChannel {
  id: string;
  name: string;
  handle: string;
  region: NetworkRegion;
  specialty: string;
  url: string;
}

export interface VideoChapter {
  timeLabel: string;
  seconds: number;
  title: string;
}

export interface NewsStory {
  id: string;
  videoId: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  channelId: string;
  channelName: string;
  channelRegion: NetworkRegion;
  publishedAt: string;
  updatedAt: string;
  description: string;
  summary: string;
  chapters: VideoChapter[];
  views: number;
  ratingCount: number;
  isShort: boolean;
  category: NewsCategory;
  isBreaking: boolean;
  crucialReasons: string[];
  crucialRankScore: number;
  clusterId?: string;
  relatedNetworkCount: number;
}

export interface StoryCluster {
  id: string;
  topicTitle: string;
  category: NewsCategory;
  networkCount: number;
  channelNames: string[];
  leadStoryId: string;
  storyIds: string[];
  latestPublishedAt: string;
  totalViews: number;
}

export interface ChannelStatus extends NewsChannel {
  storyCount: number;
  latestStoryAt: string | null;
  status: 'ok' | 'unavailable';
}

export interface NewsFeedResponse {
  fetchedAt: string;
  channels: ChannelStatus[];
  stories: NewsStory[];
  clusters: StoryCluster[];
  stats: {
    totalReports: number;
    activeNetworks: number;
    breakingCount: number;
    convergingTopics: number;
  };
}
