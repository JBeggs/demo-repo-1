'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { companies } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ColorPicker } from '@/components/ui/color-picker';
import { PageHeader } from '@/components/layout/page-header';
import { PublishPanel } from '@/components/publish/publish-panel';

export default function SettingsPage() {
  const { company, setCompany, canManageCompany } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: company?.name || '',
    description: company?.description || '',
    email: company?.email || '',
    phone: company?.phone || '',
    website: company?.website || '',
    brand_color: company?.brand_color || '#3B82F6',
    address_street: company?.address_street || '',
    address_suburb: company?.address_suburb || '',
    address_city: company?.address_city || '',
    address_province: company?.address_province || '',
    address_postal_code: company?.address_postal_code || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company?.id) return;

    setIsLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const updated = await companies.update(company.id, formData);
      setCompany(updated);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError('Failed to save settings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Settings"
        description="Manage your store settings, contact details, and branding."
      />

      {company && (
        <div className="mb-8">
          <PublishPanel
            company={company}
            canManage={canManageCompany}
            onPublished={(url) => setCompany({ ...company, website: url })}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        {success && (
          <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
            Settings saved successfully!
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
            <CardDescription>Basic details about your business</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              name="name"
              label="Company Name"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <Textarea
              name="description"
              label="Description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                type="email"
                name="email"
                label="Contact Email"
                value={formData.email}
                onChange={handleChange}
              />
              <Input
                type="tel"
                name="phone"
                label="Phone Number"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            <Input
              name="website"
              label="Website"
              value={formData.website}
              onChange={handleChange}
              type="url"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Branding</CardTitle>
            <CardDescription>Customize your store&apos;s appearance</CardDescription>
          </CardHeader>
          <CardContent>
            <ColorPicker
              label="Brand Color"
              value={formData.brand_color}
              onChange={(color) => setFormData((prev) => ({ ...prev, brand_color: color }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Address</CardTitle>
            <CardDescription>Used for shipping and invoicing</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              name="address_street"
              label="Street Address"
              value={formData.address_street}
              onChange={handleChange}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                name="address_suburb"
                label="Suburb"
                value={formData.address_suburb}
                onChange={handleChange}
              />
              <Input
                name="address_city"
                label="City"
                value={formData.address_city}
                onChange={handleChange}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                name="address_province"
                label="Province"
                value={formData.address_province}
                onChange={handleChange}
              />
              <Input
                name="address_postal_code"
                label="Postal Code"
                value={formData.address_postal_code}
                onChange={handleChange}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Integrations</CardTitle>
            <CardDescription>Connected services and APIs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium text-[var(--foreground)]">Yoco Payments</p>
                  <p className="text-sm text-[var(--muted)]">Accept card payments</p>
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  Configured
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium text-[var(--foreground)]">The Courier Guy</p>
                  <p className="text-sm text-[var(--muted)]">Shipping and delivery</p>
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  Configured
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium text-[var(--foreground)]">LinkedIn Connector</p>
                  <p className="text-sm text-[var(--muted)]">Auto-post to LinkedIn</p>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
                  Coming Soon
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium text-[var(--foreground)]">Meta Connector</p>
                  <p className="text-sm text-[var(--muted)]">Auto-post to Facebook & Instagram</p>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
                  Coming Soon
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle>
            <CardDescription>Your current plan and billing</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg bg-blue-50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-blue-900">
                    {company?.plan?.charAt(0).toUpperCase()}{company?.plan?.slice(1)} Plan
                  </p>
                  <p className="text-sm text-blue-700">
                    Status: {company?.status?.charAt(0).toUpperCase()}{company?.status?.slice(1)}
                  </p>
                </div>
                <Button variant="outline" disabled>
                  Upgrade
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" isLoading={isLoading}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
