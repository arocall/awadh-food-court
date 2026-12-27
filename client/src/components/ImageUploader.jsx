import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';

export default function ImageUploader({
  label = 'Photo',
  existingUrl = '',
  file = null,
  onFileSelect,
  onRemoveExisting,
  hint = 'JPG, PNG, WebP or AVIF • Max 5 MB',
  aspectClass = 'aspect-[16/10]',
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(existingUrl || '');
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    setRemoved(false);
  }, [existingUrl]);

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      setRemoved(false);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setPreviewUrl(removed ? '' : existingUrl || '');
    return undefined;
  }, [file, existingUrl, removed]);

  const handleChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      alert('Please choose an image smaller than 5 MB.');
      e.target.value = '';
      return;
    }
    setRemoved(false);
    onFileSelect(selected);
  };

  const handleClear = () => {
    if (inputRef.current) inputRef.current.value = '';
    if (file) {
      onFileSelect(null);
    } else if (existingUrl) {
      setRemoved(true);
      onRemoveExisting?.(true);
    }
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </label>

      {previewUrl ? (
        <div className="overflow-hidden rounded-xl border border-royal-border bg-[#0c1627]">
          <div className={`${aspectClass} w-full overflow-hidden`}>
            <img
              src={previewUrl}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-royal-border bg-[#152238] px-3 py-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-royal-gold-light hover:underline"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Replace photo
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-royal-gold/45 bg-royal-parchment/50 px-4 py-6 text-center transition hover:border-royal-gold hover:bg-royal-parchment"
        >
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-royal-gold/15 text-royal-gold-light">
            <ImagePlus className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-100">Click to upload image</p>
          <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleChange}
        className="hidden"
      />
    </div>
  );
}
