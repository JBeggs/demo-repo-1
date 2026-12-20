'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Palette,
  Package,
  Truck,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { companies, media, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { ColorPicker } from '@/components/ui/color-picker';
import { FileUpload } from '@/components/ui/file-upload';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/layout/page-header';
import { AppImage } from '@/components/ui/app-image';
import { isCompanySetupComplete } from '@/lib/company-setup';
import {
  buildCompanyUpdatePayload,
  companyToFormFields,
  summarizeCompanyChanges,
  type WizardFormFields,
} from '@/lib/company-patch';
import type { Company } from '@/lib/types';
import { ProductsManager } from '@/components/products/products-manager';
import { PublishPanel } from '@/components/publish/publish-panel';

type WizardStep = {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
};

const steps: WizardStep[] = [
  {
    id: 'company',
    title: 'Company Details',
    description: 'Basic information about your business',
    icon: Building2,
  },
  {
    id: 'branding',
    title: 'Branding',
    description: 'Logo and brand colors',
    icon: Palette,
  },
  {
    id: 'products',
    title: 'Products',
    description: 'Add your first products',
    icon: Package,
  },
  {
    id: 'shipping',
    title: 'Shipping',
    description: 'Configure delivery options',
    icon: Truck,
  },
  {
    id: 'complete',
    title: 'All Done!',
    description: 'Your store is ready',
    icon: CheckCircle,
  },
];

const layouts = [
  { id: 'modern', name: 'Modern', description: 'Clean and minimal design' },
  { id: 'classic', name: 'Classic', description: 'Traditional ecommerce layout' },
  { id: 'minimal', name: 'Minimal', description: 'Focus on products' },
  { id: 'bold', name: 'Bold', description: 'Eye-catching and colorful' },
];

function layoutStorageKey(companyId: string) {
  return `sitebuilder_layout_${companyId}`;
}

type WizardFlowProps = {
  company: Company;
  setCompany: (company: Company) => void;
  canManageCompany: boolean;
};

function WizardFlow({ company, setCompany, canManageCompany }: WizardFlowProps) {
  const router = useRouter();
  const editMode = isCompanySetupComplete(company);
  const readOnly = editMode && !canManageCompany;

  const initialFields = companyToFormFields(company);
  const initialLogoUrl = company.logo_url || company.logo?.file_url || null;

  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingChangeList, setPendingChangeList] = useState<
    { label: string; from: string; to: string }[]
  >([]);

  const [baseline, setBaseline] = useState<WizardFormFields>(initialFields);
  const [formData, setFormData] = useState<WizardFormFields>(initialFields);
  const [storeLayout, setStoreLayout] = useState(() => {
    if (typeof window === 'undefined') return 'modern';
    return localStorage.getItem(layoutStorageKey(company.id)) || 'modern';
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(initialLogoUrl);
  const [baselineLogoLabel, setBaselineLogoLabel] = useState(
    initialLogoUrl ? 'Uploaded logo' : 'No logo'
  );

  const fieldChanges = useMemo(
    () =>
      summarizeCompanyChanges(baseline, formData, {
        logoChanged: Boolean(logoFile),
        logoRemoved,
        logoLabel: baselineLogoLabel,
      }),
    [baseline, formData, logoFile, logoRemoved, baselineLogoLabel]
  );

  const hasUnsavedChanges = fieldChanges.length > 0;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (readOnly) return;
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoSelect = useCallback(
    (file: File) => {
      if (readOnly) return;
      setLogoFile(file);
      setLogoRemoved(false);
      setLogoPreview(URL.createObjectURL(file));
    },
    [readOnly]
  );

  const handleLogoRemove = useCallback(() => {
    if (readOnly) return;
    setLogoFile(null);
    setLogoRemoved(true);
    setLogoPreview(null);
  }, [readOnly]);

  const handleLayoutSelect = (layoutId: string) => {
    if (readOnly) return;
    setStoreLayout(layoutId);
    if (company?.id && typeof window !== 'undefined') {
      localStorage.setItem(layoutStorageKey(company.id), layoutId);
    }
  };

  const persistCompany = async () => {
    if (!company?.id || readOnly) return;

    const logoPatch = logoRemoved
      ? { logo_id: null as string | null }
      : logoFile
        ? { logo_id: (await media.upload(logoFile)).id }
        : undefined;

    const payload = buildCompanyUpdatePayload(baseline, formData, logoPatch);

    if (Object.keys(payload).length === 0) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const updatedCompany = await companies.update(company.id, payload);
      setCompany(updatedCompany);
      const nextBaseline = companyToFormFields(updatedCompany);
      setBaseline(nextBaseline);
      setFormData(nextBaseline);
      const logoUrl = updatedCompany.logo_url || updatedCompany.logo?.file_url || null;
      setLogoPreview(logoUrl);
      setBaselineLogoLabel(logoUrl ? 'Uploaded logo' : 'No logo');
      setLogoFile(null);
      setLogoRemoved(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError(
          'You do not have permission to update this store. Ask the store owner to grant you business owner access in 3pillars.'
        );
      } else {
        setError('Failed to save company details. Please try again.');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const requestSaveWithConfirm = () => {
    if (!hasUnsavedChanges) return;
    setPendingChangeList(fieldChanges);
    setConfirmOpen(true);
  };

  const confirmSave = async () => {
    try {
      await persistCompany();
      setConfirmOpen(false);
    } catch {
      setConfirmOpen(false);
    }
  };

  const nextStep = async () => {
    setError(null);

    try {
      if (!editMode && canManageCompany && (currentStep === 0 || currentStep === 1)) {
        await persistCompany();
      }
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    } catch {
      // Error shown in persistCompany
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const finishWizard = () => {
    router.push('/dashboard');
  };

  const showSaveButton =
    editMode &&
    canManageCompany &&
    (steps[currentStep].id === 'company' || steps[currentStep].id === 'branding');

  const renderStepContent = () => {
    const inputProps = { disabled: readOnly };

    switch (steps[currentStep].id) {
      case 'company':
        return (
          <div className="space-y-6">
            <Input
              name="name"
              label="Company Name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your Business Name"
              required
              {...inputProps}
            />

            <Textarea
              name="description"
              label="Description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Tell customers about your business..."
              rows={3}
              {...inputProps}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                type="email"
                name="email"
                label="Contact Email"
                value={formData.email}
                onChange={handleChange}
                placeholder="contact@example.com"
                {...inputProps}
              />
              <Input
                type="tel"
                name="phone"
                label="Phone Number"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+27 12 345 6789"
                {...inputProps}
              />
            </div>

            <Input
              name="website"
              label="Website (optional)"
              value={formData.website}
              onChange={handleChange}
              placeholder="https://www.example.com"
              {...inputProps}
            />

            <div className="border-t pt-4">
              <h3 className="mb-4 font-medium text-[var(--foreground)]">Business Address</h3>
              <div className="space-y-4">
                <Input
                  name="address_street"
                  label="Street Address"
                  value={formData.address_street}
                  onChange={handleChange}
                  placeholder="123 Main Street"
                  {...inputProps}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    name="address_suburb"
                    label="Suburb"
                    value={formData.address_suburb}
                    onChange={handleChange}
                    placeholder="Sandton"
                    {...inputProps}
                  />
                  <Input
                    name="address_city"
                    label="City"
                    value={formData.address_city}
                    onChange={handleChange}
                    placeholder="Johannesburg"
                    {...inputProps}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    name="address_province"
                    label="Province"
                    value={formData.address_province}
                    onChange={handleChange}
                    placeholder="Gauteng"
                    {...inputProps}
                  />
                  <Input
                    name="address_postal_code"
                    label="Postal Code"
                    value={formData.address_postal_code}
                    onChange={handleChange}
                    placeholder="2196"
                    {...inputProps}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'branding':
        return (
          <div className="space-y-6">
            <FileUpload
              label="Logo"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onFileSelect={handleLogoSelect}
              preview={logoPreview}
              onRemove={handleLogoRemove}
              disabled={readOnly}
            />

            <ColorPicker
              label="Brand Color"
              value={formData.brand_color}
              onChange={(color) =>
                !readOnly && setFormData((prev) => ({ ...prev, brand_color: color }))
              }
              disabled={readOnly}
            />

            <div>
              <label className="mb-3 block text-sm font-medium text-[var(--foreground)]">
                Store Layout
                <span className="ml-2 text-xs font-normal text-[var(--muted)]">(saved on this device only)</span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {layouts.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => handleLayoutSelect(layout.id)}
                    className={cn(
                      'rounded-lg border-2 p-4 text-left transition-colors',
                      storeLayout === layout.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-[var(--border)] hover:border-[var(--border)]',
                      readOnly && 'cursor-not-allowed opacity-70'
                    )}
                  >
                    <p className="font-medium text-[var(--foreground)]">{layout.name}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{layout.description}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-[var(--accent-soft)] p-4">
              <h4 className="mb-2 font-medium text-[var(--foreground)]">Preview</h4>
              <div className="flex items-center gap-4">
                {logoPreview ? (
                  <AppImage
                    src={logoPreview}
                    alt="Logo preview"
                    width={64}
                    height={64}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-lg text-2xl font-bold text-white"
                    style={{ backgroundColor: formData.brand_color }}
                  >
                    {formData.name.charAt(0) || 'S'}
                  </div>
                )}
                <div>
                  <p className="font-semibold" style={{ color: formData.brand_color }}>
                    {formData.name || 'Your Store Name'}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {layouts.find((l) => l.id === storeLayout)?.name} layout
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 'products':
        return (
          <div className="space-y-4">
            <p className="text-sm text-[var(--muted)]">
              Add products now or skip this step — you can manage everything later from{' '}
              <span className="font-medium">Products</span> in the dashboard.
            </p>
            <ProductsManager compact readOnly={readOnly} />
          </div>
        );

      case 'shipping':
        return (
          <div className="space-y-6">
            <div className="rounded-lg border border-[var(--border)] p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                  <Truck className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-[var(--foreground)]">The Courier Guy</h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Integrated shipping with real-time quotes and tracking.
                  </p>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Connect your Courier Guy credentials in the 3pillars backend admin when ready.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] p-6">
              <h4 className="mb-4 font-medium text-[var(--foreground)]">Delivery Options</h4>
              <div className="space-y-3">
                {['Standard Delivery', 'Express Delivery', 'PUDO Pickup Points', 'Collect In-Store'].map(
                  (option) => (
                    <label key={option} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        defaultChecked
                        disabled={readOnly}
                        className="h-4 w-4 rounded border-[var(--border)] text-blue-600"
                      />
                      <span className="text-[var(--foreground)]">{option}</span>
                    </label>
                  )
                )}
              </div>
            </div>
          </div>
        );

      case 'complete':
        return (
          <div className="space-y-8">
            <div className="py-4 text-center">
              <div className="mb-6 flex justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
                  <CheckCircle className="h-10 w-10 text-green-600" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-[var(--foreground)]">
                {editMode ? 'Review complete' : 'Your store is ready!'}
              </h2>
              <p className="mt-2 text-[var(--muted)]">
                {editMode
                  ? 'Save company changes above, then publish to push your live storefront.'
                  : 'Publish when you are ready to provision your GitHub repo and Vercel site.'}
              </p>
            </div>
            <PublishPanel
              company={company}
              canManage={canManageCompany && !readOnly}
              compact
              onPublished={(url) => setCompany({ ...company, website: url })}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={editMode ? 'Review & edit your store' : 'Website Builder Wizard'}
        description={
          editMode
            ? 'Browse your setup steps and save company or branding changes only when you are ready.'
            : 'Set up your online store step by step — details, branding, products, and shipping.'
        }
      />

      {readOnly && (
        <div className="mb-6 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            <strong>View only.</strong> You are not the store owner and your account does not have
            business owner access. Ask the store owner to grant you the business owner role in
            3pillars if you need to edit these details.
          </p>
        </div>
      )}

      {editMode && canManageCompany && hasUnsavedChanges && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          You have unsaved changes. Use <strong>Save changes</strong> before leaving if you want to
          keep them.
        </div>
      )}

      <div className="mb-8 overflow-x-auto">
        <div className="flex min-w-[36rem] items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;

            return (
              <div key={step.id} className="flex flex-1 items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors',
                      isActive
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : isCompleted
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                    )}
                  >
                    {isCompleted ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </div>
                  <span
                    className={cn(
                      'mt-2 hidden text-xs font-medium sm:block',
                      isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-[var(--muted)]'
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'mx-2 h-0.5 flex-1',
                      index < currentStep ? 'bg-green-500' : 'bg-[var(--accent-soft)]'
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Card>
        <CardContent className="py-6">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">{steps[currentStep].title}</h2>
            <p className="mt-1 text-[var(--muted)]">{steps[currentStep].description}</p>
          </div>

          {error && (
            <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          {renderStepContent()}

          <div className="mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 0 || isLoading}
              className={currentStep === 0 ? 'invisible' : ''}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {showSaveButton && (
                <Button
                  variant="secondary"
                  onClick={requestSaveWithConfirm}
                  disabled={!hasUnsavedChanges || isLoading || readOnly}
                >
                  Save changes
                </Button>
              )}

              {currentStep === steps.length - 1 ? (
                <Button onClick={finishWizard}>Go to Dashboard</Button>
              ) : (
                <Button onClick={nextStep} isLoading={isLoading && !editMode}>
                  {currentStep === steps.length - 2 ? 'Finish Setup' : 'Next Step'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Save changes to your store?"
        description="These updates will be written to your live company profile on 3pillars."
        confirmLabel="Save changes"
        onConfirm={confirmSave}
        onCancel={() => setConfirmOpen(false)}
        isLoading={isLoading}
      >
        <ul className="max-h-48 space-y-2 overflow-y-auto text-sm text-[var(--foreground)]">
          {pendingChangeList.map((change) => (
            <li key={change.label} className="rounded-md bg-[var(--accent-soft)] px-3 py-2">
              <span className="font-medium text-[var(--foreground)]">{change.label}</span>
              <div className="mt-1 text-[var(--muted)]">
                {change.from} → {change.to}
              </div>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </div>
  );
}

export default function WizardPage() {
  const { company, setCompany, canManageCompany, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-[var(--muted)]">No company is linked to your account yet.</p>
      </div>
    );
  }

  return (
    <WizardFlow
      key={company.id}
      company={company}
      setCompany={setCompany}
      canManageCompany={canManageCompany}
    />
  );
}