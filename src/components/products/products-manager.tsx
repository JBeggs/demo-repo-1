'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Package,
  Plus,
  Trash2,
  Pencil,
  Upload,
  Download,
  Rows3,
  Loader2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  products,
  categories as categoryApi,
  productImages,
  ApiError,
  getOwnerApiCredentials,
} from '@/lib/api';
import { formatClientApiError } from '@/lib/api-client-error';
import { parseApiFieldErrors } from '@/lib/api-errors';
import {
  parseProductCsv,
  productCsvTemplate,
  type ProductCsvRow,
} from '@/lib/products-csv';
import {
  bulkRowFromCsv,
  emptyBulkProductRow,
  type BulkProductRow,
} from '@/lib/products/bulk-product-row';
import { ProductCategorySelect } from '@/components/products/product-category-select';
import {
  ProductImageGalleryField,
  productGallerySlotsFromUrls,
  type ProductGallerySlot,
} from '@/components/products/product-image-gallery-field';
import {
  MAX_PRODUCT_GALLERY_IMAGES,
  primaryProductListImage,
  productGalleryImageUrls,
} from '@/lib/products/product-gallery-urls';
import type { Category, Product, ProductCreatePayload } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import type { ProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { OwnerSeoProductFields } from '@/components/owner/owner-seo-product-fields';
import { ownerFetch } from '@/lib/owner/owner-fetch';
import type { SiteConfig } from '@/lib/site-config';
import {
  resolveProductSeo,
  type CatalogSeoDefaults,
  type ProductSeoEntry,
} from '@/lib/seo/page-seo';

type TabId = 'quick' | 'list' | 'bulk';

const emptyQuickForm = () => ({
  name: '',
  price: '',
  description: '',
  categoryId: '',
  stockQuantity: '',
  sku: '',
  status: 'active' as 'active' | 'draft',
});

class FieldValidationError extends Error {
  fields: Record<string, string>;
  constructor(fields: Record<string, string>) {
    super('validation');
    this.fields = fields;
  }
}

interface ProductsManagerProps {
  compact?: boolean;
  readOnly?: boolean;
  initialTab?: TabId;
  initialEditProductId?: string;
}

export function ProductsManager({
  compact,
  readOnly,
  initialTab = 'quick',
  initialEditProductId,
}: ProductsManagerProps) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [items, setItems] = useState<Product[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [quick, setQuick] = useState(emptyQuickForm);
  const [quickGallery, setQuickGallery] = useState<ProductGallerySlot[]>([]);
  const [quickErrors, setQuickErrors] = useState<Record<string, string>>({});
  const [quickSaving, setQuickSaving] = useState(false);

  const [editing, setEditing] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState(emptyQuickForm);
  const [editGallery, setEditGallery] = useState<ProductGallerySlot[]>([]);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [editSaving, setEditSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [bulkRows, setBulkRows] = useState<BulkProductRow[]>([
    emptyBulkProductRow(),
    emptyBulkProductRow(),
  ]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState<string | null>(null);
  const [limitSnapshot, setLimitSnapshot] = useState<ProductLimitSnapshot | null>(null);
  const [seoOverlay, setSeoOverlay] = useState<{
    productSeo: Record<string, ProductSeoEntry>;
    catalogSeo: CatalogSeoDefaults;
    businessName: string;
    logoUrl: string;
  }>({ productSeo: {}, catalogSeo: {}, businessName: '', logoUrl: '' });
  const [editSeoOpen, setEditSeoOpen] = useState(false);
  const [editSeoDraft, setEditSeoDraft] = useState<ProductSeoEntry>({});
  const [editSeoSuggesting, setEditSeoSuggesting] = useState(false);
  const [editSeoSuggestError, setEditSeoSuggestError] = useState<string | null>(null);

  const categoryBySlug = useMemo(() => {
    const map = new Map<string, Category>();
    cats.forEach((c) => map.set(c.slug, c));
    return map;
  }, [cats]);

  const loadSeoOverlay = useCallback(async () => {
    try {
      const res = await ownerFetch('/api/owner/seo');
      if (!res.ok) return;
      const data = (await res.json()) as {
        productSeo?: Record<string, ProductSeoEntry>;
        catalogSeo?: CatalogSeoDefaults;
        businessName?: string;
        logoUrl?: string;
      };
      setSeoOverlay({
        productSeo: data.productSeo || {},
        catalogSeo: data.catalogSeo || {},
        businessName: data.businessName || '',
        logoUrl: data.logoUrl || '',
      });
    } catch {
      /* optional overlay */
    }
  }, []);

  useEffect(() => {
    void loadSeoOverlay();
  }, [loadSeoOverlay]);

  const seoPreviewConfig = useMemo(
    () =>
      ({
        name: seoOverlay.businessName || 'Shop',
        logoUrl: seoOverlay.logoUrl,
        catalogSeo: seoOverlay.catalogSeo,
        productSeo: {
          ...seoOverlay.productSeo,
          ...(editing ? { [editing.id]: editSeoDraft } : {}),
        },
        description: seoOverlay.businessName,
        companyId: 'preview',
        companySlug: 'preview',
        brandColor: '#2563EB',
        layout: 'modern',
        configured: true,
        contact: {},
      }) as SiteConfig,
    [editSeoDraft, editing, seoOverlay]
  );

  const loadLimitSnapshot = useCallback(async () => {
    try {
      const { ownerFetch } = await import('@/lib/owner/owner-fetch');
      const { access, companyId } = getOwnerApiCredentials();
      if (!access || !companyId) return;
      const res = await ownerFetch('/api/owner/products');
      if (!res.ok) return;
      const data = (await res.json()) as { snapshot: ProductLimitSnapshot };
      setLimitSnapshot(data.snapshot);
    } catch (err) {
      console.warn('product limit snapshot:', formatClientApiError(err));
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoadingList(true);
    setGlobalError(null);
    try {
      const [productList, categoryList] = await Promise.all([
        products.list(),
        categoryApi.list(),
      ]);
      setItems(productList);
      setCats(categoryList);
      await loadLimitSnapshot();
    } catch (err) {
      setGlobalError(formatClientApiError(err));
    } finally {
      setLoadingList(false);
    }
  }, [loadLimitSnapshot]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-only data fetch
    void loadAll();
  }, [loadAll]);

  const resolveCategoryId = (slugOrId: string): string | null => {
    const trimmed = slugOrId.trim();
    if (!trimmed) return null;
    const bySlug = categoryBySlug.get(trimmed);
    if (bySlug) return bySlug.id;
    const byId = cats.find((c) => c.id === trimmed);
    return byId?.id ?? null;
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    const uploaded = await productImages.upload(file);
    return uploaded.url;
  };

  const resolveGalleryUrls = async (slots: ProductGallerySlot[]): Promise<string[]> => {
    const urls: string[] = [];
    for (const slot of slots) {
      if (urls.length >= MAX_PRODUCT_GALLERY_IMAGES) break;
      if (slot.file) {
        urls.push(await uploadProductImage(slot.file));
        continue;
      }
      const url = slot.previewUrl.trim();
      if (url && !url.startsWith('blob:')) {
        urls.push(url);
      }
    }
    if (urls.length === 0) {
      throw new FieldValidationError({ image: 'Add at least one product image' });
    }
    return urls;
  };

  const buildPayload = async (
    row: {
      name: string;
      price: string;
      description: string;
      categoryId: string;
      stockQuantity: string;
      sku: string;
      status: 'active' | 'draft';
    },
    gallerySlots: ProductGallerySlot[]
  ): Promise<ProductCreatePayload> => {
    const galleryUrls = await resolveGalleryUrls(gallerySlots);

    const stockRaw = row.stockQuantity.trim();
    const stockQty = stockRaw === '' ? null : Number(stockRaw);
    if (stockRaw !== '' && Number.isNaN(stockQty)) {
      throw new FieldValidationError({ stock_quantity: 'Stock must be a number' });
    }

    return {
      name: row.name.trim(),
      description: row.description.trim() || row.name.trim(),
      price: row.price.trim(),
      category: row.categoryId,
      image: galleryUrls[0],
      images: galleryUrls,
      status: row.status,
      in_stock: stockQty === null ? true : stockQty > 0,
      stock_quantity: stockQty,
      track_inventory: stockQty !== null,
      sku: row.sku.trim() || undefined,
    };
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    setQuickErrors({});
    setQuickSaving(true);
    try {
      if (!quick.categoryId) {
        setQuickErrors({ category: 'Category is required' });
        return;
      }
      const payload = await buildPayload(quick, quickGallery);
      await products.create(payload);
      setQuick(emptyQuickForm());
      setQuickGallery([]);
      await loadAll();
      setTab('list');
    } catch (err) {
      if (err instanceof FieldValidationError) {
        setQuickErrors(err.fields);
        return;
      }
      if (err instanceof ApiError) {
        const data = err.data as { code?: string; error?: string } | undefined;
        if (data?.code === 'product_limit_exceeded') {
          setGlobalError(data.error || err.message);
          await loadLimitSnapshot();
          return;
        }
        setQuickErrors(parseApiFieldErrors(err.data));
        if (Object.keys(parseApiFieldErrors(err.data)).length === 0) {
          setGlobalError(formatClientApiError(err));
        }
        return;
      }
      setGlobalError(formatClientApiError(err));
    } finally {
      setQuickSaving(false);
    }
  };

  const openEdit = (product: Product) => {
    const categoryId =
      typeof product.category === 'string' ? product.category : product.category?.id || '';
    setEditing(product);
    setEditGallery(productGallerySlotsFromUrls(productGalleryImageUrls(product)));
    setEditForm({
      name: product.name,
      price: product.price,
      description: product.description,
      categoryId,
      stockQuantity:
        product.stock_quantity === null || product.stock_quantity === undefined
          ? ''
          : String(product.stock_quantity),
      sku: product.sku || '',
      status: product.status === 'draft' ? 'draft' : 'active',
    });
    setEditErrors({});
    setEditSeoDraft(seoOverlay.productSeo[product.id] || {});
    setEditSeoOpen(false);
    setEditSeoSuggestError(null);
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!initialEditProductId || readOnly || loadingList) return;
    const product = items.find((p) => p.id === initialEditProductId);
    if (product) {
      openEdit(product);
      return;
    }
    if (items.length > 0) {
      setGlobalError(`Product ${initialEditProductId} was not found.`);
    }
  }, [initialEditProductId, items, loadingList, readOnly]);

  const saveEdit = async () => {
    if (!editing || readOnly) return;
    setEditErrors({});
    setEditSaving(true);
    try {
      const payload = await buildPayload(editForm, editGallery);
      await products.update(editing.id, payload);
      await ownerFetch('/api/owner/seo', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productSeo: { [editing.id]: editSeoDraft } }),
      });
      setSeoOverlay((prev) => ({
        ...prev,
        productSeo: { ...prev.productSeo, [editing.id]: editSeoDraft },
      }));
      setEditing(null);
      await loadAll();
    } catch (err) {
      if (err instanceof FieldValidationError) {
        setEditErrors(err.fields);
        return;
      }
      if (err instanceof ApiError) {
        const fields = parseApiFieldErrors(err.data);
        setEditErrors(fields);
        if (Object.keys(fields).length === 0) {
          setGlobalError(formatClientApiError(err));
        }
        return;
      }
      setGlobalError(formatClientApiError(err));
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId || readOnly) return;
    setDeleteLoading(true);
    try {
      await products.delete(deleteId);
      setDeleteId(null);
      await loadAll();
    } catch (err) {
      setGlobalError(formatClientApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const importCsv = async (file: File) => {
    const text = await file.text();
    const rows = parseProductCsv(text);
    if (!Array.isArray(rows)) {
      setBulkResult(rows.message);
      return;
    }
    if (rows.length === 0) {
      setBulkResult('No product rows found in CSV.');
      return;
    }
    setBulkResult('Loading CSV and creating any new categories…');
    const mapped = await ensureCategoriesFromCsv(rows);
    setBulkRows(mapped);
    setBulkResult(`Loaded ${rows.length} rows from CSV. Review and click “Create all”.`);
    setTab('bulk');
  };

  const ensureCategoriesFromCsv = async (sourceRows: ProductCsvRow[]) => {
    let list = [...cats];
    const slugs = [
      ...new Set(
        sourceRows
          .map((r) => r.category_slug?.trim().toLowerCase())
          .filter((s): s is string => Boolean(s))
      ),
    ];
    for (const slug of slugs) {
      if (list.some((c) => c.slug === slug)) continue;
      const title = slug
        .split(/[-_]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      const created = await categoryApi.create({ name: title || slug, slug });
      list = [...list, created];
    }
    setCats(list);
    return sourceRows.map((row) => bulkRowFromCsv(row, list));
  };

  const runBulkCreate = async (rows: BulkProductRow[]) => {
    if (readOnly) return;
    const validRows = rows.filter((r) => r.name.trim());
    if (limitSnapshot && validRows.length > limitSnapshot.remaining) {
      setBulkResult(
        `This import would add ${validRows.length} products, but your plan has ${limitSnapshot.remaining} slot(s) left. Remove some rows or upgrade when ready.`
      );
      return;
    }
    setBulkSaving(true);
    setBulkResult(null);
    let ok = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.name.trim()) continue;
      const categoryId = row.categoryId.trim();
      if (!categoryId) {
        failed += 1;
        errors.push(`Row ${i + 1}: choose a category`);
        continue;
      }
      try {
        const payload: ProductCreatePayload = {
          name: row.name.trim(),
          description: row.description.trim() || row.name.trim(),
          price: row.price.trim() || '0',
          category: categoryId,
          status: row.status === 'draft' ? 'draft' : 'active',
          in_stock: true,
          sku: row.sku.trim() || undefined,
        };
        const stockRaw = row.stock_quantity.trim();
        if (stockRaw) {
          const qty = Number(stockRaw);
          if (!Number.isNaN(qty)) {
            payload.stock_quantity = qty;
            payload.track_inventory = true;
            payload.in_stock = qty > 0;
          }
        }
        await products.create(payload);
        ok += 1;
      } catch (err) {
        failed += 1;
        const msg =
          err instanceof ApiError
            ? Object.values(parseApiFieldErrors(err.data)).join(', ') ||
              formatClientApiError(err)
            : formatClientApiError(err);
        errors.push(`Row ${i + 1} (${row.name}): ${msg}`);
      }
    }

    setBulkResult(
      ok > 0
        ? `Created ${ok} product(s). ${failed > 0 ? `${failed} failed.` : ''}${errors.length ? ` ${errors.slice(0, 3).join(' ')}` : ''}`
        : `Created 0 product(s). ${failed} failed.${errors.length ? ` ${errors.slice(0, 3).join(' ')}` : ''}`
    );
    setBulkSaving(false);
    await loadAll();
    if (ok > 0) setTab('list');
  };

  const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'quick', label: 'Quick add', icon: Plus },
    { id: 'list', label: 'All products', icon: Package },
    { id: 'bulk', label: 'Bulk add', icon: Rows3 },
  ];

  const atLimit = limitSnapshot?.atLimit ?? false;

  return (
    <div className={cn('space-y-4', compact ? '' : 'mx-auto max-w-5xl')}>
      {limitSnapshot && (
        <p
          className={cn(
            'rounded-lg border px-3 py-2 text-sm',
            atLimit
              ? 'border-amber-200/80 bg-amber-50/90 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
          )}
        >
          {limitSnapshot.currentCount} / {limitSnapshot.limit} products on your{' '}
          {limitSnapshot.planLabel} plan.
          {atLimit ? (
            <>
              {' '}
              You can keep editing existing products. To add more, upgrade in{' '}
              <Link href="/settings" className="font-medium text-indigo-600 hover:underline dark:text-indigo-300">
                Settings → Plan
              </Link>{' '}
              when it suits you.
            </>
          ) : null}
        </p>
      )}
      {!compact && (
        <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
                  tab === t.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:bg-[var(--accent-soft)]'
                )}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {compact && (
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:thin]">
          {tabs.map((t) => (
            <Button
              key={t.id}
              type="button"
              size="sm"
              variant={tab === t.id ? 'primary' : 'outline'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
      )}

      {globalError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{globalError}</div>
      )}

      {readOnly && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              View only — you need business owner access to add or edit products. Product page
              SEO titles use templates under{' '}
              <a href="/owner?tab=seo" className="font-medium text-[var(--accent)] underline">
                SEO → Defaults
              </a>{' '}
              (per-product fields are not on the product API yet).
        </div>
      )}

      {tab === 'quick' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick add product</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  name="name"
                  label="Name"
                  value={quick.name}
                  onChange={(e) => setQuick((p) => ({ ...p, name: e.target.value }))}
                  required
                  disabled={readOnly}
                  error={quickErrors.name}
                />
              </div>
              <Input
                label="Price"
                value={quick.price}
                onChange={(e) => setQuick((p) => ({ ...p, price: e.target.value }))}
                placeholder="0.00"
                required
                disabled={readOnly}
                error={quickErrors.price}
              />
              <ProductCategorySelect
                label="Category"
                categories={cats}
                value={quick.categoryId}
                onChange={(id) => setQuick((p) => ({ ...p, categoryId: id }))}
                disabled={readOnly}
                error={quickErrors.category}
                onRefresh={loadAll}
                allowEmpty={false}
                emptyLabel="Select category"
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Description"
                  value={quick.description}
                  onChange={(e) => setQuick((p) => ({ ...p, description: e.target.value }))}
                  rows={3}
                  disabled={readOnly}
                  error={quickErrors.description}
                />
              </div>
              <Input
                label="Stock quantity (optional)"
                value={quick.stockQuantity}
                onChange={(e) => setQuick((p) => ({ ...p, stockQuantity: e.target.value }))}
                disabled={readOnly}
                error={quickErrors.stock_quantity}
              />
              <Input
                label="SKU (optional)"
                value={quick.sku}
                onChange={(e) => setQuick((p) => ({ ...p, sku: e.target.value }))}
                disabled={readOnly}
                error={quickErrors.sku}
              />
              <div className="sm:col-span-2">
                <ProductImageGalleryField
                  slots={quickGallery}
                  onChange={setQuickGallery}
                  disabled={readOnly}
                  error={quickErrors.image}
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={readOnly || atLimit}
                  isLoading={quickSaving}
                  className="w-full sm:w-auto"
                >
                  Add product
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'list' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">Products ({items.length})</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={loadAll}>
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            {loadingList ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" />
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 text-center text-[var(--muted)]">
                <Package className="mx-auto mb-3 h-10 w-10 text-[var(--muted)]" />
                <p>No products yet. Use Quick add to create your first one.</p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {items.map((product) => {
                  const thumb = primaryProductListImage(product);
                  const catLabel =
                    product.category_name ||
                    (typeof product.category === 'object' ? product.category?.name : '');
                  return (
                    <li
                      key={product.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--accent-soft)]">
                          {thumb ? (
                            <AppImage src={thumb} alt="" fill className="object-cover" />
                          ) : (
                            <Package className="m-auto h-6 w-6 text-[var(--muted)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--foreground)]">{product.name}</p>
                          <p className="text-sm text-[var(--muted)]">
                            {formatCurrency(product.price)}
                            {catLabel ? ` · ${catLabel}` : ''}
                            {product.status !== 'active' ? ` · ${product.status}` : ''}
                          </p>
                        </div>
                      </div>
                      {!readOnly && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(product)}
                          >
                            <Pencil className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteId(product.id)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'bulk' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CSV import</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const blob = new Blob([productCsvTemplate()], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'products-template.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Download template
              </Button>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]">
                <Upload className="mr-2 h-4 w-4" />
                Upload CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  disabled={readOnly}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) importCsv(f);
                  }}
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg">Add multiple rows</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={readOnly}
                onClick={() => setBulkRows((r) => [...r, emptyBulkProductRow()])}
              >
                <Plus className="mr-1 h-4 w-4" />
                Row
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {bulkRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid w-full min-w-0 grid-cols-1 gap-2 rounded-lg border border-[var(--border)] p-3 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <Input
                    placeholder="Name"
                    value={row.name}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, name: val } : r))
                      );
                    }}
                  />
                  <Input
                    placeholder="Price"
                    value={row.price}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, price: val } : r))
                      );
                    }}
                  />
                  <ProductCategorySelect
                    categories={cats}
                    value={row.categoryId}
                    onChange={(id) => {
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, categoryId: id } : r))
                      );
                    }}
                    disabled={readOnly}
                    onRefresh={loadAll}
                    compact
                    allowEmpty
                    emptyLabel="No category"
                  />
                  <Input
                    placeholder="Stock"
                    value={row.stock_quantity}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, stock_quantity: val } : r))
                      );
                    }}
                  />
                </div>
              ))}
              <Button
                type="button"
                disabled={readOnly || bulkSaving}
                isLoading={bulkSaving}
                onClick={() => runBulkCreate(bulkRows)}
              >
                Create all
              </Button>
              {bulkResult && <p className="text-sm text-[var(--muted)]">{bulkResult}</p>}
              <p className="text-xs text-[var(--muted)]">
                CSV rows without an image use a placeholder URL until you edit each product and
                upload a real image.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(editing)}
        title="Edit product"
        confirmLabel="Save"
        isLoading={editSaving}
        onConfirm={saveEdit}
        onCancel={() => setEditing(null)}
      >
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Name"
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              error={editErrors.name}
            />
          </div>
          <Input
            label="Price"
            value={editForm.price}
            onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))}
            error={editErrors.price}
          />
          <ProductCategorySelect
            label="Category"
            categories={cats}
            value={editForm.categoryId}
            onChange={(id) => setEditForm((p) => ({ ...p, categoryId: id }))}
            error={editErrors.category}
            onRefresh={loadAll}
            allowEmpty={false}
            emptyLabel="Select category"
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              error={editErrors.description}
            />
          </div>
          <div className="sm:col-span-2">
            <ProductImageGalleryField
              slots={editGallery}
              onChange={setEditGallery}
              error={editErrors.image}
            />
          </div>
          {editing ? (
            <div className="sm:col-span-2 rounded-lg border border-[var(--border)]">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]/30"
                onClick={() => setEditSeoOpen((o) => !o)}
              >
                {editSeoOpen ? (
                  <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
                )}
                SEO
              </button>
              {editSeoOpen ? (
                <div className="border-t border-[var(--border)] px-3 pb-3 pt-2">
                  <OwnerSeoProductFields
                    compact
                    entry={editSeoDraft}
                    imageUrls={productGalleryImageUrls(editing)}
                    previewTitle={
                      editSeoDraft.title?.trim() ||
                      resolveProductSeo(seoPreviewConfig, editing).title
                    }
                    previewDescription={
                      editSeoDraft.description?.trim() ||
                      resolveProductSeo(seoPreviewConfig, editing).description
                    }
                    previewUrl={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/shop/${editing.slug}`
                        : `/shop/${editing.slug}`
                    }
                    onChange={(patch) => setEditSeoDraft((d) => ({ ...d, ...patch }))}
                    suggesting={editSeoSuggesting}
                    suggestError={editSeoSuggestError}
                    onSuggest={() => {
                      void (async () => {
                        setEditSeoSuggestError(null);
                        setEditSeoSuggesting(true);
                        try {
                          const res = await ownerFetch('/api/owner/seo/suggest', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ productId: editing.id }),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error || 'Suggest failed');
                          setEditSeoDraft((d) => ({
                            ...d,
                            title: data.title,
                            description: data.metaDescription,
                          }));
                        } catch (e) {
                          setEditSeoSuggestError(
                            e instanceof Error ? e.message : 'AI suggest failed'
                          );
                        } finally {
                          setEditSeoSuggesting(false);
                        }
                      })();
                    }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete product?"
        description="This archives the product on the backend (soft delete)."
        confirmLabel="Delete"
        isLoading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}