import type {
  ChannelStatus,
  NewsCategory,
  NewsChannel,
  NewsFeedResponse,
  NewsStory,
  StoryCluster,
  VideoChapter,
} from '../src/types/news.ts';

export const TOP_YOUTUBE_NEWS_CHANNELS: NewsChannel[] = [
  {
    id: 'UC16niRr50-MSBwiO3YDb3RA',
    name: 'BBC News',
    handle: '@BBCNews',
    region: 'UK',
    specialty: 'Global & UK Affairs',
    url: 'https://www.youtube.com/@BBCNews',
  },
  {
    id: 'UCNye-wNBqNL5ZzHSJj3l8Bg',
    name: 'Al Jazeera English',
    handle: '@aljazeeraenglish',
    region: 'Global',
    specialty: 'Global South & Diplomacy',
    url: 'https://www.youtube.com/@aljazeeraenglish',
  },
  {
    id: 'UCupvZG-5ko_eiXAupbDfxWw',
    name: 'CNN',
    handle: '@CNN',
    region: 'US',
    specialty: 'US Politics & Breaking News',
    url: 'https://www.youtube.com/@CNN',
  },
  {
    id: 'UChqUTb7kYRX8-EiaN3XFrSQ',
    name: 'Reuters',
    handle: '@Reuters',
    region: 'Global',
    specialty: 'Global Wire & Markets',
    url: 'https://www.youtube.com/@Reuters',
  },
  {
    id: 'UCoMdktPbSTixAyNGwb-UYkQ',
    name: 'Sky News',
    handle: '@SkyNews',
    region: 'UK',
    specialty: 'Live Breaking & UK',
    url: 'https://www.youtube.com/@SkyNews',
  },
  {
    id: 'UCknLrEdhRCp1aegoMqRaCZg',
    name: 'DW News',
    handle: '@dwnews',
    region: 'Europe',
    specialty: 'European & Global Analysis',
    url: 'https://www.youtube.com/@dwnews',
  },
  {
    id: 'UCIALMKvObZNtJ6AmdCLP7Lg',
    name: 'Bloomberg Television',
    handle: '@markets',
    region: 'Global',
    specialty: 'Global Finance & Macro',
    url: 'https://www.youtube.com/@markets',
  },
  {
    id: 'UCrp_UI8XtuYfpiqluWLD7Lw',
    name: 'CNBC Television',
    handle: '@CNBCtelevision',
    region: 'US',
    specialty: 'Wall Street & Tech Business',
    url: 'https://www.youtube.com/@CNBCtelevision',
  },
  {
    id: 'UCeY0bbntWzzVIaj2z3QigXg',
    name: 'NBC News',
    handle: '@NBCNews',
    region: 'US',
    specialty: 'US National & Investigations',
    url: 'https://www.youtube.com/@NBCNews',
  },
  {
    id: 'UCBi2mrWuNuyYy4gbM6fU18Q',
    name: 'ABC News',
    handle: '@ABCNews',
    region: 'US',
    specialty: 'US Primetime & Breaking',
    url: 'https://www.youtube.com/@ABCNews',
  },
  {
    id: 'UC8p1vwvWtl6T73JiExfWs1g',
    name: 'CBS News',
    handle: '@CBSNews',
    region: 'US',
    specialty: 'US Reports & Policy',
    url: 'https://www.youtube.com/@CBSNews',
  },
  {
    id: 'UC6ZFN9Tx6xh-skXCuRHCDpQ',
    name: 'PBS NewsHour',
    handle: '@PBSNewsHour',
    region: 'US',
    specialty: 'In-Depth Public Affairs',
    url: 'https://www.youtube.com/@PBSNewsHour',
  },
  {
    id: 'UCQfwfsi5VrQ8yKZ-UWmAEFg',
    name: 'FRANCE 24 English',
    handle: '@FRANCE24English',
    region: 'Europe',
    specialty: 'International & Francophone',
    url: 'https://www.youtube.com/@FRANCE24English',
  },
  {
    id: 'UCSrZ3UV4jOidv8ppoVuvW9Q',
    name: 'Euronews',
    handle: '@euronews',
    region: 'Europe',
    specialty: 'EU Policy & Continent',
    url: 'https://www.youtube.com/@euronews',
  },
  {
    id: 'UC_gUM8rL-Lrg6O3adPW9K1g',
    name: 'WION',
    handle: '@WION',
    region: 'Asia',
    specialty: 'Indo-Pacific & Geopolitics',
    url: 'https://www.youtube.com/@WION',
  },
];

const CACHE_TTL_MS = 3 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 15 * 1000;

let cachedFeed: NewsFeedResponse | null = null;
let cacheTimestamp = 0;
let inFlightFetch: Promise<NewsFeedResponse> | null = null;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function stripTags(input: string): string {
  return input.replace(/<[^>]+>/g, '').trim();
}

function extractTagValue(xml: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`, 'i');
  const match = regex.exec(xml);
  return match ? decodeXmlEntities(stripTags(match[1])) : '';
}

function extractAttributeValue(
  xml: string,
  tagName: string,
  attrName: string,
): string {
  const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedAttr = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(
    `<${escapedTag}[^>]*\\s${escapedAttr}=["']([^"']+)["'][^>]*>`,
    'i',
  );
  const match = regex.exec(xml);
  return match ? decodeXmlEntities(match[1]) : '';
}

function parseChapters(description: string): VideoChapter[] {
  const chapters: VideoChapter[] = [];
  const lines = description.split(/\r?\n/);
  for (const line of lines) {
    const match = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–—|:]?\s*(.+)$/.exec(
      line,
    );
    if (!match) continue;
    const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
    const mins = Number.parseInt(match[2], 10);
    const secs = Number.parseInt(match[3], 10);
    const title = match[4].trim();
    if (!title || title.length < 3 || title.length > 140) continue;
    const totalSeconds = hours * 3600 + mins * 60 + secs;
    const timeLabel = match[1]
      ? `${match[1]}:${match[2].padStart(2, '0')}:${match[3]}`
      : `${match[2]}:${match[3]}`;
    chapters.push({ timeLabel, seconds: totalSeconds, title });
    if (chapters.length >= 10) break;
  }
  return chapters;
}

function cleanDescriptionAndSummary(rawDescription: string): {
  description: string;
  summary: string;
} {
  const normalized = rawDescription
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();

  const lines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => {
      const lower = line.toLowerCase();
      if (lower.startsWith('subscribe to ')) return false;
      if (lower.startsWith('follow us on ')) return false;
      if (lower.startsWith('for more news')) return false;
      if (lower.startsWith('watch more ')) return false;
      if (lower.startsWith('read more:')) return false;
      if (lower.startsWith('download the ')) return false;
      if (lower.startsWith('#') && line.split(/\s+/).length <= 8) return false;
      if (/^https?:\/\/\S+$/.test(line)) return false;
      return true;
    });

  const cleanText = lines.join('\n').trim();
  const proseLines = lines.filter(
    (line) => !/^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\b/.test(line),
  );
  const candidate = proseLines.slice(0, 3).join(' ').replace(/\s+/g, ' ').trim();
  const summary =
    candidate.length > 240
      ? `${candidate.slice(0, 237).replace(/\s+\S*$/, '')}...`
      : candidate || 'Full broadcast report from the network desk.';

  return {
    description: cleanText || normalized,
    summary,
  };
}

const CATEGORY_PATTERNS: Array<{ category: NewsCategory; terms: RegExp }> = [
  {
    category: 'Conflict & Security',
    terms:
      /\b(war|ceasefire|airstrike|missile|drone|troops|military|nato|pentagon|defense|defence|strike|hostage|combat|frontline|invasion|artillery|bombing|nuclear|security council|insurgent|gaza|ukraine|sudan|syria|border clash)\b/i,
  },
  {
    category: 'Markets & Economy',
    terms:
      /\b(inflation|federal reserve|central bank|interest rate|rate cut|rate hike|tariff|tariffs|gdp|stock|stocks|wall street|nasdaq|s&p|dow|bond|treasury|recession|economy|economic|earnings|oil price|opec|currency|imf|world bank|jobs report|unemployment|trade war|billion|trillion)\b/i,
  },
  {
    category: 'Climate & Science',
    terms:
      /\b(climate|hurricane|typhoon|cyclone|earthquake|wildfire|flood|flooding|storm|volcano|nasa|space|orbit|asteroid|emissions|carbon|heatwave|glacier|drought|warming|renewable|fusion|species)\b/i,
  },
  {
    category: 'Technology',
    terms:
      /\b(artificial intelligence|\bai\b|openai|anthropic|google|nvidia|semiconductor|microchip|cyberattack|ransomware|hack|data breach|antitrust|social media|algorithm|quantum|robotics|autonomous|satellite|tech giant)\b/i,
  },
  {
    category: 'Geopolitics',
    terms:
      /\b(summit|election|vote|parliament|congress|senate|prime minister|president|chancellor|treaty|sanctions|diplomacy|diplomatic|ambassador|united nations|\bun\b|european union|\beu\b|foreign minister|coalition|protest|coup|verdict|supreme court|indictment|regime|government)\b/i,
  },
];

function classifyCategory(title: string, description: string): NewsCategory {
  const combined = `${title}\n${description.slice(0, 600)}`;
  let bestCategory: NewsCategory = 'General';
  let bestMatches = 0;

  for (const rule of CATEGORY_PATTERNS) {
    const titleMatches = (title.match(new RegExp(rule.terms.source, 'gi')) || [])
      .length;
    const descMatches = (
      combined.match(new RegExp(rule.terms.source, 'gi')) || []
    ).length;
    const weighted = titleMatches * 2 + descMatches;
    if (weighted > bestMatches) {
      bestMatches = weighted;
      bestCategory = rule.category;
    }
  }
  return bestCategory;
}

const BREAKING_REGEX =
  /\b(breaking|urgent|just in|developing|watch live|live updates|special report|emergency|alert|exclusive)\b/i;

const CRUCIAL_BOOST_REGEX =
  /\b(summit|ceasefire|rate decision|verdict|emergency|strike|sanctions|crisis|shutdown|collapse|treaty|indicted|impeach|evacuation|resigns|resignation|warns|deadline|escalation|breakthrough)\b/i;

const STOPWORDS = new Set([
  'about', 'after', 'against', 'amid', 'among', 'analysis', 'another', 'around',
  'because', 'before', 'behind', 'being', 'between', 'breaking', 'briefing',
  'broadcast', 'channel', 'could', 'daily', 'debate', 'developing', 'during',
  'edition', 'english', 'evening', 'exclusive', 'explains', 'first', 'follow',
  'former', 'found', 'france', 'global', 'happening', 'headline', 'headlines',
  'hours', 'house', 'inside', 'interview', 'jazeera', 'latest', 'leaders',
  'live', 'major', 'makes', 'morning', 'national', 'network', 'networks', 'news',
  'newshour', 'night', 'official', 'officials', 'other', 'over', 'people',
  'president', 'prime', 'minister', 'program', 'report', 'reporters', 'reports',
  'reuters', 'roundup', 'says', 'should', 'shows', 'since', 'special', 'state',
  'states', 'still', 'story', 'takes', 'their', 'there', 'these', 'things',
  'think', 'those', 'three', 'through', 'today', 'tonight', 'under', 'united',
  'update', 'updates', 'video', 'watch', 'weekly', 'what', 'where', 'which',
  'while', 'world', 'would', 'years', 'yesterday', 'youtube', 'bloomberg',
  'cnbc', 'msnbc', 'al', 'bbc', 'cnn', 'sky', 'abc', 'nbc', 'cbs', 'pbs', 'wion',
  'euronews',
]);

function extractTopicTokens(title: string): string[] {
  const cleaned = title
    .replace(/\|.*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/^['-]+|['-]+$/g, ''))
    .filter((t) => t.length >= 4 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
  return Array.from(new Set(tokens));
}

function parseChannelXml(xml: string, channel: NewsChannel): NewsStory[] {
  const entryMatches = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi);
  const stories: NewsStory[] = [];
  const now = Date.now();

  for (const match of entryMatches) {
    const entryXml = match[1];
    const videoId = extractTagValue(entryXml, 'yt:videoId').trim();
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue;

    const title = extractTagValue(entryXml, 'title').trim();
    if (!title) continue;

    const rawLink = extractAttributeValue(entryXml, 'link', 'href');
    const isShort =
      rawLink.includes('/shorts/') ||
      /\B#shorts\b/i.test(title);
    if (isShort) continue;

    const publishedAt = extractTagValue(entryXml, 'published') || new Date().toISOString();
    const updatedAt = extractTagValue(entryXml, 'updated') || publishedAt;
    const rawDescription = extractTagValue(entryXml, 'media:description');
    const viewsStr = extractAttributeValue(entryXml, 'media:statistics', 'views');
    const ratingStr = extractAttributeValue(entryXml, 'media:starRating', 'count');

    const views = Number.parseInt(viewsStr, 10) || 0;
    const ratingCount = Number.parseInt(ratingStr, 10) || 0;
    const { description, summary } = cleanDescriptionAndSummary(rawDescription);
    const chapters = parseChapters(rawDescription);
    const category = classifyCategory(title, description);

    const publishedMs = Date.parse(publishedAt) || now;
    const hoursAgo = Math.max(0.4, (now - publishedMs) / (1000 * 60 * 60));
    const viewVelocity = views / hoursAgo;
    const isBreaking =
      (BREAKING_REGEX.test(title) && hoursAgo <= 18) ||
      (CRUCIAL_BOOST_REGEX.test(title) && hoursAgo <= 8 && viewVelocity >= 1500);

    const crucialReasons: string[] = [];
    if (isBreaking) crucialReasons.push('Breaking dispatch');
    if (viewVelocity >= 4000 || (views >= 50000 && hoursAgo <= 36)) {
      crucialReasons.push('High viewer surge');
    }
    if (CRUCIAL_BOOST_REGEX.test(title)) {
      crucialReasons.push('Major developing event');
    }

    const freshnessScore = Math.max(0, 72 - hoursAgo) * 1.15;
    const velocityScore = Math.min(60, Math.log10(Math.max(10, viewVelocity)) * 14);
    const breakingScore = isBreaking ? 32 : 0;
    const eventScore = CRUCIAL_BOOST_REGEX.test(title) ? 14 : 0;
    const chapterBonus = chapters.length >= 2 ? 5 : 0;

    stories.push({
      id: videoId,
      videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      channelId: channel.id,
      channelName: channel.name,
      channelRegion: channel.region,
      publishedAt,
      updatedAt,
      description,
      summary,
      chapters,
      views,
      ratingCount,
      isShort,
      category,
      isBreaking,
      crucialReasons,
      crucialRankScore:
        freshnessScore + velocityScore + breakingScore + eventScore + chapterBonus,
      relatedNetworkCount: 1,
    });
  }

  return stories;
}

function buildStoryClusters(stories: NewsStory[]): StoryCluster[] {
  const now = Date.now();
  const recentStories = stories.filter((s) => {
    const ageHours = (now - (Date.parse(s.publishedAt) || now)) / 3_600_000;
    return ageHours <= 72;
  });

  const tokenMap = new Map<string, string[]>();
  for (const s of recentStories) {
    tokenMap.set(s.id, extractTopicTokens(s.title));
  }

  const assigned = new Set<string>();
  const clusters: StoryCluster[] = [];

  for (let i = 0; i < recentStories.length; i++) {
    const seed = recentStories[i];
    if (assigned.has(seed.id)) continue;
    const seedTokens = tokenMap.get(seed.id) || [];
    if (seedTokens.length < 2) continue;

    const group: NewsStory[] = [seed];
    const channelsInGroup = new Set<string>([seed.channelId]);

    for (let j = i + 1; j < recentStories.length; j++) {
      const candidate = recentStories[j];
      if (assigned.has(candidate.id)) continue;
      if (channelsInGroup.has(candidate.channelId)) continue;

      const candTokens = tokenMap.get(candidate.id) || [];
      let overlap = 0;
      for (const t of seedTokens) {
        if (candTokens.includes(t)) overlap++;
      }

      if (overlap >= 2) {
        group.push(candidate);
        channelsInGroup.add(candidate.channelId);
      }
    }

    if (group.length >= 2) {
      group.sort((a, b) => b.crucialRankScore - a.crucialRankScore);
      const lead = group[0];
      const clusterId = `cluster-${lead.id}`;
      const channelNames = Array.from(new Set(group.map((g) => g.channelName)));
      const totalViews = group.reduce((acc, g) => acc + g.views, 0);
      const latestPublishedAt = group
        .map((g) => g.publishedAt)
        .sort((a, b) => Date.parse(b) - Date.parse(a))[0];

      for (const member of group) {
        assigned.add(member.id);
        member.clusterId = clusterId;
        member.relatedNetworkCount = channelNames.length;
        member.crucialRankScore += channelNames.length * 22;
        const convergenceLabel = `Covered by ${channelNames.length} networks`;
        if (!member.crucialReasons.includes(convergenceLabel)) {
          member.crucialReasons.unshift(convergenceLabel);
        }
      }

      clusters.push({
        id: clusterId,
        topicTitle: lead.title.replace(/\s*\|\s*[^|]+$/, '').trim(),
        category: lead.category,
        networkCount: channelNames.length,
        channelNames,
        leadStoryId: lead.id,
        storyIds: group.map((g) => g.id),
        latestPublishedAt,
        totalViews,
      });
    }
  }

  clusters.sort(
    (a, b) =>
      b.networkCount - a.networkCount ||
      Date.parse(b.latestPublishedAt) - Date.parse(a.latestPublishedAt),
  );

  return clusters.slice(0, 8);
}

async function fetchSingleChannel(channel: NewsChannel): Promise<{
  channelStatus: ChannelStatus;
  stories: NewsStory[];
}> {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channel.id)}`;
  try {
    const response = await fetch(feedUrl, {
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'TheGlobalDesk/1.0 (+https://www.youtube.com)',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
    });
    if (!response.ok) {
      return {
        channelStatus: {
          ...channel,
          storyCount: 0,
          latestStoryAt: null,
          status: 'unavailable',
        },
        stories: [],
      };
    }

    const xml = await response.text();
    const stories = parseChannelXml(xml, channel);
    const latestStoryAt =
      stories.length > 0
        ? stories
            .map((s) => s.publishedAt)
            .sort((a, b) => Date.parse(b) - Date.parse(a))[0]
        : null;

    return {
      channelStatus: {
        ...channel,
        storyCount: stories.length,
        latestStoryAt,
        status: 'ok',
      },
      stories,
    };
  } catch {
    return {
      channelStatus: {
        ...channel,
        storyCount: 0,
        latestStoryAt: null,
        status: 'unavailable',
      },
      stories: [],
    };
  }
}

export async function getCrucialYouTubeNews(
  forceRefresh = false,
): Promise<NewsFeedResponse> {
  const now = Date.now();

  if (cachedFeed) {
    const age = now - cacheTimestamp;
    if (!forceRefresh && age < CACHE_TTL_MS) {
      return cachedFeed;
    }
    if (forceRefresh && age < REFRESH_COOLDOWN_MS) {
      return cachedFeed;
    }
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    try {
      const results = await Promise.all(
        TOP_YOUTUBE_NEWS_CHANNELS.map((ch) => fetchSingleChannel(ch)),
      );

      const channels: ChannelStatus[] = results.map((r) => r.channelStatus);
      const allStories: NewsStory[] = results.flatMap((r) => r.stories);

      const clusters = buildStoryClusters(allStories);

      allStories.sort(
        (a, b) =>
          b.crucialRankScore - a.crucialRankScore ||
          Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
      );

      const breakingCount = allStories.filter((s) => s.isBreaking).length;
      const activeNetworks = channels.filter((c) => c.status === 'ok').length;

      const payload: NewsFeedResponse = {
        fetchedAt: new Date().toISOString(),
        channels,
        stories: allStories,
        clusters,
        stats: {
          totalReports: allStories.length,
          activeNetworks,
          breakingCount,
          convergingTopics: clusters.length,
        },
      };

      cachedFeed = payload;
      cacheTimestamp = Date.now();
      return payload;
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}
