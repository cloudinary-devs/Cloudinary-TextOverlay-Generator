/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string;
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Minimal typing for the Cloudinary Upload Widget loaded from upload-widget.cloudinary.com. */
interface CloudinaryUploadResult {
  event: string;
  info: { public_id: string; [key: string]: unknown };
}

interface CloudinaryUploadWidget {
  open: () => void;
  close: () => void;
  destroy: () => Promise<void>;
}

interface Window {
  cloudinary?: {
    createUploadWidget: (
      options: Record<string, unknown>,
      callback: (error: unknown, result: CloudinaryUploadResult) => void,
    ) => CloudinaryUploadWidget;
  };
}
