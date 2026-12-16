import { Cloudinary, Transformation } from '@cloudinary/url-gen';
import type { CloudinaryImage } from '@cloudinary/url-gen';
import { backgroundRemoval } from '@cloudinary/url-gen/actions/effect';
import { source } from '@cloudinary/url-gen/actions/overlay';
import { image } from '@cloudinary/url-gen/qualifiers/source';
import { limitFit } from '@cloudinary/url-gen/actions/resize';
import { format, quality } from '@cloudinary/url-gen/actions/delivery';
import { auto as autoFormat, jpg } from '@cloudinary/url-gen/qualifiers/format';
import { auto as autoQuality } from '@cloudinary/url-gen/qualifiers/quality';
import { attachment } from '@cloudinary/url-gen/qualifiers/flag';
import { buildTextLayer, type OverlaySettings } from './textOverlay';

export const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '';
export const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '';
export const isConfigured = Boolean(cloudName && uploadPreset);

export const cld = new Cloudinary({ cloud: { cloudName } });

/** Longest edge of the live preview. Keeps each re-render small and fast. */
export const PREVIEW_MAX_WIDTH = 1200;

/**
 * base image -> text layer -> the same image with its background removed on top,
 * so the text appears to sit behind the subject.
 *
 * The cut-out is an internal image layer (`l_<public_id>/e_background_removal`)
 * rather than a `fetch` of a second derived URL: one request instead of two, no
 * fetch delivery type to enable, and Cloudinary reuses the stored
 * background-removal result for every text change.
 */
function composite(publicId: string, settings: OverlaySettings): CloudinaryImage {
  const img = cld.image(publicId);
  const textLayer = buildTextLayer(settings);
  if (!textLayer) return img;

  return img
    .addTransformation(textLayer)
    .overlay(
      source(
        image(publicId).transformation(
          new Transformation().effect(backgroundRemoval().fineEdges()),
        ),
      ),
    );
}

/** Downscaled, f_auto/q_auto image for the real-time preview. */
export function buildPreviewImage(publicId: string, settings: OverlaySettings): CloudinaryImage {
  return composite(publicId, settings)
    .resize(limitFit().width(PREVIEW_MAX_WIDTH))
    .delivery(format(autoFormat()))
    .delivery(quality(autoQuality()));
}

/** Full-resolution JPEG served as a file download (`fl_attachment`). */
export function buildDownloadUrl(publicId: string, settings: OverlaySettings): string {
  return composite(publicId, settings)
    .delivery(format(jpg()))
    .delivery(quality(autoQuality()))
    .addFlag(attachment('text-overlay'))
    .toURL();
}
