'use client';

import Link from 'next/link';
import {
  Wand2,
  Share2,
  Calendar,
  Store,
  ArrowRight,
  TrendingUp,
  Users,
  ShoppingBag,
  Pencil,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const quickActions = [
  {
    href: '/wizard',
    icon: Wand2,
    title: 'Website Builder',
    description: 'Set up or update your store',
    color: 'bg-blue-500',
  },
  {
    href: '/products',
    icon: ShoppingBag,
    title: 'Products',
    description: 'Manage catalog and inventory',
    color: 'bg-amber-500',
  },
  {
    href: '/composer',
    icon: Share2,
    title: 'Create Post',
    description: 'Share to social platforms',
    color: 'bg-green-500',
  },
  {
    href: '/calendar',
    icon: Calendar,
    title: 'Content Calendar',
    description: 'Plan your posts',
    color: 'bg-purple-500',
  },
  {
    href: '/preview',
    icon: Store,
    title: 'Store Preview',
    description: 'See your storefront live',
    color: 'bg-orange-500',
  },
];

const stats = [
  { label: 'Total Views', value: '0', icon: TrendingUp, change: '+0%' },
  { label: 'Customers', value: '0', icon: Users, change: '+0%' },
  { label: 'Products', value: '0', icon: ShoppingBag, change: '0 active' },
];

export default function DashboardPage() {
  const { company, user } = useAuth();

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            {greeting()}, {user?.first_name || company?.name || 'there'}!
          </h1>
          <p className="mt-1 text-[var(--muted)]">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>
        <Link href="/owner">
          <Button size="lg" className="gap-2 shadow-sm">
            <Pencil className="h-4 w-4" />
            Edit site
          </Button>
        </Link>
      </div>

      {!company?.logo_url && !company?.brand_color && (
        <Card className="mb-8 border-blue-200 bg-blue-50">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                <Wand2 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-blue-900">Complete your store setup</p>
                <p className="text-sm text-blue-700">
                  Add your logo, brand colors, and products to get started.
                </p>
              </div>
            </div>
            <Link href="/wizard">
              <Button className="gap-2">
                Continue Setup <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="mb-8 grid gap-6 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center gap-4 py-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)]">
                  <Icon className="h-6 w-6 text-[var(--muted)]" />
                </div>
                <div>
                  <p className="text-sm text-[var(--muted)]">{stat.label}</p>
                  <p className="text-2xl font-bold text-[var(--foreground)]">{stat.value}</p>
                  <p className="text-xs text-[var(--muted)]">{stat.change}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mb-8">
        <h2 className="mb-4 text-lg font-semibold text-[var(--foreground)]">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.href} href={action.href}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="py-6">
                    <div
                      className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${action.color}`}
                    >
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-[var(--foreground)]">{action.title}</h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">{action.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)]">
                <TrendingUp className="h-6 w-6 text-[var(--muted)]" />
              </div>
              <p className="text-[var(--muted)]">No activity yet</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Start by creating your first post or adding products.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Posts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)]">
                <Calendar className="h-6 w-6 text-[var(--muted)]" />
              </div>
              <p className="text-[var(--muted)]">No scheduled posts</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Use the content calendar to plan ahead.
              </p>
              <Link href="/calendar" className="mt-4">
                <Button variant="outline" size="sm">
                  Open Calendar
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
