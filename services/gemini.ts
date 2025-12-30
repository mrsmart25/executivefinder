import { GoogleGenAI, Type } from "@google/genai";
import { SearchResponseSchema, SearchResult } from "../types";

// Cache for previously fetched results to avoid duplicate API calls
const resultCache = new Map<string, Partial<SearchResult>>();
const CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours

interface CacheEntry {
  data: Partial<SearchResult>;
  timestamp: number;
}

const cacheStore = new Map<string, CacheEntry>();

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is not set in the environment variables.");
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper for waiting
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Check if cached result is still valid
const getCachedResult = (domain: string): Partial<SearchResult> | null => {
  const cached = cacheStore.get(domain);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`Using cached result for ${domain}`);
    return cached.data;
  }
  return null;
};

// Store result in cache
const cacheResult = (domain: string, data: Partial<SearchResult>) => {
  cacheStore.set(domain, {
    data,
    timestamp: Date.now()
  });
};

export const findDecisionMaker = async (domain: string): Promise<Partial<SearchResult>> => {
  // Check cache first
  const cachedResult = getCachedResult(domain);
  if (cachedResult) {
    return cachedResult;
  }

  const ai = getClient();

  // OPTIMIZED PROMPT: concise instructions reduce token usage and speed up processing
  const prompt = `
    Find the CEO/Founder for: "${domain}".

    TOOLS: Use 'googleSearch' to find:
    1. Person's Name & Title (CEO/Founder)
    2. Exact LinkedIn URL (site:linkedin.com/in/)
    3. Email Format (search "email format ${domain}")

    Output JSON.
  `;

  const runGeneration = async (retries = 3): Promise<any> => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              companyName: { type: Type.STRING },
              description: { type: Type.STRING },
              decisionMakers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    title: { type: Type.STRING },
                    email: { type: Type.STRING },
                    linkedin: { type: Type.STRING }
                  }
                }
              }
            }
          }
        }
      });
      return response;
    } catch (error: any) {
      const msg = error.message || '';
      // Catch Quota (429) or Overloaded (503) errors
      if (retries > 0 && (msg.includes('429') || msg.includes('503') || msg.includes('quota'))) {
        // FAST RETRY: Reduced wait time for paid/high-tier keys
        const waitTime = 1000 + Math.random() * 1000;
        console.warn(`Quota hit for ${domain}. Retrying in ${Math.round(waitTime)}ms...`);
        await delay(waitTime);
        return runGeneration(retries - 1);
      }
      throw error;
    }
  };

  try {
    const response = await runGeneration();

    let text = response.text;
    if (!text) throw new Error("No response generated");

    text = text.replace(/^```json\s*/, "").replace(/```$/, "").trim();

    let data: SearchResponseSchema;
    try {
      data = JSON.parse(text) as SearchResponseSchema;
    } catch (e) {
      throw new Error("Failed to parse AI response");
    }

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => chunk.web ? { title: chunk.web.title, uri: chunk.web.uri } : null)
      .filter((s: any) => s !== null) || [];

    const result = {
      domain,
      companyName: data.companyName || "Unknown",
      description: data.description || "No description",
      decisionMakers: data.decisionMakers || [],
      sources: sources,
      status: 'success' as const
    };

    // Cache the successful result
    cacheResult(domain, result);

    return result;

  } catch (error: any) {
    console.error(`Error processing ${domain}:`, error);
    const errorResult = {
      domain,
      status: 'error' as const,
      error: error.message?.includes('429') ? "Rate limit exceeded. Try fewer domains." : "Could not find valid data."
    };

    // Don't cache errors
    return errorResult;
  }
};

// Export function to clear cache if needed
export const clearCache = () => {
  cacheStore.clear();
  console.log('Cache cleared');
};