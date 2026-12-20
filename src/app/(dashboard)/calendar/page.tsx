'use client';

import { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  X,
} from 'lucide-react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
} from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { generateId } from '@/lib/utils';
import type { CalendarEvent, SocialPlatform } from '@/lib/types';
import { getPlatformColor, getPlatformName } from '@/lib/share';
import { PageHeader } from '@/components/layout/page-header';

const platforms: SocialPlatform[] = ['whatsapp', 'facebook', 'twitter', 'linkedin', 'instagram', 'youtube'];

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    content: '',
    time: '',
    platforms: [] as SocialPlatform[],
  });

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentMonth]);

  const getEventsForDate = (date: Date) => {
    return events.filter((event) => isSameDay(new Date(event.date), date));
  };

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setShowEventForm(false);
  };

  const handleAddEvent = () => {
    if (!selectedDate || !newEvent.title) return;

    const event: CalendarEvent = {
      id: generateId(),
      title: newEvent.title,
      date: format(selectedDate, 'yyyy-MM-dd'),
      time: newEvent.time || undefined,
      type: 'post',
      color: newEvent.platforms.length > 0 ? getPlatformColor(newEvent.platforms[0]) : '#3B82F6',
    };

    setEvents((prev) => [...prev, event]);
    setNewEvent({ title: '', content: '', time: '', platforms: [] });
    setShowEventForm(false);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
  };

  const togglePlatform = (platform: SocialPlatform) => {
    setNewEvent((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform],
    }));
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          className="mb-0"
          title="Content Calendar"
          description="Plan and schedule your social media posts."
        />
        <Button onClick={() => setShowEventForm(true)} disabled={!selectedDate} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add Event
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle>{format(currentMonth, 'MMMM yyyy')}</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date())}
                >
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-px rounded-lg bg-[var(--accent-soft)] overflow-hidden">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div
                    key={day}
                    className="bg-[var(--accent-soft)] py-2 text-center text-xs font-semibold text-[var(--muted)]"
                  >
                    {day}
                  </div>
                ))}
                {calendarDays.map((day) => {
                  const dayEvents = getEventsForDate(day);
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => handleDateClick(day)}
                      className={cn(
                        'relative min-h-[80px] bg-[var(--surface)] p-2 text-left transition-colors hover:bg-[var(--accent-soft)]',
                        !isSameMonth(day, currentMonth) && 'text-[var(--muted)]',
                        isSelected && 'ring-2 ring-inset ring-blue-500',
                        isToday(day) && 'bg-blue-50'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-sm',
                          isToday(day) && 'bg-blue-600 text-white font-semibold'
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((event) => (
                          <div
                            key={event.id}
                            className="truncate rounded px-1 py-0.5 text-xs text-white"
                            style={{ backgroundColor: event.color || '#3B82F6' }}
                          >
                            {event.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="text-xs text-[var(--muted)]">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {showEventForm && selectedDate ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">New Event</CardTitle>
                <button
                  onClick={() => setShowEventForm(false)}
                  className="text-[var(--muted)] hover:text-[var(--muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-[var(--muted)]">
                  {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </p>

                <Input
                  label="Title"
                  value={newEvent.title}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Post title"
                />

                <Textarea
                  label="Content"
                  value={newEvent.content}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, content: e.target.value }))
                  }
                  placeholder="What do you want to share?"
                  rows={3}
                />

                <Input
                  type="time"
                  label="Time (optional)"
                  value={newEvent.time}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, time: e.target.value }))
                  }
                />

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Platforms
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {platforms.map((platform) => (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                          newEvent.platforms.includes(platform)
                            ? 'text-white'
                            : 'bg-[var(--accent-soft)] text-[var(--muted)] hover:bg-[var(--accent-soft)]'
                        )}
                        style={
                          newEvent.platforms.includes(platform)
                            ? { backgroundColor: getPlatformColor(platform) }
                            : undefined
                        }
                      >
                        {getPlatformName(platform).split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={handleAddEvent}
                  disabled={!newEvent.title}
                >
                  Add to Calendar
                </Button>
              </CardContent>
            </Card>
          ) : selectedDate ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {format(selectedDate, 'EEEE, MMMM d')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedDateEvents.length > 0 ? (
                  <div className="space-y-3">
                    {selectedDateEvents.map((event) => (
                      <div
                        key={event.id}
                        className="flex items-start justify-between rounded-lg border p-3"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="mt-0.5 h-3 w-3 rounded-full"
                            style={{ backgroundColor: event.color || '#3B82F6' }}
                          />
                          <div>
                            <p className="font-medium text-[var(--foreground)]">{event.title}</p>
                            {event.time && (
                              <p className="text-sm text-[var(--muted)]">{event.time}</p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="text-[var(--muted)] hover:text-red-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <CalendarIcon className="mx-auto mb-3 h-8 w-8 text-[var(--muted)]" />
                    <p className="text-[var(--muted)]">No events scheduled</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => setShowEventForm(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Event
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8 text-center">
                <CalendarIcon className="mx-auto mb-3 h-8 w-8 text-[var(--muted)]" />
                <p className="text-[var(--muted)]">Select a date to view or add events</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">About the Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm text-[var(--muted)]">
                <p>
                  Plan your content ahead of time. Currently, posts are saved locally
                  and shared manually.
                </p>
                <div className="rounded-lg bg-blue-50 p-3">
                  <p className="text-blue-800">
                    <strong>Coming Soon:</strong> Automatic scheduling via the
                    backend&apos;s Celery task queue.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
