'use client';

import { useId, useState } from 'react';
import { categories as categoryApi } from '@/lib/api';
import type { Category } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ProductCategorySelect({
  label,
  categories,
  value,
  onChange,
  disabled,
  error,
  onRefresh,
  allowEmpty = true,
  emptyLabel = 'No category',
  compact,
  id: idProp,
}: {
  label?: string;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  error?: string;
  onRefresh: () => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  compact?: boolean;
  id?: string;
}) {
  const autoId = useId();
  const selectId = idProp || autoId;
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const createCategory = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const cat = await categoryApi.create({ name: newName.trim() });
      await onRefresh();
      onChange(cat.id);
      setNewName('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className={cn(compact ? 'min-w-0' : 'w-full')}>
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-[var(--foreground)]"
        >
          {label}
        </label>
      ) : (
        <label htmlFor={selectId} className="sr-only">
          Category
        </label>
      )}
      <select
        id={selectId}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full min-w-0 rounded-lg border text-sm transition-colors',
          'bg-[var(--surface)] text-[var(--foreground)]',
          'focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-0',
          compact ? 'px-2 py-2' : 'px-3 py-2',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500 dark:border-red-500'
            : 'border-[var(--border)] focus:border-[var(--accent)]'
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${selectId}-error` : undefined}
      >
        {allowEmpty ? <option value="">{emptyLabel}</option> : null}
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${selectId}-error`} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {!disabled && !compact && (
        <div className="mt-2 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-stretch">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category name"
            className={cn(
              'min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-sm',
              'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]',
              'placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]'
            )}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0 self-start sm:self-auto"
            isLoading={creating}
            onClick={createCategory}
          >
            Add
          </Button>
        </div>
      )}
    </div>
  );
}