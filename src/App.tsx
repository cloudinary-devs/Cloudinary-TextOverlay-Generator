import { useState } from 'react';
import LeftSideBar from './LeftSideBar';
import Playground from './Playground';
import { DEFAULT_SETTINGS, type OverlaySettings } from './lib/textOverlay';
import { isConfigured } from './lib/cloudinary';

export type UpdateSettings = (updated: Partial<OverlaySettings>) => void;

function App() {
  const [settings, setSettings] = useState<OverlaySettings>(DEFAULT_SETTINGS);
  const [publicId, setPublicId] = useState<string | null>(null);

  const updateSettings: UpdateSettings = (updated) =>
    setSettings((prev) => ({ ...prev, ...updated }));

  if (!isConfigured) {
    return (
      <main className="p-8 max-w-xl">
        <h1 className="text-xl font-bold mb-2">Missing Cloudinary configuration</h1>
        <p>
          Copy <code>.env.example</code> to <code>.env</code>, set{' '}
          <code>VITE_CLOUDINARY_CLOUD_NAME</code> and <code>VITE_CLOUDINARY_UPLOAD_PRESET</code>,
          then restart <code>npm run dev</code>.
        </p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen">
      <LeftSideBar settings={settings} updateSettings={updateSettings} onUpload={setPublicId} />
      <Playground settings={settings} publicId={publicId} />
    </div>
  );
}

export default App;
