/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { YouTubeVideo, YouTubeChannelInfo, YouTubeScholarId } from '../types';
import { safeStorage } from '../utils/storage';

const CACHE_VIDEOS_KEY_PREFIX = 'ayahpulse_yt_videos_cache_v2_';
const CACHE_CHANNEL_KEY_PREFIX = 'ayahpulse_yt_channel_cache_v2_';

const OFFICIAL_CHANNEL_ID = 'UCuxth2BimHUigZ344JhcFPw';
const OFFICIAL_CHANNEL_HANDLE = '@sheikhahmadullahofficial';
const OFFICIAL_CHANNEL_NAME = 'Sheikh Ahmadullah Official';
const OFFICIAL_CHANNEL_URL = 'https://youtube.com/@sheikhahmadullahofficial';
const OFFICIAL_CHANNEL_AVATAR =
  'https://yt3.googleusercontent.com/uOCvVdCT3SeyJsBTYfgg21Bbv8eGTkZg66U251fBa4q4YP9-CgTE-3RbCytAR-GdLaqyaFj2gw=s900-c-k-c0x00ffffff-no-rj';
const OFFICIAL_CHANNEL_BANNER =
  'https://yt3.googleusercontent.com/KRQAXUjLUSvswYoTbuqdqcplvAjDm_MpU19PesdPA94NcekG9ETD3NMo1HU2TgZUimq0msp_eQ=w1707-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj';

const AZHARI_CHANNEL_ID = 'UCxStLx7yb96MGBfIMo20x7Q';
const AZHARI_CHANNEL_HANDLE = '@drmizanurrahmanazharichannel';
const AZHARI_CHANNEL_NAME = 'Mizanur Rahman Azhari';
const AZHARI_CHANNEL_URL = 'https://youtube.com/@drmizanurrahmanazharichannel';
const AZHARI_CHANNEL_AVATAR =
  'https://yt3.googleusercontent.com/QBq4sSb7Yuv33wwSJgGHMPoEuriXCL7GXzqZb5soE-bqlFD48l87Bayzb1zgQWhkauQi6NMb0w=s900-c-k-c0x00ffffff-no-rj';

interface ScholarPreset {
  id: YouTubeScholarId;
  shortName: string;
  channel: YouTubeChannelInfo;
}

export const SCHOLAR_PRESETS: Record<YouTubeScholarId, ScholarPreset> = {
  ahmadullah: {
    id: 'ahmadullah',
    shortName: 'Sheikh Ahmadullah',
    channel: {
      id: OFFICIAL_CHANNEL_ID,
      title: OFFICIAL_CHANNEL_NAME,
      handle: OFFICIAL_CHANNEL_HANDLE,
      customUrl: OFFICIAL_CHANNEL_URL,
      avatarUrl: OFFICIAL_CHANNEL_AVATAR,
      bannerUrl: OFFICIAL_CHANNEL_BANNER,
      description:
        'Official YouTube Channel of Shaikh Ahmadullah - Islamic scholar, speaker, and chairman of As-Sunnah Foundation.',
      verified: true,
      apiMode: 'official_rss_feed',
      statusMessage: 'Official YouTube Channel Feed • Sheikh Ahmadullah Official',
    },
  },
  azhari: {
    id: 'azhari',
    shortName: 'Mizanur Rahman Azhari',
    channel: {
      id: AZHARI_CHANNEL_ID,
      title: AZHARI_CHANNEL_NAME,
      handle: AZHARI_CHANNEL_HANDLE,
      customUrl: AZHARI_CHANNEL_URL,
      avatarUrl: AZHARI_CHANNEL_AVATAR,
      bannerUrl: '',
      description:
        'Official YouTube channel of Sheikh Mizanur Rahman Azhari promoting the true essence of Islam, Tafsir, and Shari’ah.',
      verified: true,
      apiMode: 'official_rss_feed',
      statusMessage: 'Official YouTube Channel Feed • Mizanur Rahman Azhari',
    },
  },
};

// Verified latest upload items from Sheikh Ahmadullah Official
const INITIAL_VERIFIED_VIDEOS: YouTubeVideo[] = [
  {
    id: 'xB_wY1q0zoc',
    title: 'আলেম অনেক, কিন্তু মডেল কোথায়? | কক্সবাজার শতবর্ষী মাদরাসা মাহফিল | Shaikh Ahmadullah',
    description:
      'আমাদের জীবনে সুন্নাহর পুনর্জাগরণ, হারিয়ে যাওয়া সুন্নাহগুলোকে নতুন করে সামনে আনা, জানা, বোঝা এবং জীবনে চর্চা করার লক্ষ্যে বিশেষ অনুষ্ঠান...',
    publishedAt: '2026-11-28T13:39:13+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/xB_wY1q0zoc/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
  {
    id: 'STYh08Wrc7g',
    title: 'বিতরণের জন্য বান্ডেল অফারে নিতে পারেন শায়খ আহমাদুল্লাহর নতুন বই।',
    description: 'বিতরণের জন্য বিশেষ বান্ডেল অফার ও প্রকাশনা সংক্রান্ত গুরুত্বপূর্ণ তথ্য।',
    publishedAt: '2026-11-28T05:15:37+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/STYh08Wrc7g/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
  {
    id: 'vYlGLqhwyIU',
    title: 'মাথার ওপর পাখি এসে বসবে, এমন স্থির সালাত কি জীবনে একবারও আদায় করেছি? | হারিয়ে যাওয়া সুন্নাহ পর্ব-১২',
    description: 'হারিয়ে যাওয়া সুন্নাহ পর্ব-১২: সালাতে খুশু-খুজু ও পরম একাগ্রতার গুরুত্ব আলোচনা।',
    publishedAt: '2026-11-27T08:15:20+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/vYlGLqhwyIU/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
  {
    id: 'r9cJ_hR7DQs',
    title: 'কবরের সওয়াল-জওয়াব কীভাবে হবে? | সওয়াল-জওয়াব ও আমাদের প্রস্তুতি | Shaikh Ahmadullah',
    description: 'কবরের জীবন, মুনকার-নাকিরের সওয়াল-জওয়াব এবং একজন মুমিনের বাস্তব প্রস্তুতি।',
    publishedAt: '2026-11-26T12:00:46+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/r9cJ_hR7DQs/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
  {
    id: 'jHToKcsbHMQ',
    title: 'একজন সাবেক পুলিশ প্রধানের সততা',
    description: 'সততা, আমানতদারিতা ও আদর্শ চরিত্র গঠনে এক শিক্ষণীয় ঘটনা।',
    publishedAt: '2026-11-26T06:55:31+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/jHToKcsbHMQ/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
  {
    id: 'GyQq6QaQQTs',
    title: 'জিন, কালো জাদু ও বদনজর থেকে নিজেকে ও পরিবারকে নিরাপদ রাখার কার্যকর আমল | Shaikh Ahmadullah',
    description: 'জিন, যাদু-টোনা ও ক্ষতিকর বদনজর থেকে সুরক্ষা পেতে সুন্নাহ সম্মত মাসনূন আমলসমূহ।',
    publishedAt: '2026-11-25T12:00:29+00:00',
    thumbnail: 'https://i1.ytimg.com/vi/GyQq6QaQQTs/hqdefault.jpg',
    channelTitle: OFFICIAL_CHANNEL_NAME,
  },
];

// Verified latest upload items from Mizanur Rahman Azhari
const INITIAL_AZHARI_VIDEOS: YouTubeVideo[] = [
  {
    id: 'UmRhC_kB0dA',
    title: 'লাখো মানুষের উপস্থিতিতে কুরআনের বাণী ছড়িয়ে পড়ুক দিগন্ত থেকে দিগন্তে। #Rajshahi #TafsirulQuran',
    description: 'তাফসিরুল কুরআন মাহফিল ও কুরআনের শাশ্বত বাণী প্রচারের বিশেষ মুহূর্ত।',
    publishedAt: '2026-11-28T18:19:31+00:00',
    thumbnail: 'https://i2.ytimg.com/vi/UmRhC_kB0dA/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
  {
    id: 'FEkMyLmLqAs',
    title: 'রাসূল ﷺ এর কাছে এক উটের নালিশ..',
    description: 'আল্লাহ তায়ালা আমাদের সবাইকে ইসলাম ভালোভাবে বুঝার এবং মানার তাওফিক দান করুন। আমীন',
    publishedAt: '2026-11-24T14:59:13+00:00',
    thumbnail: 'https://i3.ytimg.com/vi/FEkMyLmLqAs/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
  {
    id: 'FGIWVcszMHg',
    title: 'গভীর রজনীতে প্রিয় নবিজি ﷺ এর অশ্রুসিক্ত তিলাওয়াত',
    description: 'আল্লাহ তায়ালা আমাদের সবাইকে ইসলাম ভালোভাবে বুঝার এবং মানার তাওফিক দান করুন। আমীন',
    publishedAt: '2026-11-15T09:33:30+00:00',
    thumbnail: 'https://i3.ytimg.com/vi/FGIWVcszMHg/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
  {
    id: 'qrE0q1jmx-k',
    title: 'Universal Message of Prophet Muhammad ﷺ | Dr. Mizanur Rahman Azhari',
    description: 'আল্লাহ তায়ালা আমাদের সবাইকে ইসলাম ভালোভাবে বুঝার এবং মানার তাওফিক দান করুন। আমীন',
    publishedAt: '2026-11-12T08:22:04+00:00',
    thumbnail: 'https://i2.ytimg.com/vi/qrE0q1jmx-k/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
  {
    id: 'Elji8Wy81ac',
    title: 'দাম্পত্যের আসল সৌন্দর্য চাহিদায় নয়, সাধ্যের সম্মানে।',
    description: 'পারিবারিক ও দাম্পত্য জীবনে ভারসাম্য ও সম্মানের ইসলামি দিকনির্দেশনা।',
    publishedAt: '2026-11-08T10:12:45+00:00',
    thumbnail: 'https://i2.ytimg.com/vi/Elji8Wy81ac/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
  {
    id: 'vABnw6wSZMU',
    title: 'মেহমানের আতিথেয়তা রিজিকে নিয়ে আসে অফুরান বারাকাহ',
    description: 'আতিথেয়তা ও মেহমানদারির মাধ্যমে রিজিকে বারাকাহ লাভের সুন্নাহ শিক্ষা।',
    publishedAt: '2026-10-27T11:00:07+00:00',
    thumbnail: 'https://i3.ytimg.com/vi/vABnw6wSZMU/hqdefault.jpg',
    channelTitle: AZHARI_CHANNEL_NAME,
  },
];

export const INITIAL_VIDEOS_BY_SCHOLAR: Record<YouTubeScholarId, YouTubeVideo[]> = {
  ahmadullah: INITIAL_VERIFIED_VIDEOS,
  azhari: INITIAL_AZHARI_VIDEOS,
};

const CLIENT_FRESH_MS = 2 * 60 * 1000;
const CLIENT_FETCH_TIMEOUT_MS = 4500;

const memoryChannelCache = new Map<YouTubeScholarId, { data: YouTubeChannelInfo; savedAt: number }>();
const memoryVideosCache = new Map<YouTubeScholarId, { videos: YouTubeVideo[]; savedAt: number }>();
const inFlightChannelFetches = new Map<string, Promise<YouTubeChannelInfo>>();
const inFlightVideoFetches = new Map<string, Promise<VideoFetchResult>>();

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = CLIENT_FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, { ...options, signal: controller?.signal });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function isValidChannelInfo(val: unknown): val is YouTubeChannelInfo {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      typeof (val as YouTubeChannelInfo).id === 'string' &&
      typeof (val as YouTubeChannelInfo).title === 'string'
  );
}

function readCachedChannel(cacheKey: string): { data: YouTubeChannelInfo; savedAt: number } | null {
  const raw = safeStorage.getJSON<unknown>(cacheKey, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const wrapped = raw as { data?: unknown; savedAt?: unknown };
  if (isValidChannelInfo(wrapped.data)) {
    const savedAt = typeof wrapped.savedAt === 'number' && Number.isFinite(wrapped.savedAt) ? wrapped.savedAt : 0;
    return { data: wrapped.data, savedAt };
  }
  if (isValidChannelInfo(raw)) {
    return { data: raw, savedAt: 0 };
  }
  return null;
}

export function fetchChannelInfo(
  scholarId: YouTubeScholarId = 'ahmadullah',
  forceRefresh = false
): Promise<YouTubeChannelInfo> {
  const cacheKey = `${CACHE_CHANNEL_KEY_PREFIX}${scholarId}`;
  const forceKey = `${scholarId}:force`;
  const defaultKey = `${scholarId}:default`;

  if (forceRefresh) {
    const existingForce = inFlightChannelFetches.get(forceKey);
    if (existingForce) {
      return existingForce;
    }
  } else {
    const existingFlight =
      inFlightChannelFetches.get(forceKey) ||
      inFlightChannelFetches.get(defaultKey);
    if (existingFlight) {
      return existingFlight;
    }

    const inMem = memoryChannelCache.get(scholarId);
    if (inMem && Date.now() - inMem.savedAt < CLIENT_FRESH_MS) {
      return Promise.resolve(inMem.data);
    }
    const cached = readCachedChannel(cacheKey);
    if (cached) {
      memoryChannelCache.set(scholarId, cached);
      if (Date.now() - cached.savedAt >= CLIENT_FRESH_MS && (typeof navigator === 'undefined' || navigator.onLine)) {
        void fetchChannelInfo(scholarId, true).catch((err) => {
          console.debug('Background YouTube channel refresh skipped:', err);
        });
      }
      return Promise.resolve(cached.data);
    }
  }

  const flightKey = forceRefresh ? forceKey : defaultKey;
  const task = (async (): Promise<YouTubeChannelInfo> => {
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost';
      const url = new URL('/api/youtube/channel', origin);
      url.searchParams.set('channel', scholarId);
      if (forceRefresh) url.searchParams.set('forceRefresh', 'true');

      const response = await fetchWithTimeout(url.toString());
      if (response.ok) {
        const data: unknown = await response.json();
        if (isValidChannelInfo(data)) {
          const now = Date.now();
          memoryChannelCache.set(scholarId, { data, savedAt: now });
          safeStorage.setJSON(cacheKey, { data, savedAt: now });
          return data;
        }
      }
    } catch (err) {
      console.warn('[YouTube Service] Channel info fetch failed, using cached/verified fallback:', err);
    }

    const cachedFallback =
      memoryChannelCache.get(scholarId)?.data ||
      readCachedChannel(cacheKey)?.data;
    if (cachedFallback) return cachedFallback;

    return SCHOLAR_PRESETS[scholarId].channel;
  })();

  inFlightChannelFetches.set(flightKey, task);
  task
    .finally(() => {
      if (inFlightChannelFetches.get(flightKey) === task) {
        inFlightChannelFetches.delete(flightKey);
      }
    })
    .catch((err) => {
      console.debug('Channel info task error:', err);
    });

  return task;
}

interface VideoFetchResult {
  videos: YouTubeVideo[];
  totalResults?: number;
  apiMode: 'official_rss_feed';
  statusMessage: string;
  isOffline?: boolean;
}

function readCachedVideos(cacheKey: string): YouTubeVideo[] | null {
  const raw = safeStorage.getJSON<unknown>(cacheKey, null);
  if (!Array.isArray(raw)) return null;
  const valid = raw.filter(
    (v): v is YouTubeVideo =>
      Boolean(v) &&
      typeof v === 'object' &&
      typeof (v as YouTubeVideo).id === 'string' &&
      typeof (v as YouTubeVideo).title === 'string'
  );
  return valid.length > 0 ? valid : null;
}

export function fetchChannelVideos(
  scholarId: YouTubeScholarId = 'ahmadullah',
  forceRefresh = false
): Promise<VideoFetchResult> {
  const cacheKey = `${CACHE_VIDEOS_KEY_PREFIX}${scholarId}`;
  const fallbackVideos = INITIAL_VIDEOS_BY_SCHOLAR[scholarId];
  const isPwaOffline = typeof navigator !== 'undefined' && !navigator.onLine;

  if (isPwaOffline) {
    const inMem = memoryVideosCache.get(scholarId)?.videos;
    const cachedVideos = inMem && inMem.length > 0 ? inMem : readCachedVideos(cacheKey);
    return Promise.resolve({
      videos: cachedVideos && cachedVideos.length > 0 ? cachedVideos : fallbackVideos,
      apiMode: 'official_rss_feed',
      statusMessage: 'You are currently offline. Showing saved videos from local storage.',
      isOffline: true,
    });
  }

  if (!forceRefresh) {
    const baseKey = `${scholarId}:first`;
    const existingFlight =
      inFlightVideoFetches.get(`${baseKey}:force`) ||
      inFlightVideoFetches.get(`${baseKey}:default`);
    if (existingFlight) {
      return existingFlight;
    }

    const inMem = memoryVideosCache.get(scholarId);
    if (inMem && inMem.videos.length > 0) {
      if (Date.now() - inMem.savedAt >= CLIENT_FRESH_MS) {
        void fetchVideosFromApi(scholarId, false).catch((err) => {
          console.debug('Background video feed refresh skipped:', err);
        });
      }
      return Promise.resolve({
        videos: inMem.videos,
        apiMode: 'official_rss_feed',
        statusMessage: 'Loaded instantly from memory cache.',
      });
    }

    const cached = readCachedVideos(cacheKey);
    if (cached && cached.length > 0) {
      memoryVideosCache.set(scholarId, { videos: cached, savedAt: Date.now() });
      void fetchVideosFromApi(scholarId, false).catch((err) => {
        console.debug('Background video feed refresh skipped:', err);
      });
      return Promise.resolve({
        videos: cached,
        apiMode: 'official_rss_feed',
        statusMessage: 'Loaded from cache. Updating in background...',
      });
    }
  }

  return fetchVideosFromApi(scholarId, forceRefresh);
}

function fetchVideosFromApi(
  scholarId: YouTubeScholarId,
  forceRefresh: boolean
): Promise<VideoFetchResult> {
  const cacheKey = `${CACHE_VIDEOS_KEY_PREFIX}${scholarId}`;
  const fallbackVideos = INITIAL_VIDEOS_BY_SCHOLAR[scholarId];
  const baseKey = `${scholarId}:first`;
  const forceKey = `${baseKey}:force`;
  const defaultKey = `${baseKey}:default`;

  if (forceRefresh) {
    const existingForce = inFlightVideoFetches.get(forceKey);
    if (existingForce) {
      return existingForce;
    }
  } else {
    const existingFlight =
      inFlightVideoFetches.get(forceKey) ||
      inFlightVideoFetches.get(defaultKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const flightKey = forceRefresh ? forceKey : defaultKey;
  const task = (async (): Promise<VideoFetchResult> => {
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost';
      const url = new URL('/api/youtube/videos', origin);
      url.searchParams.set('channel', scholarId);
      if (forceRefresh) url.searchParams.set('forceRefresh', 'true');

      const res = await fetchWithTimeout(url.toString(), {
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        const data = await res.json();
        const videos: YouTubeVideo[] = Array.isArray(data?.videos)
          ? data.videos.filter(
              (v: unknown): v is YouTubeVideo =>
                Boolean(v) &&
                typeof v === 'object' &&
                typeof (v as YouTubeVideo).id === 'string' &&
                typeof (v as YouTubeVideo).title === 'string'
            )
          : [];
        if (videos.length > 0) {
          memoryVideosCache.set(scholarId, { videos, savedAt: Date.now() });
          safeStorage.setJSON(cacheKey, videos);
        }
        return {
          videos: videos.length > 0 ? videos : fallbackVideos,
          totalResults: data?.totalResults,
          apiMode: 'official_rss_feed',
          statusMessage: data?.statusMessage || 'Videos loaded.',
        };
      }
    } catch (err) {
      console.warn('[YouTube Service] Network request failed:', err);
    }

    const inMem = memoryVideosCache.get(scholarId)?.videos;
    const cached = inMem && inMem.length > 0 ? inMem : readCachedVideos(cacheKey);
    return {
      videos: cached && cached.length > 0 ? cached : fallbackVideos,
      apiMode: 'official_rss_feed',
      statusMessage: 'Network error. Displaying latest verified videos.',
      isOffline: true,
    };
  })();

  inFlightVideoFetches.set(flightKey, task);
  task
    .finally(() => {
      if (inFlightVideoFetches.get(flightKey) === task) {
        inFlightVideoFetches.delete(flightKey);
      }
    })
    .catch((err) => {
      console.debug('Videos fetch task error:', err);
    });

  return task;
}

export function formatPublishedDate(isoDateStr: string): string {
  try {
    const date = new Date(isoDateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();

    if (isNaN(diffMs) || diffMs < 0) {
      return 'Recently';
    }

    const diffMinutes = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffMinutes < 60) {
      return diffMinutes <= 1 ? 'Just now' : `${diffMinutes} mins ago`;
    }
    if (diffHours < 24) {
      return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    }
    if (diffDays === 1) {
      return 'Yesterday';
    }
    if (diffDays < 7) {
      return `${diffDays} days ago`;
    }
    if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
    }
    if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return months === 1 ? '1 month ago' : `${months} months ago`;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export function filterVideos(videos: YouTubeVideo[], query: string, category: string): YouTubeVideo[] {
  let result = videos;

  if (category && category !== 'all') {
    switch (category) {
      case 'sunnah':
        result = result.filter((v) => {
          const title = v.title || '';
          const desc = v.description || '';
          return (
            title.includes('সুন্নাহ') ||
            title.includes('হারিয়ে যাওয়া') ||
            title.includes('নবিজি') ||
            title.includes('রাসূল') ||
            desc.includes('সুন্নাহ')
          );
        });
        break;
      case 'mahfil':
        result = result.filter((v) => {
          const title = v.title || '';
          const desc = v.description || '';
          return (
            title.includes('মাহফিল') ||
            title.includes('তাফসির') ||
            title.includes('Tafsir') ||
            title.includes('কুরআন') ||
            title.includes('লেকচার') ||
            title.includes('বক্তব্য') ||
            title.includes('আলোচনা') ||
            desc.includes('মাহফিল')
          );
        });
        break;
      case 'qa':
        result = result.filter((v) => {
          const title = v.title || '';
          const desc = v.description || '';
          return (
            title.includes('সওয়াল') ||
            title.includes('জওয়াব') ||
            title.includes('প্রশ্ন') ||
            title.includes('উত্তর') ||
            desc.includes('প্রশ্নোত্তর')
          );
        });
        break;
      case 'deeds':
        result = result.filter((v) => {
          const title = v.title || '';
          const desc = v.description || '';
          return (
            title.includes('সালাত') ||
            title.includes('আমল') ||
            title.includes('দোয়া') ||
            title.includes('যিকির') ||
            title.includes('কবর') ||
            title.includes('নামাজ') ||
            title.includes('তিলাওয়াত') ||
            desc.includes('আমল')
          );
        });
        break;
      case 'family':
        result = result.filter((v) => {
          const title = v.title || '';
          const desc = v.description || '';
          return (
            title.includes('পরিবার') ||
            title.includes('দাম্পত্য') ||
            title.includes('জীবন') ||
            title.includes('শান্তি') ||
            title.includes('সমাজ') ||
            title.includes('বই') ||
            title.includes('মেহমান') ||
            desc.includes('পরিবার')
          );
        });
        break;
    }
  }

  if (query.trim()) {
    const q = query.toLowerCase().trim();
    result = result.filter(
      (v) =>
        (v.title || '').toLowerCase().includes(q) ||
        (v.description || '').toLowerCase().includes(q)
    );
  }

  return result;
}
