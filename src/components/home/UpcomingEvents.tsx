"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import SectionWrapper from "@/components/ui/SectionWrapper";
import SectionHeading from "@/components/ui/SectionHeading";
import EventCard from "@/components/ui/EventCard";
import { events as eventsAPI } from "@/lib/api";
import { SkeletonGroup } from "@/components/ui/Skeleton";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/Motion";
import { ArrowRight } from "lucide-react";

interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  time?: string;
  location?: string;
  slug?: string;
  imageUrl?: string;
  requiresRegistration?: boolean;
}

// Only events today or later, soonest first, capped to what the grid shows.
function upcoming(list: EventItem[]) {
  const now = Date.now();
  return list
    .filter((e) => new Date(e.date).getTime() >= now - 24 * 60 * 60 * 1000)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);
}

export default function UpcomingEvents({
  initialEvents = null,
}: {
  // The server-rendered, cached list. When absent (the server's fetch failed)
  // the component fetches for itself.
  initialEvents?: EventItem[] | null;
}) {
  const hasInitial = Array.isArray(initialEvents);
  const [events, setEvents] = useState<EventItem[]>(
    hasInitial ? upcoming(initialEvents) : []
  );
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hasInitial) return;
    const fetchEvents = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await eventsAPI.getEvents();
        setEvents(upcoming(data || []));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load events");
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [hasInitial]);

  return (
    <SectionWrapper variant="lavender" id="events">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <FadeIn>
          <SectionHeading
            eyebrow="Stay Up-to-date"
            title="Upcoming events from The Ecclesia Embassy"
            description="Never miss a gathering — see dates, times, and locations for what's coming up"
            className="mb-12"
          />
        </FadeIn>

        {/* Loading State */}
        {loading && (
          <SkeletonGroup count={3} variant="card" />
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="rounded-lg border border-purple-vivid bg-purple-50 px-6 py-8 text-center">
            <p className="font-body text-gray-text">{error}</p>
          </div>
        )}

        {/* Events Grid */}
        {!loading && events.length > 0 && (
          <StaggerContainer>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {events.map((event) => {
                const eventDate = new Date(event.date);
                const day = eventDate.getDate().toString();
                const month = eventDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
                const formattedDate = eventDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                });
                return (
                  <StaggerItem key={event.id}>
                    <EventCard
                      title={event.title}
                      description={event.description}
                      date={formattedDate}
                      time={event.time}
                      location={event.location}
                      day={day}
                      month={month}
                      href={`/events/${event.slug || event.id}`}
                      imageUrl={event.imageUrl}
                      requiresRegistration={event.requiresRegistration}
                      className="h-full"
                    />
                  </StaggerItem>
                );
              })}
            </div>
          </StaggerContainer>
        )}

        {/* Empty State */}
        {!loading && events.length === 0 && !error && (
          <div className="rounded-lg bg-white px-6 py-12 text-center shadow-sm">
            <p className="font-body text-gray-text">
              No upcoming events right now. Check back soon!
            </p>
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="mt-10 text-center">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-[0.18em] text-purple-vivid hover:text-purple transition-colors"
            >
              View Full Calendar
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}
