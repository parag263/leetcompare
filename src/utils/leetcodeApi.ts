// API utility for LeetCode profile fetching
const BASE_URL = 'https://alfa-leetcode-api.onrender.com';

export interface LeetCodeProfile {
  username: string;
  name: string;
  avatar?: string;
  ranking: number;
  solvedCount: {
    total: number;
    easy: number;
    medium: number;
    hard: number;
  };
  contestRating?: number;
  contestRanking?: number;
  recentAc: Array<{
    id: string;
    title: string;
    titleSlug: string;
    timestamp: string;
  }>;
}

export async function fetchUserProfile(username: string): Promise<LeetCodeProfile> {
  const cleanUsername = username.trim();
  if (!cleanUsername) {
    throw new Error('Username cannot be empty');
  }

  try {
    // Fetch profile, solved, acSubmission, and contest info in parallel
    const [profileRes, solvedRes, acRes, contestRes] = await Promise.all([
      fetch(`${BASE_URL}/${cleanUsername}`),
      fetch(`${BASE_URL}/${cleanUsername}/solved`),
      fetch(`${BASE_URL}/${cleanUsername}/acSubmission?limit=20`),
      fetch(`${BASE_URL}/${cleanUsername}/contest`)
    ]);

    if (
      profileRes.status === 429 || 
      solvedRes.status === 429 || 
      acRes.status === 429 || 
      contestRes.status === 429 ||
      profileRes.status === 403 || 
      solvedRes.status === 403 || 
      acRes.status === 403 || 
      contestRes.status === 403
    ) {
      throw new Error('Too many requests from this IP, try again in 1 hour');
    }

    if (!profileRes.ok || !solvedRes.ok) {
      const failedRes = !profileRes.ok ? profileRes : solvedRes;
      if (failedRes.status === 404) {
        throw new Error(`User "${cleanUsername}" not found. Verify the username on LeetCode.`);
      }
      throw new Error(`API returned error status (${failedRes.status}).`);
    }

    const profileData = await profileRes.json();
    const solvedData = await solvedRes.json();
    
    let acData = { submission: [] };
    if (acRes.ok) {
      try {
        acData = await acRes.json();
      } catch (e) {
        console.warn('Failed to parse recent accepted submissions', e);
      }
    }

    let contestData: any = {};
    if (contestRes.ok) {
      try {
        contestData = await contestRes.json();
      } catch (e) {
        console.warn('Failed to parse contest data', e);
      }
    }

    // Map responses to our clean internal interface
    return {
      username: cleanUsername,
      name: profileData.name || profileData.username || cleanUsername,
      avatar: profileData.avatar || `https://assets.leetcode.com/users/default_avatar.jpg`,
      ranking: profileData.ranking || 0,
      solvedCount: {
        total: solvedData.solvedProblem || 0,
        easy: solvedData.easySolved || 0,
        medium: solvedData.mediumSolved || 0,
        hard: solvedData.hardSolved || 0,
      },
      contestRating: contestData.contestAttend ? Math.round(contestData.contestRating) : undefined,
      contestRanking: contestData.contestAttend ? contestData.contestGlobalRanking : undefined,
      recentAc: (acData.submission || []).map((sub: any) => ({
        id: sub.id || sub.titleSlug,
        title: sub.title,
        titleSlug: sub.titleSlug,
        timestamp: sub.timestamp,
      })),
    };
  } catch (error: any) {
    console.error('Fetch error:', error);
    if (
      error.message.includes('Too many requests') || 
      error.message.includes('429') || 
      error.message.includes('403') || 
      error.message.includes('Failed to fetch')
    ) {
      throw new Error('Too many requests from this IP, try again in 1 hour');
    }
    throw error;
  }
}

// Struct representing the pasted JSON item
export interface SolvedQuestion {
  id: string | number;
  title: string;
  slug: string;
  difficulty: number; // 1: Easy, 2: Medium, 3: Hard
}

// Parse and validate the pasted JSON
export function parseSolvedQuestionsJson(jsonStr: string): SolvedQuestion[] {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) {
      throw new Error('Pasted data must be a JSON Array');
    }

    return parsed.map((item: any, idx: number) => {
      // Validate structure
      if (!item.title || !item.slug) {
        throw new Error(`Item at index ${idx} is missing "title" or "slug"`);
      }
      return {
        id: item.id || idx,
        title: item.title,
        slug: item.slug,
        difficulty: Number(item.difficulty) || 1
      };
    });
  } catch (err: any) {
    throw new Error(`Invalid JSON format: ${err.message}`);
  }
}

// Safe Base64 encoding for UTF-8 strings
export function safeBtoa(str: string): string {
  try {
    return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    }));
  } catch (e) {
    console.error('Base64 encoding failed:', e);
    return '';
  }
}

// Safe Base64 decoding for UTF-8 strings
export function safeAtob(str: string): string {
  try {
    return decodeURIComponent(Array.prototype.map.call(atob(str), (c: string) => {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
  } catch (e) {
    console.error('Base64 decoding failed:', e);
    return '';
  }
}

