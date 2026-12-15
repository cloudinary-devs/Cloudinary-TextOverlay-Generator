import { useEffect, useRef, useState } from 'react';
import { cloudName, uploadPreset } from './lib/cloudinary';

const WIDGET_SCRIPT_ID = 'cloudinary-upload-widget';
const WIDGET_SCRIPT_SRC = 'https://upload-widget.cloudinary.com/latest/global/all.js';

interface Props {
  onUpload: (publicId: string) => void;
}

function CloudinaryUploadWidget({ onUpload }: Props) {
  const [ready, setReady] = useState(() => Boolean(window.cloudinary));
  const widgetRef = useRef<CloudinaryUploadWidget | null>(null);
  // Keep the latest callback without re-creating the widget.
  const onUploadRef = useRef(onUpload);
  useEffect(() => {
    onUploadRef.current = onUpload;
  }, [onUpload]);

  // Load the widget script once.
  useEffect(() => {
    if (ready) return;
    let script = document.getElementById(WIDGET_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = WIDGET_SCRIPT_ID;
      script.src = WIDGET_SCRIPT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
    const onLoad = () => setReady(true);
    script.addEventListener('load', onLoad);
    return () => script.removeEventListener('load', onLoad);
  }, [ready]);

  // Create the widget once the script is available.
  useEffect(() => {
    if (!ready || !window.cloudinary) return;
    const widget = window.cloudinary.createUploadWidget(
      {
        cloudName,
        uploadPreset,
        sources: ['local', 'url', 'camera'],
        multiple: false,
        resourceType: 'image',
        clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic'],
        maxImageFileSize: 20_000_000,
        tags: ['text-overlay'],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload failed', error);
          return;
        }
        // `public_id` is the asset's real identifier (it includes any folder),
        // unlike the original file name.
        if (result?.event === 'success') onUploadRef.current(result.info.public_id);
      },
    );
    widgetRef.current = widget;
    return () => {
      void widget.destroy();
      widgetRef.current = null;
    };
  }, [ready]);

  return (
    <button
      type="button"
      disabled={!ready}
      className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer h-10 rounded-lg w-full"
      onClick={() => widgetRef.current?.open()}
    >
      {ready ? 'Upload image' : 'Loading uploader…'}
    </button>
  );
}

export default CloudinaryUploadWidget;
