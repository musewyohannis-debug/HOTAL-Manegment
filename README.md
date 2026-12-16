# Hotel Digital Menu

A multilingual (English, Amharic, Afaan Oromo) digital hotel restaurant menu application built with React, TypeScript, Vite, Tailwind CSS, Motion, Lucide icons, and Firebase.

## Foundation Architecture (Part 0)

- **Routing**: Uses `HashRouter` from `react-router-dom` so deep links and page refreshes resolve reliably inside the AI Studio preview iframe.
  - `/` — Welcome screen (`aiEnabled: false`)
  - `/menu` — Dish menu (`aiEnabled: true`)
  - `/dish/:id` — Dish choice screen (`aiEnabled: true`)
  - `/dish/:id/ingredients` — Dish ingredients (`aiEnabled: true`)
  - `/dish/:id/benefits` — Dish benefits & nutrition (`aiEnabled: true`)
  - `/admin/*` — Hotel Admin Dashboard
- **Design System**: Light & Night mode via CSS variables (`src/index.css` + `src/config/tokens.ts`), persisted in `localStorage` with device preference fallback. Typography pairs `Fraunces` (display), `Plus Jakarta Sans` + `Noto Sans Ethiopic` (body & Amharic script), and `JetBrains Mono` (tabular nutrition metrics).
- **AI Model Registry**: All Gemini models are declared in `src/config/models.ts` (`gemini-4-hydrogen`, `gemini-3.5-transcribe`, `gemini-3.8-flash-lite-tts`). Server-side Express endpoints (`/api/chat`, `/api/transcribe`, `/api/tts`, `/api/translate`, `/api/translate-batch`) proxy requests so `GEMINI_API_KEY` stays strictly server-side.

## Firestore Data Schema

All localized text uses `L = { en: string; am?: string; om?: string }`. When `am` or `om` is omitted or empty, rendering falls back to `en`.

| Path | Fields |
| --- | --- |
| `settings/branding` | `hotelName` (`L`), `tagline` (`L`), `welcomeMessage` (`L`), `logoUrl`, `welcomeBackgroundUrl`, `regularVisitThreshold` (`number`, default `3`), `showGuestAuth` (`boolean`, default `true`), `defaultCurrency` (`string`, default `"ETB"`) |
| `settings/hotelInfo` | `showOnCustomerSite` (`boolean`), `address` (`L`), `phone`, `email`, `website`, `openingHours` (`L`), `googleMapsUrl`, `socialLinks` (`facebook`, `instagram`, `tiktok`, `telegram`, `whatsapp`), `customLinks` (`{ id, label (L), url }[]`), `footerText` (`L`), `gallery` (`{ id, photoUrl, caption (L), order }[]`) |
| `settings/uiText` | `entries`: map of `key -> L` overriding `src/config/defaultUiText.ts` |
| `settings/media` | `choiceIngredientsImageUrl`, `choiceBenefitsImageUrl` |
| `settings/ai` | `enabled` (`boolean`), `assistantName` (`L`), `greeting` (`L`), `extraInstructions` (`string`), `allowVoiceInput` (`boolean`), `allowSpokenReplies` (`boolean`), `defaultLanguage` (`en` \| `am` \| `om`), `maxMessageLength` (`number`) |
| `settings/dishSuggestions` | `healthAspects` (`L[]`), `avoidConditions` (`L[]`) — editable quick-pick suggestions for dish editors |
| `settings/adminSetup` | `initialized` (`boolean`), `initializedAt` (`number`) — locks one-time First-Admin bootstrap |
| `dishes/{dishId}` | `name` (`L`), `description` (`L`), `photoUrl`, `available` (`boolean`), `order` (`number`), `createdAt`, `updatedAt`, `nutrition { calories, protein, carbs, fat, fiber, servingSize (L) }`, `benefitsSummary` (`L`), `benefitsPhotoUrl`, optional `categoryId`, `price`, `currency`, `showPrice`, `badges` (`"new" \| "chefsPick" \| "fasting" \| "spicy" \| "vegetarian"`), `isTodaysSpecial`, `extraPhotos` (`{ url, caption (L) }[]`), `allergenTags` (`L[]`) |
| `dishes/{dishId}/ingredients/{id}` | `name` (`L`), `description` (`L`), `photoUrl`, `order` (`number`) |
| `dishes/{dishId}/healthAspects/{id}` | `aspect` (`L`), `level` (`1..5`), `explanation` (`L`), `photoUrl`, `order` (`number`) |
| `dishes/{dishId}/avoidWith/{id}` | `condition` (`L`), `reason` (`L`), `photoUrl`, `order` (`number`) |
| `categories/{categoryId}` | `name` (`L`), `description` (`L`, optional), `iconOrEmoji`, `imageUrl` (optional), `order` (`number`), `visible` (`boolean`), `createdAt`, `updatedAt` |
| `users/{uid}` | `displayName`, `email`, `createdAt`, `lastVisitAt`, `visitCount`, `isRegular` |
| `admins/{uid}` | `email`, `displayName`, `addedAt`, `addedBy` |
| `activityLog/{logId}` | `actorUid`, `actorEmail`, `action`, `entityType`, `entityId`, `summary`, `createdAt` |
| `images/{imageId}` | Firestore-only compressed WebP image documents: `data` (base64), `mimeType`, `size` (bytes), `width`, `height`, `path`, `createdAt` |

## Security Rules

Firestore security rules are defined in `firestore.rules` (enforced with public reads for catalog/settings/images, owner-restricted guest visit updates, immutable activity log, read-only `settings/adminSetup`, and admin-only writes).

## Owner & Admin Quick Guide

Open `#/admin` (or `#/admin/help` after signing in) to manage every part of the guest experience. Changes save to Firestore and update open customer screens live without a page refresh.

1. **Add a Dish**: Go to **Dishes -> Add New Dish**. Only the English Dish Name is required. Add optional nutrition macros, ingredients, benefits, health aspects, avoid-with notes, allergens, and extra photos across the editor tabs. New dishes start hidden (`available: false`); toggle **Hidden -> Available** in the dish list when ready.
2. **Add or Delete a Category**: Go to **Categories -> Add Category** to create, reorder (drag-and-drop), or hide sections. Deleting a category that contains dishes prompts you to move them to another category or mark them uncategorized.
3. **Change Hotel Name & Logo**: Go to **Branding & Welcome** to edit hotel name, tagline, welcome message, default currency, regular-guest threshold, logo, and welcome background while previewing all 3 languages and Light/Night modes.
4. **Change Any Photo**: Upload directly in Branding, Hotel Info, Dish Editor, or **Media Library -> Media Slots (Choice Cards)** (`settings/media`). Use **Media Library -> Uploaded Media Library -> Replace** to swap an existing image everywhere it is used (images must be ≤ 5 MB and are converted to WebP automatically).
5. **Edit Any Customer Text**: Go to **Interface Texts** (`settings/uiText`) to search or filter every guest-facing button, heading, empty state, and modal label across English, Amharic (`አማርኛ`), and Afaan Oromo (`Afaan Oromo`).
6. **Translate**: Use the **Translate missing languages** button inside any multilingual field, or open **Data Tools -> Translation Helper** to batch-draft and review all missing Amharic and Afaan Oromo fields across the catalog.
7. **Back Up & Restore**: Go to **Data Tools -> Backup Export (JSON) & Backup Import** to download a JSON backup of settings, categories, and dishes (customer PII is excluded), or validate and import a backup in Merge or Replace mode.
8. **Add Another Admin**: Have the new administrator sign up once on the customer site so their profile exists in `users/{uid}`, then open **Admins**, enter their email, and click **Grant Admin Access**. (First-admin bootstrap locks permanently after the first admin is registered.)

