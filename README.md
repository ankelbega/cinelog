# 🎬 CineLog
 
> Your personal movie, series & anime tracker — with social features, AI recommendations, and deep statistics.
 
[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?logo=googlechrome&logoColor=white)](https://my-cinelog-track-hub.base44.app/)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css&logoColor=white)
![Base44](https://img.shields.io/badge/Backend-Base44-000000)
![TMDB](https://img.shields.io/badge/Data-TMDB-01B4E4?logo=themoviedatabase&logoColor=white)
 
---
 
🌐 **Live:** [my-cinelog-track-hub.base44.app](https://my-cinelog-track-hub.base44.app/)
 
---
 
## Features
 
### Core Tracking
- Add movies, TV series, and anime to your personal library
- Status tracking: **Watching / Completed / Plan to Watch / Dropped**
- Decimal ratings from 1.0 to 10.0 (e.g. 7.5, 9.2)
- Episode progress tracking per season (e.g. S02E05)
- Private personal reviews and notes per title
### Custom Lists
- Create unlimited named lists — "WATCHLIST", "Nice Thrillers", "Rewatch someday"
- Add titles to multiple lists simultaneously
- Share any list via a public read-only link
### Personalized Recommendations
- Home page analyzes your top genres and preferences
- Suggests titles using TMDB Discover filtered to your taste
- New users see TMDB trending content
### Social
- Follow other users and browse their profiles
- **Taste Match %** — how similar your taste is to a friend
- Side-by-side profile comparison: common titles, average ratings, top genres
### Statistics Dashboard
- Separate counters for movies, series, and anime
- Total hours watched calculated from runtime data
- Genre distribution, rating distribution, status breakdown charts
- **Decade Heatmap** — visualize which decades and countries you watch from most
### Unique Features
- 🎭 **Cinema Personality** — a shareable card describing your cinematic identity based on your library
- 📺 **Where to Watch** — streaming availability via TMDB Watch Providers
- 🏆 **Yearly Watch Challenge** — set a goal and track progress throughout the year
- 🥇 **Badges System** — unlock achievements like "Cinephile", "Hidden Gem Hunter", "Binge King"
- 👁 **Spoiler-Free Mode** — hides synopsis and reviews for unwatched titles
- ❤️ **Review Likes** — community reviews ranked by likes, with a highlighted "Top Review"
### Design
- Dark / Light mode toggle saved to preferences
- Fully responsive for mobile and desktop
- Cinematic dark mode inspired by Letterboxd and IMDb
---
 
## Tech Stack
 
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TailwindCSS |
| UI Components | shadcn/ui, Radix UI |
| Animations | Framer Motion |
| Charts | Recharts |
| Backend & Auth | Base44 |
| Media Data | TMDB API |
| State Management | TanStack Query |
| Forms | React Hook Form + Zod |
 
---
 
## Getting Started
 
### Prerequisites
- Node.js 18+
- A [Base44](https://base44.com) account with this app configured
- A [TMDB API key](https://www.themoviedb.org/settings/api)
### Installation
 
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/cinelog.git
cd cinelog
 
# Install dependencies
npm install
 
# Create environment file
cp .env.example .env.local
```
 
### Environment Variables
 
Create a `.env.local` file in the root directory:
 
```env
VITE_BASE44_APP_ID=your_base44_app_id
VITE_BASE44_APP_BASE_URL=https://your-app.base44.app
```
 
> TMDB API key is configured as an environment variable inside Base44 dashboard — not in the frontend.
 
### Run Locally
 
```bash
npm run dev
```
 
### Deploy
 
Push to GitHub — Base44 automatically syncs any changes pushed to the connected repository. Then click **Publish** in the Base44 Builder.
 
---
 
## Project Structure
 
```
src/
├── components/
│   ├── media/          # MediaDetailModal, ReviewsSection, WatchProviders, PosterCard
│   ├── profile/        # CinemaPersonality, BadgesSection
│   ├── stats/          # DecadeHeatmap
│   ├── challenge/      # WatchChallengeWidget
│   ├── layout/         # AppLayout
│   └── ui/             # shadcn/ui components
├── pages/
│   ├── Home.jsx        # Recommendations feed
│   ├── Library.jsx     # Personal library
│   ├── Search.jsx      # TMDB search
│   ├── Lists.jsx       # Custom lists
│   ├── Profile.jsx     # User profile
│   ├── Stats.jsx       # Statistics dashboard
│   ├── Social.jsx      # Follow / discover users
│   └── Compare.jsx     # Side-by-side comparison
├── lib/
│   ├── tmdb.js         # TMDB API helpers
│   ├── badges.js       # Badge logic
│   └── AuthContext.jsx # Authentication context
base44/
├── entities/           # Database schema definitions
└── functions/tmdb/     # Backend TMDB function
```
 
---
 
## License
 
MIT — feel free to fork and build on top of it.
 
---
 
*Built with [Base44](https://base44.com) · Data from [TMDB](https://www.themoviedb.org)*