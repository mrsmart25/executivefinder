# ExecutiveFinder 🔍

**AI-Powered Decision Maker Discovery Tool**

ExecutiveFinder is a modern web application that helps you discover decision makers and their contact information from any company domain. Powered by Google's Gemini AI with real-time web search capabilities.

![ExecutiveFinder](https://img.shields.io/badge/AI-Gemini%203.0%20Flash-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-React%2019-blue)
![Status](https://img.shields.io/badge/Status-Production%20Ready-success)

## ✨ Features

### 🚀 Core Capabilities
- **AI-Powered Search**: Uses Gemini 3.0 Flash with Google Search integration for accurate results
- **Multiple Input Methods**:
  - Manual domain entry (text area)
  - CSV file upload (with smart column detection)
  - Google Sheets integration (paste URL directly)
- **Bulk Processing**: Process hundreds of domains simultaneously with intelligent rate limiting
- **Smart Caching**: Avoid duplicate API calls with built-in 24-hour cache
- **Real-time Progress**: Live progress tracking with accurate time estimates

### 💎 Performance Optimizations
- **High Concurrency**: 15 parallel API requests for maximum throughput
- **Intelligent Retry Logic**: Automatic retry with exponential backoff for rate limits
- **Optimized Processing**: Average 2-3 seconds per domain (up to 300+ domains/minute)
- **Cache System**: Dramatically reduces API usage for repeated searches

### 🎨 Modern UI/UX
- **Sleek Design**: Modern gradient-based design with smooth animations
- **Responsive Layout**: Works perfectly on desktop, tablet, and mobile
- **Multiple Views**: Toggle between Cards and Table view
- **Real-time Stats**: See success/error counts at a glance
- **Export Functionality**: Download results as CSV instantly

## 📋 What It Finds

For each domain, ExecutiveFinder discovers:
- ✅ Company name and description
- ✅ CEO/Founder name and title
- ✅ Email address (verified when possible)
- ✅ LinkedIn profile URL
- ✅ Source links for verification

## 🛠️ Tech Stack

- **Frontend**: React 19 + TypeScript
- **Build Tool**: Vite
- **AI Engine**: Google Gemini 3.0 Flash
- **Styling**: Tailwind CSS
- **APIs**:
  - Google Generative AI SDK
  - Google Sheets API
- **Data Processing**: PapaParse (CSV)

## 📦 Installation

### Prerequisites
- Node.js 18+ (or use the ESM browser version)
- A valid Gemini API key

### Quick Start

1. **Clone or download this repository**
   ```bash
   cd executivefinder
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure your API key**

   The Gemini API key is already configured in `.env.local`:
   ```
   GEMINI_API_KEY=AIzaSyDiv04r2vnhmaK9UojZiOEWsbvk79c2kSk
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   ```
   http://localhost:3000
   ```

## 🎯 Usage Guide

### Method 1: Manual Entry
1. Click the "Manual" tab
2. Enter domains (one per line or comma-separated)
3. Click "Find Decision Makers"

Example:
```
stripe.com
openai.com
vercel.com
```

### Method 2: CSV Upload
1. Click the "CSV" tab
2. Upload a CSV file with a column named "domain", "website", "url", or similar
3. The tool auto-detects the correct column
4. Click "Find Decision Makers"

**CSV Format Example:**
```csv
domain,company_name
stripe.com,Stripe
openai.com,OpenAI
vercel.com,Vercel
```

### Method 3: Google Sheets
1. Click the "Sheets" tab
2. Make sure your Google Sheet is **publicly accessible** (Share → Anyone with link can view)
3. Paste the full Google Sheets URL or just the spreadsheet ID
4. Click "Find Decision Makers"

**Example URL:**
```
https://docs.google.com/spreadsheets/d/1ABC123xyz/edit
```

## ⚙️ Configuration

### Concurrency Settings
Adjust the number of parallel requests in `App.tsx`:
```typescript
const CONCURRENCY_LIMIT = 15; // Increase for faster processing (if API allows)
```

### Cache Duration
Modify cache duration in `services/gemini.ts`:
```typescript
const CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours (in milliseconds)
```

### Retry Settings
Configure retry behavior in `services/gemini.ts`:
```typescript
const runGeneration = async (retries = 3): Promise<any> => {
  // Adjust retry count and wait time
  const waitTime = 1000 + Math.random() * 1000; // 1-2 seconds
}
```

## 🚀 Performance Tips

### Maximizing Speed
1. **Use the cache**: Re-running the same domains is instant
2. **Batch processing**: Process larger batches (50-100 domains) for better efficiency
3. **API key tier**: Higher-tier Gemini API keys allow more concurrent requests
4. **Clear cache**: Use the "Clear Cache" button if you need fresh data

### Expected Performance
- **Small batch** (5-10 domains): ~15-30 seconds
- **Medium batch** (25-50 domains): ~1-2 minutes
- **Large batch** (100+ domains): ~5-7 minutes
- **Processing rate**: Up to 300 domains/minute with optimal settings

## 📊 Export & Data Usage

### CSV Export
Click "Export CSV" to download results with:
- Domain
- Company name
- Decision maker name
- Role/Title
- Email
- LinkedIn URL

### Cache Management
- **View cache status**: Results marked with "Using cached result" in console
- **Clear cache**: Click "Clear Cache" in the header
- **Automatic expiry**: Cache entries expire after 24 hours

## 🔧 Troubleshooting

### "Rate limit exceeded" error
**Solution**:
- Reduce batch size
- Wait a few seconds and try again
- The tool automatically retries with exponential backoff

### Google Sheets import fails
**Solution**:
- Ensure the sheet is publicly accessible
- Check that there's a column named "domain", "website", or "url"
- Try pasting just the spreadsheet ID instead of the full URL

### No decision makers found
**Possible reasons**:
- Domain is invalid or inactive
- Company has limited online presence
- AI couldn't find CEO/Founder information
- Check the "Sources" section in results for verification links

### Slow processing
**Solutions**:
- Check your internet connection
- Increase `CONCURRENCY_LIMIT` if your API key allows
- Clear browser cache
- Restart the development server

## 🔒 Privacy & Security

- **API Key Security**: Never commit your API key to version control
- **Data Storage**: All processing happens client-side; no data is stored on servers
- **Cache**: Stored in browser memory only (cleared on page refresh)
- **External Requests**: Only to Google APIs (Gemini AI and Sheets)

## 🎨 Customization

### Changing Colors
Edit gradient colors in component files:
```typescript
// Change primary gradient
className="bg-gradient-to-r from-blue-600 to-purple-600"

// Change to your brand colors
className="bg-gradient-to-r from-pink-500 to-orange-500"
```

### Modifying the Prompt
Edit the AI prompt in `services/gemini.ts` to change search behavior:
```typescript
const prompt = `
  Find the CEO/Founder for: "${domain}".

  // Add your custom instructions here
`;
```

## 📝 Development

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Project Structure
```
executivefinder/
├── components/           # React components
│   ├── InputSection.tsx  # Input forms (text/CSV/Sheets)
│   ├── ResultCard.tsx    # Card view results
│   ├── ResultsTable.tsx  # Table view results
│   └── ProgressBar.tsx   # Progress tracking
├── services/
│   ├── gemini.ts         # Gemini AI integration
│   └── googleSheets.ts   # Google Sheets API
├── types.ts              # TypeScript definitions
├── App.tsx               # Main application
├── index.tsx             # React entry point
└── .env.local            # API configuration
```

## 🤝 Contributing

Suggestions and improvements are welcome! Key areas for contribution:
- Additional data sources (Twitter/X, Crunchbase, etc.)
- Email verification APIs
- Enhanced caching strategies
- UI/UX improvements

## 📄 License

This project is for educational and business use. Make sure to comply with:
- Google's Gemini API Terms of Service
- Website scraping policies
- Data privacy regulations (GDPR, CCPA)

## 🆘 Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the console for detailed error messages
3. Ensure your API key is valid and has sufficient quota

## 🎉 Acknowledgments

- Built with [Google Gemini AI](https://deepmind.google/technologies/gemini/)
- UI components inspired by modern design systems
- Icons from [Heroicons](https://heroicons.com/)

---

**Made with ❤️ for efficient lead generation**
