'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { NewsArticle } from '@/lib/news/article-types';
import { ownerFetch } from '@/lib/owner/owner-fetch';
import { FileUpload } from '@/components/ui/file-upload';

export function OwnerNewsroomPageClient() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [brief, setBrief] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'scheduled'>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [composerUrl, setComposerUrl] = useState<string | null>(null);
  const [heroPreview, setHeroPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const res = await ownerFetch('/api/owner/news/articles');
    if (res.ok) {
      const data = (await res.json()) as { articles: NewsArticle[] };
      setArticles(data.articles || []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAssist() {
    if (!brief.trim()) return;
    setLoading(true);
    try {
      const res = await ownerFetch('/api/owner/news/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief }),
      });
      const data = (await res.json()) as { title: string; content: string; excerpt?: string };
      if (res.ok) {
        setTitle(data.title);
        setContent(data.content);
      }
    } finally {
      setLoading(false);
    }
  }

  async function saveArticle(publishNow: boolean) {
    setLoading(true);
    try {
      const res = await ownerFetch('/api/owner/news/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          status: publishNow ? 'published' : status,
          scheduled_at: status === 'scheduled' ? scheduledAt : undefined,
        }),
      });
      const data = (await res.json()) as { article: NewsArticle };
      if (res.ok) {
        if (publishNow && data.article) {
          const patch = await ownerFetch(`/api/owner/news/articles/${data.article.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'published' }),
          });
          const patched = (await patch.json()) as { composerUrl?: string };
          if (patched.composerUrl) setComposerUrl(patched.composerUrl);
        }
        setTitle('');
        setContent('');
        await load();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Newsroom" description="Write, schedule, and publish articles." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Writing helper</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Brief: what happened, who, where…"
              rows={4}
            />
            <Button type="button" onClick={runAssist} disabled={loading}>
              Use templates
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Editor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Headline" />
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Story body (HTML ok)"
              rows={10}
            />
            <FileUpload
              label="Hero image (optional)"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              preview={heroPreview}
              onFileSelect={(file) => {
                setHeroPreview(URL.createObjectURL(file));
              }}
              onRemove={() => {
                setHeroPreview(null);
              }}
            />
            <div className="flex flex-wrap gap-2">
              <select
                className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-sm text-[var(--foreground)]"
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
              {status === 'scheduled' && (
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => saveArticle(false)} disabled={loading || !title}>
                Save
              </Button>
              <Button type="button" onClick={() => saveArticle(true)} disabled={loading || !title}>
                Publish
              </Button>
            </div>
            {composerUrl && (
              <Link href={composerUrl} className="text-sm font-medium text-[var(--accent)] hover:underline">
                Open social composer for this story →
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stories</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-[var(--border)] text-sm">
            {articles.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span>{a.title}</span>
                <span className="text-[var(--muted)]">{a.status}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}