'use client';
import { useCallback, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';

interface Props {
  label: string;
  value: File | null;
  preview: string | null;
  onChange: (file: File | null) => void;
}

export default function ImageSlot({ label, value, preview, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);

  const handleFile = useCallback((f: File | null) => {
    if (!f) return onChange(null);
    if (!f.type.startsWith('image/')) return;
    onChange(f);
  }, [onChange]);

  const onPaste = useCallback((e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'));
    if (item) handleFile(item.getAsFile());
  }, [handleFile]);

  const localPreview = value ? URL.createObjectURL(value) : preview;

  return (
    <div
      ref={ref}
      tabIndex={0}
      onPaste={onPaste}
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0] ?? null); }}
      className={`relative aspect-video rounded-xl border-2 border-dashed ${drag ? 'border-accent' : 'border-border'} bg-[#0f0f11] flex items-center justify-center overflow-hidden outline-none focus:border-accent`}
    >
      {localPreview ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={localPreview} alt={label} className="w-full h-full object-cover" />
          <button type="button" onClick={() => onChange(null)} className="absolute top-2 right-2 rounded-full bg-black/70 p-1">
            <X size={14} />
          </button>
        </>
      ) : (
        <label className="w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer text-muted text-xs">
          <Upload size={18} />
          <span className="font-mono">{label}</span>
          <span className="text-[10px]">click · drag · paste</span>
          <input type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0] ?? null)} />
        </label>
      )}
      <div className="absolute top-2 left-2 text-[10px] font-mono bg-black/60 px-2 py-0.5 rounded">{label}</div>
    </div>
  );
}
