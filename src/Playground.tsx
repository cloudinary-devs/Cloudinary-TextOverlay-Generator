import { useMemo, useState } from 'react';
import { AdvancedImage } from '@cloudinary/react';
import { buildDownloadUrl, buildPreviewImage } from './lib/cloudinary';
import type { OverlaySettings } from './lib/textOverlay';
import { useDebouncedValue } from './useDebouncedValue';

interface PlaygroundProps {
  settings: OverlaySettings;
  publicId: string | null;
}

/** Wait this long after the last edit before requesting a new rendition. */
const PREVIEW_DEBOUNCE_MS = 400;
const MAX_RETRIES = 4;
const RETRY_BASE_MS = 2000;

function Playground({ settings, publicId }: PlaygroundProps) {
  const debounced = useDebouncedValue(settings, PREVIEW_DEBOUNCE_MS);

  const preview = useMemo(
    () => (publicId ? buildPreviewImage(publicId, debounced) : null),
    [publicId, debounced],
  );
  const previewUrl = preview?.toURL() ?? null;
  const downloadUrl = useMemo(
    () => (publicId ? buildDownloadUrl(publicId, debounced) : null),
    [publicId, debounced],
  );

  // Track which URL has finished loading so we can show a status while
  // Cloudinary renders a new transformation. The first background removal on
  // an asset can take several seconds and may answer with an error while it is
  // still processing, so failed loads are retried with backoff.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ url: string; attempts: number } | null>(null);
  const attempts = failure?.url === previewUrl ? failure.attempts : 0;
  const failed = attempts > MAX_RETRIES;
  const rendering = previewUrl !== null && previewUrl !== loadedUrl && !failed;

  const handleError = () => {
    if (!previewUrl) return;
    const next = attempts + 1;
    window.setTimeout(
      () => setFailure({ url: previewUrl, attempts: next }),
      next > MAX_RETRIES ? 0 : RETRY_BASE_MS * next,
    );
  };

  return (
    <main className="flex-1 p-5 flex justify-center items-center flex-col gap-4">
      {preview && previewUrl ? (
        <>
          <div className="relative inline-block">
            <AdvancedImage
              // Bumping the key on a retry remounts the <img> to re-request the same URL;
              // normal edits keep the key, so the old preview stays visible while the new one loads.
              key={`attempt-${attempts}`}
              cldImg={preview}
              alt={`Uploaded image with the text "${settings.text}" placed behind the subject`}
              className="block max-w-full max-h-[80vh] h-auto"
              onLoad={() => setLoadedUrl(previewUrl)}
              onError={handleError}
            />
            {rendering && (
              <span className="absolute top-2 right-2 bg-black/70 text-white text-xs rounded px-2 py-1">
                Rendering…
              </span>
            )}
          </div>
          {failed && (
            <p className="text-red-600 text-sm">
              Cloudinary could not render this combination. Try a different font or smaller values.
            </p>
          )}
          {downloadUrl && (
            <a
              href={downloadUrl}
              className="bg-blue-600 text-white hover:bg-blue-700 h-10 rounded-lg w-52 flex justify-center items-center"
            >
              Download full size
            </a>
          )}
        </>
      ) : (
        <p className="text-gray-500">Upload an image to start.</p>
      )}
    </main>
  );
}

export default Playground;
