// Google Sheets Integration Service
// This service allows users to import domains directly from Google Sheets

declare global {
  interface Window {
    gapi: any;
  }
}

const CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID'; // User needs to create this
const API_KEY = 'AIzaSyDiv04r2vnhmaK9UojZiOEWsbvk79c2kSk'; // Your provided API key
const DISCOVERY_DOC = 'https://sheets.googleapis.com/$discovery/rest?version=v4';
const SCOPES = 'https://www.googleapis.com/auth/spreadsheets.readonly';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

/**
 * Initialize Google API client
 */
export const initializeGoogleAPI = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.gapi) {
      reject(new Error('Google API not loaded'));
      return;
    }

    window.gapi.load('client', async () => {
      try {
        await window.gapi.client.init({
          apiKey: API_KEY,
          discoveryDocs: [DISCOVERY_DOC],
        });
        gapiInited = true;
        console.log('Google API initialized');
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
};

/**
 * Initialize Google Identity Services
 */
export const initializeGIS = (): Promise<void> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }

    // For now, we'll use API key only mode (read-only public sheets)
    gisInited = true;
    resolve();
  });
};

/**
 * Extract spreadsheet ID from Google Sheets URL
 */
export const extractSpreadsheetId = (url: string): string | null => {
  // Match various Google Sheets URL formats
  const patterns = [
    /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/,
    /^([a-zA-Z0-9-_]+)$/, // Direct ID
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
};

/**
 * Fetch domains from Google Sheet
 * @param spreadsheetId - The ID of the Google Sheet
 * @param range - Optional range (e.g., 'Sheet1!A:A'), defaults to first sheet
 */
export const fetchDomainsFromSheet = async (
  spreadsheetId: string,
  range?: string
): Promise<string[]> => {
  if (!gapiInited) {
    throw new Error('Google API not initialized. Call initializeGoogleAPI first.');
  }

  try {
    // If no range specified, try to get the first sheet
    let effectiveRange = range || 'A:Z'; // Get all columns

    const response = await window.gapi.client.sheets.spreadsheets.values.get({
      spreadsheetId: spreadsheetId,
      range: effectiveRange,
    });

    const rows = response.result.values;

    if (!rows || rows.length === 0) {
      throw new Error('No data found in the sheet');
    }

    // Detect domain column (similar to CSV logic)
    const headers = rows[0].map((h: string) => h.toLowerCase());
    const domainColIndex = headers.findIndex((h: string) =>
      ['domain', 'website', 'url', 'web', 'company_url', 'homepage', 'site'].includes(h)
    );

    const columnIndex = domainColIndex !== -1 ? domainColIndex : 0;

    // Extract domains from the detected column
    const domains = rows
      .slice(1) // Skip header row
      .map((row: any[]) => row[columnIndex])
      .filter((d: any) => d && typeof d === 'string' && d.includes('.'))
      .map((d: string) => d.trim());

    // Remove duplicates
    const uniqueDomains = Array.from(new Set(domains));

    return uniqueDomains;
  } catch (error: any) {
    console.error('Error fetching from Google Sheets:', error);
    throw new Error(
      error.result?.error?.message || 'Failed to fetch data from Google Sheets'
    );
  }
};

/**
 * Get sheet metadata to list available sheets
 */
export const getSheetMetadata = async (spreadsheetId: string): Promise<any> => {
  if (!gapiInited) {
    throw new Error('Google API not initialized');
  }

  try {
    const response = await window.gapi.client.sheets.spreadsheets.get({
      spreadsheetId: spreadsheetId,
    });

    return response.result;
  } catch (error) {
    console.error('Error fetching sheet metadata:', error);
    throw error;
  }
};
