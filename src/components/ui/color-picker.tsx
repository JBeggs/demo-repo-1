'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  presets?: string[];
  disabled?: boolean;
}

const DEFAULT_PRESETS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#8B5CF6', // violet
  '#F59E0B', // amber
  '#EF4444', // red
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#84CC16', // lime
  '#F97316', // orange
  '#6366F1', // indigo
  '#14B8A6', // teal
  '#000000', // black
];

export function ColorPicker({
  value,
  onChange,
  label,
  presets = DEFAULT_PRESETS,
  disabled,
}: ColorPickerProps) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="w-full">
      {label && <label className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">{label}</label>}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setShowPicker(!showPicker)}
          className={cn(
            'flex w-full items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500',
            disabled ? 'cursor-not-allowed bg-[var(--accent-soft)] opacity-70' : 'hover:bg-[var(--accent-soft)]'
          )}
        >
          <div
            className="h-6 w-6 rounded-md border border-[var(--border)]"
            style={{ backgroundColor: value }}
          />
          <span className="flex-1 font-mono text-[var(--foreground)]">{value}</span>
        </button>

        {showPicker && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowPicker(false)} />
            <div className="absolute left-0 top-full z-20 mt-2 w-64 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg">
              <div className="mb-3 grid grid-cols-6 gap-2">
                {presets.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      onChange(color);
                      setShowPicker(false);
                    }}
                    className={cn(
                      'h-8 w-8 rounded-md border-2 transition-transform hover:scale-110',
                      value === color ? 'border-[var(--foreground)]' : 'border-transparent'
                    )}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded border-0"
                />
                <input
                  type="text"
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder="#000000"
                  className="flex-1 rounded-md border border-[var(--border)] px-2 py-1 text-sm font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
