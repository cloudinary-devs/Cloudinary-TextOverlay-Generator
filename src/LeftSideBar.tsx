import type { ReactNode } from 'react';
import type { UpdateSettings } from './App';
import CloudinaryUploadWidget from './CloudinaryUploadWidget';
import {
  FONT_FAMILIES,
  MAX_TEXT_LENGTH,
  TEXT_ALIGNMENTS,
  type OverlaySettings,
  type TextAlignment,
} from './lib/textOverlay';

interface LeftSideBarProps {
  settings: OverlaySettings;
  updateSettings: UpdateSettings;
  onUpload: (publicId: string) => void;
}

const inputClass = 'w-full border border-gray-300 rounded px-2 py-1';

/** Number inputs report '' while being edited; keep that as NaN and let the builder clamp it. */
const num = (value: string) => (value === '' ? Number.NaN : Number(value));
const shown = (value: number) => (Number.isNaN(value) ? '' : value);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block mb-3 text-sm font-medium">
      <span className="block mb-1">{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        className={inputClass}
        value={shown(value)}
        min={min}
        max={max}
        onChange={(e) => onChange(num(e.target.value))}
      />
    </Field>
  );
}

function LeftSideBar({ settings, updateSettings, onUpload }: LeftSideBarProps) {
  const { stroke, shadow } = settings;

  return (
    <aside className="w-80 shrink-0 p-5 border-r border-gray-300 overflow-y-auto h-screen">
      <h1 className="text-xl font-bold mb-4">Text Behind Image</h1>

      <div className="mb-5">
        <CloudinaryUploadWidget onUpload={onUpload} />
      </div>

      <Field label="Text (Enter for a new line)">
        <textarea
          className={inputClass}
          rows={3}
          maxLength={MAX_TEXT_LENGTH}
          value={settings.text}
          onChange={(e) => updateSettings({ text: e.target.value })}
        />
      </Field>

      <Field label="Font family">
        <select
          className={inputClass}
          value={settings.fontFamily}
          onChange={(e) => updateSettings({ fontFamily: e.target.value })}
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Font size (px)" value={settings.fontSize} min={8} max={1000}
          onChange={(fontSize) => updateSettings({ fontSize })} />
        <Field label="Color">
          <input type="color" className="w-full h-8" value={settings.color}
            onChange={(e) => updateSettings({ color: e.target.value })} />
        </Field>
        <NumberField label="X position (px)" value={settings.x}
          onChange={(x) => updateSettings({ x })} />
        <NumberField label="Y position (px)" value={settings.y}
          onChange={(y) => updateSettings({ y })} />
        <NumberField label="Line spacing (px)" value={settings.lineSpacing} min={-200} max={500}
          onChange={(lineSpacing) => updateSettings({ lineSpacing })} />
        <NumberField label="Wrap width (0 = off)" value={settings.wrapWidth} min={0}
          onChange={(wrapWidth) => updateSettings({ wrapWidth })} />
      </div>

      <div className="flex gap-3 mb-3 items-end">
        <Field label="Alignment">
          <select
            className={inputClass}
            value={settings.alignment}
            onChange={(e) => updateSettings({ alignment: e.target.value as TextAlignment })}
          >
            {TEXT_ALIGNMENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm font-medium mb-4">
          <input type="checkbox" checked={settings.bold}
            onChange={(e) => updateSettings({ bold: e.target.checked })} />
          Bold
        </label>
      </div>

      <fieldset className="border border-gray-200 rounded p-3 mb-3">
        <legend className="text-sm font-semibold px-1">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={stroke.enabled}
              onChange={(e) => updateSettings({ stroke: { ...stroke, enabled: e.target.checked } })} />
            Stroke (outline)
          </label>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Width (px)" value={stroke.width} min={1} max={50}
            onChange={(width) => updateSettings({ stroke: { ...stroke, width } })} />
          <Field label="Color">
            <input type="color" className="w-full h-8" value={stroke.color}
              onChange={(e) => updateSettings({ stroke: { ...stroke, color: e.target.value } })} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="border border-gray-200 rounded p-3 mb-3">
        <legend className="text-sm font-semibold px-1">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={shadow.enabled}
              onChange={(e) => updateSettings({ shadow: { ...shadow, enabled: e.target.checked } })} />
            Drop shadow
          </label>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Strength (0–100)" value={shadow.strength} min={0} max={100}
            onChange={(strength) => updateSettings({ shadow: { ...shadow, strength } })} />
          <Field label="Color">
            <input type="color" className="w-full h-8" value={shadow.color}
              onChange={(e) => updateSettings({ shadow: { ...shadow, color: e.target.value } })} />
          </Field>
          <NumberField label="Offset X" value={shadow.x} min={-200} max={200}
            onChange={(x) => updateSettings({ shadow: { ...shadow, x } })} />
          <NumberField label="Offset Y" value={shadow.y} min={-200} max={200}
            onChange={(y) => updateSettings({ shadow: { ...shadow, y } })} />
        </div>
      </fieldset>
    </aside>
  );
}

export default LeftSideBar;
