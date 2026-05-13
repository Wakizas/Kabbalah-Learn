# Task 5: API Routes - Complete Backend Implementation

## Agent: API Routes Agent
## Status: COMPLETED
## Date: 2025-05-13

### Summary
Created all 17 API route handlers for the Kabbalah learning platform, along with a shared helper library and database schema extension.

### What was done:

#### 1. Database Schema Extension
- Added `TreeInteraction` model to Prisma schema for tracking 3D tree sephirah clicks
- Fields: id, userId, sephirah, createdAt
- Unique constraint on [userId, sephirah] to prevent duplicates
- Added `treeInteractions` relation to User model
- Ran `db:push` to sync schema

#### 2. Shared Helper Library (`src/lib/helpers.ts`)
- `DEMO_USER_EMAIL` constant ('demo@kabbalah.fr')
- `calculateLevel(points)` function: Novice (0-199), Disciple (200-499), Initié (500-999), Sage (1000+)
- `LEVEL_THRESHOLDS` array for level info
- `getOrCreateDemoUser()` - finds or creates the demo user
- `updateUserLevel(userId)` - updates user level based on points
- `addPointsAndCheckBadges(userId, points, reason, referenceId?)` - adds points, creates history entry, updates level, checks "Sage" badge

#### 3. API Routes Created

| Route | Method | Description | Status |
|-------|--------|-------------|--------|
| `/api/seed` | POST | Seeds database from JSON files, creates demo user, awards "Premier pas" badge | ✅ Tested |
| `/api/user` | GET | Gets demo user info with stats, badges, recent points history | ✅ Tested |
| `/api/chapters` | GET | Gets all chapters ordered by `order` with children and quiz counts | ✅ Tested |
| `/api/chapters/[id]` | GET | Gets single chapter with quizzes, children, and parent | ✅ Tested |
| `/api/progress` | GET | Gets all UserProgress for demo user with chapter info | ✅ Tested |
| `/api/progress` | POST | Creates/updates progress, awards +10 points for first read, checks badges | ✅ Tested |
| `/api/quiz/submit` | POST | Submits quiz answers, calculates score, awards +20 points if first pass, checks badges | ✅ Tested |
| `/api/badges` | GET | Gets all badges with earned status for demo user | ✅ Tested |
| `/api/badges/award` | POST | Awards a specific badge to demo user | ✅ Tested |
| `/api/challenges` | GET | Gets 3 rotating daily challenges with user progress | ✅ Tested |
| `/api/challenges/claim` | POST | Claims challenge reward, adds challenge points | ✅ Tested |
| `/api/flashcards` | GET | Gets all flashcards with user's known/unknown status | ✅ Tested |
| `/api/flashcards/update` | POST | Updates flashcard known status, checks "Mémoire d'éléphant" badge | ✅ Tested |
| `/api/notes` | POST | Saves note for chapter, awards +5 points once per day | ✅ Tested |
| `/api/admin/quizzes` | POST/PUT/DELETE | Admin CRUD for quizzes (requires isAdmin) | ✅ Tested |
| `/api/tree-interaction` | POST | Tracks sephirah clicks, checks "Artiste de l'Arbre" badge | ✅ Tested |
| `/api/level` | GET | Gets level thresholds and current user level info | ✅ Tested |

#### 4. Badge Logic Implemented
- **Premier pas**: Awarded on seed (first login)
- **Lecteur assidu**: 5+ chapters read (checked in progress POST)
- **Dévoreur de livres**: All chapters read (checked in progress POST)
- **Kabbaliste en herbe**: First quiz passed (checked in quiz/submit)
- **Maître des séphiroth**: All quizzes passed (checked in quiz/submit)
- **Artiste de l'Arbre**: All 10 sephiroth clicked (checked in tree-interaction)
- **Sage**: 1000+ points (checked in addPointsAndCheckBadges)
- **Mémoire d'éléphant**: 50+ flashcards reviewed (checked in flashcards/update)

#### 5. Points System
- Read a chapter: +10 points
- Pass a quiz: +20 points
- Save a note: +5 points (once per day)
- Challenge rewards: variable (10-150 points based on challenge)

#### 6. Key Design Decisions
- Used `readFileSync` in seed route instead of HTTP fetch for reliability
- Used upsert patterns in seed to be idempotent
- Challenges rotate based on day of year for daily variety
- Quiz answers stored as individual UserQuizAnswer records for analytics
- Notes points limited to once per day to prevent abuse
- Demo user created with isAdmin=true for admin API testing

### Files Created:
- `src/lib/helpers.ts`
- `src/app/api/seed/route.ts`
- `src/app/api/user/route.ts`
- `src/app/api/chapters/route.ts`
- `src/app/api/chapters/[id]/route.ts`
- `src/app/api/progress/route.ts`
- `src/app/api/quiz/submit/route.ts`
- `src/app/api/badges/route.ts`
- `src/app/api/badges/award/route.ts`
- `src/app/api/challenges/route.ts`
- `src/app/api/challenges/claim/route.ts`
- `src/app/api/flashcards/route.ts`
- `src/app/api/flashcards/update/route.ts`
- `src/app/api/notes/route.ts`
- `src/app/api/admin/quizzes/route.ts`
- `src/app/api/tree-interaction/route.ts`
- `src/app/api/level/route.ts`

### Files Modified:
- `prisma/schema.prisma` (added TreeInteraction model + User relation)

### Test Results:
All 17 API endpoints tested successfully via curl with proper responses:
- Seed: ✅ Returns stats (20 chapters, 62 quizzes, 35 flashcards, 12 badges, 13 challenges)
- User: ✅ Returns user data with stats, badges, points history
- Chapters: ✅ Returns ordered list with children and quiz counts
- Chapter by ID: ✅ Returns chapter with quizzes
- Progress POST: ✅ Awards points on first read, creates/updates progress
- Quiz submit: ✅ Calculates score, awards points on first pass, badge logic works
- Badges: ✅ Returns all badges with earned status
- Badge award: ✅ Awards specific badge
- Challenges: ✅ Returns 3 daily challenges with status
- Challenge claim: ✅ Awards points, marks as claimed
- Flashcards: ✅ Returns all with known status
- Flashcard update: ✅ Updates status
- Notes: ✅ Saves note, awards points once per day
- Admin quizzes: ✅ POST/PUT/DELETE all work with admin check
- Tree interaction: ✅ Tracks clicks, checks all-sephiroth badge
- Level: ✅ Returns current level and thresholds
