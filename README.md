# Cloudinary Text Overlay Generator

Cloudinary Text Overlay Generator is a React 19 + Vite app that places styled, multi-line text *behind* the subject of an uploaded photo by combining Cloudinary `l_text` text layers (with `bo_` stroke, `e_shadow` drop shadow and `c_fit` wrapping) with `e_background_removal`, uploaded through the Cloudinary Upload Widget and delivered with `f_auto` and `q_auto`.

## Cloudinary features used

- **Upload Widget** (`createUploadWidget`): uploads the photo from the browser and returns its `public_id`
- `upload_preset` (unsigned): lets the browser upload without exposing an API secret
- `l_text`: renders the user's text as an image layer, with font family, size, `bold`, alignment and `line_spacing` set in the layer's style segment
- `co_rgb:<hex>`: sets the text color, the stroke color and the shadow color
- `stroke` + `bo_<width>px_solid_<color>`: draws an outline around each glyph
- `e_shadow:<strength>,x_<n>,y_<n>`: adds a drop shadow to the text layer only
- `c_fit,w_<px>`: wraps long text at a fixed width, alongside explicit line breaks (`%0A`)
- `fl_layer_apply,g_north_west,x_<n>,y_<n>`: positions the text layer from the top-left corner
- `fl_no_overflow`: stops text near the edge from enlarging the canvas, so the layers stay aligned
- `l_<public_id>`: re-uses the uploaded image as an internal image layer on top of the text
- `e_background_removal:fineedges_y`: cuts the subject out of that top layer so the text shows through behind it
- `c_limit,w_1200`: downsizes the live preview so each re-render is small and fast
- `f_auto`: automatically serves WebP or AVIF based on the visitor's browser
- `q_auto`: picks the lowest file size that keeps visual quality
- `f_jpg` + `fl_attachment`: the **Download full size** button returns a full-resolution JPEG as a file download
- **`@cloudinary/url-gen`** and **`@cloudinary/react`** (`AdvancedImage`): build and render the transformation URLs

## Use cases

- Building a "text behind subject" effect for social posts, YouTube thumbnails, posters or hero banners without opening a desktop editor.
- Adding a self-serve marketing tool where non-designers type a headline and get an on-brand, downloadable image on the fly.
- Learning how to chain Cloudinary layers, effects and AI background removal in a single delivery URL from a React front end.

## Requirements

- Node.js 22.12 or later (Node.js 24 LTS recommended; an `.nvmrc` is included)
- npm 10 or later
- A free Cloudinary account: https://cloudinary.com/users/register_free

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | Yes | Your product environment's cloud name, shown on the Cloudinary Console dashboard. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Yes | The name of the **unsigned** upload preset created in step 3 below. |

Both values are public: they are compiled into the browser bundle. Never put your Cloudinary API secret in a `VITE_` variable.

## Setup

1. Clone the repository and enter the folder:

   ```bash
   git clone https://github.com/cloudinary-devs/Cloudinary-TextOverlay-Generator.git
   cd Cloudinary-TextOverlay-Generator
   ```

2. Use the pinned Node.js version and install dependencies:

   ```bash
   nvm use        # optional, reads .nvmrc (Node 24)
   npm install
   ```

3. Create an unsigned upload preset in Cloudinary:
   1. Sign in to the Cloudinary Console.
   2. Open **Settings** (gear icon), then **Upload**, then **Upload presets**.
   3. Click **Add upload preset**.
   4. Set **Upload preset name** to `text-overlay-unsigned` (or any name; you will copy it into `.env`).
   5. Set **Signing mode** to **Unsigned**.
   6. Under **Asset folder** you may optionally enter a folder such as `text-overlay`.
   7. Leave **Use filename or externally defined public ID** off and **Unique filename** on, so two uploads with the same file name never overwrite each other.
   8. Click **Save**.

4. Create your environment file and fill in both values:

   ```bash
   cp .env.example .env
   ```

   ```dotenv
   VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
   VITE_CLOUDINARY_UPLOAD_PRESET=text-overlay-unsigned
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open the URL printed in the terminal (by default http://localhost:5173).

6. Click **Upload image**, choose a photo with a clear subject, then type your text. The preview updates about 0.4 seconds after you stop typing. The first render of a new photo takes a few extra seconds while Cloudinary removes its background. After that, text changes re-use the stored cut-out.

## Runtime commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with hot reload. |
| `npm run build` | Type-checks with TypeScript and writes a production build to `dist/`. |
| `npm run preview` | Serves the production build from `dist/` locally. |
| `npm run lint` | Runs ESLint (flat config, React Hooks and React Refresh rules). |
| `npm test` | Runs the Vitest unit tests for text sanitization and layer building. |

## How the transformation is built

For an uploaded asset `my-photo`, the preview URL is assembled in `src/lib/cloudinary.ts` and `src/lib/textOverlay.ts`:

```text
https://res.cloudinary.com/<cloud>/image/upload/
  co_rgb:ffd700,l_text:Lobster_90_bold_center_stroke_line_spacing_-5:<text>,bo_5px_solid_rgb:000000   <- text layer + stroke
  /co_rgb:222222,e_shadow:60,x_8,y_8                                                                <- drop shadow on the text only
  /fl_layer_apply,fl_no_overflow,g_north_west,x_60,y_60                                             <- position it
  /l_my-photo/e_background_removal:fineedges_y/fl_layer_apply                                       <- subject cut-out on top
  /c_limit,w_1200/f_auto/q_auto                                                                     <- fast preview delivery
  /my-photo
```

### Text safety and encoding

User text is never placed in the URL as typed. `sanitizeOverlayText()`:

- normalizes it to Unicode NFC and converts all line endings to `\n`
- removes control characters, zero-width characters and bidirectional-override characters
- removes unpaired surrogates, which would otherwise make encoding throw
- limits it to 8 lines and 300 characters

`encodeLayerText()` then percent-encodes every reserved character, and the SDK encodes the result a second time. This double encoding is what Cloudinary text layers expect, so characters such as `,` `/` `%` `#` `?` `&` and `:` render literally instead of breaking the URL or adding a transformation. Font names come from an allow-list, colors must be 6-digit hex values, and every number is clamped to a safe range.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/lib/textOverlay.ts` | Sanitizes text and builds the `l_text` layer string (stroke, shadow, wrapping). |
| `src/lib/textOverlay.test.ts` | Unit tests for encoding, sanitization and layer syntax. |
| `src/lib/cloudinary.ts` | Cloudinary configuration plus the preview and download URL builders. |
| `src/CloudinaryUploadWidget.tsx` | Loads the Upload Widget and reports the uploaded `public_id`. |
| `src/LeftSideBar.tsx` | Controls for text, font, color, position, spacing, stroke and shadow. |
| `src/Playground.tsx` | Debounced live preview with loading and retry handling, plus the download link. |

## Troubleshooting

- **"Missing Cloudinary configuration" screen**: `.env` is missing or a variable is empty. Fix the file and restart `npm run dev`; Vite reads `.env` only at startup.
- **Upload fails with "Upload preset not found" or "must be whitelisted for unsigned uploads"**: the preset name in `.env` does not match the Console, or its **Signing mode** is not **Unsigned**.
- **Preview shows "Cloudinary could not render this combination"**: open the browser's Network tab and read the `x-cld-error` response header on the failed image request. Common causes are a font size so large that the text layer exceeds Cloudinary's limits, or a background-removal quota that has run out on your plan.
- **The text is in front of the subject instead of behind it**: background removal works best on photos with one clear foreground subject. Try a different photo or reposition the text so it overlaps the subject.
