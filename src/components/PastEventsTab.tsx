"use client";

import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { EventCategory, Locale, PAST_EVENTS, ROBOTS } from "@/config/site";

interface PastEventsTabProps {
  locale: Locale;
  embedded?: boolean;
  onBookSimilar: (robotIds: string[]) => void;
  onOpenEvents?: () => void;
}

type FilterId = "all" | EventCategory;

const FILTERS: Array<{ id: FilterId; en: string; zh: string }> = [
  { id: "all", en: "All", zh: "全部" },
  { id: "party", en: "Parties", zh: "派對" },
  { id: "exhibition", en: "Exhibitions", zh: "展覽" },
  { id: "school", en: "Schools", zh: "學校" },
];

const CATEGORY_LABELS: Record<EventCategory, { en: string; zh: string }> = {
  school: { en: "School STEAM", zh: "學校 STEAM" },
  exhibition: { en: "Exhibition", zh: "展覽" },
  party: { en: "Party", zh: "派對" },
};

export function PastEventsTab({
  locale,
  embedded = false,
  onBookSimilar,
  onOpenEvents,
}: PastEventsTabProps) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    hovered: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  // Smooth infinite auto-scroll with seamless wrap; pauses on hover/drag
  useEffect(() => {
    if (!embedded) return;
    const el = viewportRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragStateRef.current.active && !dragStateRef.current.hovered) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          carry += 44 * dt; // ~44px/sec smooth glide
          if (carry >= 1) {
            const step = Math.floor(carry);
            carry -= step;
            let next = el.scrollLeft + step;
            if (next >= half) next -= half;
            el.scrollLeft = next;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [embedded]);

  const onMarqueePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const el = viewportRef.current;
    if (!el) return;
    const half = el.scrollWidth / 2;
    if (half > 0 && el.scrollLeft < 2) {
      el.scrollLeft += half;
    }
    dragStateRef.current.active = true;
    dragStateRef.current.startX = e.clientX;
    dragStateRef.current.startScrollLeft = el.scrollLeft;
    dragStateRef.current.moved = false;
    setDragging(true);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
  };

  const onMarqueePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = viewportRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    const half = el.scrollWidth / 2;
    let next = dragStateRef.current.startScrollLeft - dx;
    if (half > 0) {
      if (next < 0) {
        next += half;
        dragStateRef.current.startScrollLeft += half;
      } else if (next >= half) {
        next -= half;
        dragStateRef.current.startScrollLeft -= half;
      }
    }
    el.scrollLeft = next;
  };

  const onMarqueePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setDragging(false);
    const el = viewportRef.current;
    if (el) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  // Always ordered strictly newest -> oldest
  const sortedEvents = useMemo(() => {
    const base =
      filter === "all" ? PAST_EVENTS : PAST_EVENTS.filter((e) => e.category === filter);
    return [...base].sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [filter]);

  const homePhotoLoop = useMemo(() => {
    const allSorted = [...PAST_EVENTS].sort((a, b) => b.sortKey.localeCompare(a.sortKey));
    return [...allSorted, ...allSorted];
  }, []);

  const robotNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of ROBOTS) {
      map[r.id] = r.name;
    }
    return map;
  }, []);

  if (embedded) {
    return (
      <section id="past-events-home" className="section events-home-section">
        <div className="container">
          <div className="events-tab-head" style={{ marginBottom: "22px" }}>
            <div className="events-heading-stack">
              <span className="events-kicker mono">
                <span className="events-kicker-dot" aria-hidden="true" />
                {locale === "en" ? "LIVE IN HONG KONG" : "香港現場實錄"}
              </span>
              <h2 className="events-eye-title">
                {locale === "en" ? (
                  <>
                    ROBOTS <span className="events-eye-accent">IN ACTION</span>
                  </>
                ) : (
                  <>
                    機械人<span className="events-eye-accent">實戰現場</span>
                  </>
                )}
              </h2>
            </div>
            {onOpenEvents && (
              <button type="button" className="btn btn-outline btn-sm" onClick={onOpenEvents}>
                {locale === "en" ? "All Events ↗" : "全部活動詳情 ↗"}
              </button>
            )}
          </div>
        </div>

        <div
          ref={viewportRef}
          className={`events-marquee-viewport ${dragging ? "dragging" : ""}`}
          aria-label={locale === "en" ? "Past events photo gallery — drag to explore" : "過往活動相片廊 — 可拖曳瀏覽"}
          onPointerDown={onMarqueePointerDown}
          onPointerMove={onMarqueePointerMove}
          onPointerUp={onMarqueePointerEnd}
          onPointerCancel={onMarqueePointerEnd}
          onMouseEnter={() => {
            dragStateRef.current.hovered = true;
          }}
          onMouseLeave={() => {
            dragStateRef.current.hovered = false;
          }}
        >
          <div className="events-marquee-track">
            {homePhotoLoop.map((ev, idx) => {
              const isDup = idx >= homePhotoLoop.length / 2;
              return (
                <button
                  key={`${ev.id}-${idx}`}
                  type="button"
                  className="event-photo-card"
                  aria-hidden={isDup || undefined}
                  tabIndex={isDup ? -1 : undefined}
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  onClick={() => {
                    if (dragStateRef.current.moved) {
                      dragStateRef.current.moved = false;
                      return;
                    }
                    onOpenEvents?.();
                  }}
                >
                  <div
                    className={`event-media event-photo-stage ${ev.gallery ? "photo-diptych" : ev.isPhoto ? "photo-single" : ""}`}
                  >
                    {ev.video ? (
                      <video
                        src={ev.video}
                        poster={ev.image}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={isDup ? undefined : ev.imageAlt[locale]}
                      />
                    ) : ev.gallery && ev.gallery.length > 0 ? (
                      <div className="event-photo-grid">
                        {ev.gallery.map((photo, pIdx) => (
                          <img
                            key={pIdx}
                            src={photo.src}
                            alt={isDup ? "" : photo.alt[locale]}
                            style={
                              photo.objectPosition
                                ? { objectPosition: photo.objectPosition }
                                : undefined
                            }
                            loading="lazy"
                          />
                        ))}
                      </div>
                    ) : (
                      <img
                        src={ev.image}
                        alt={isDup ? "" : ev.imageAlt[locale]}
                        style={
                          ev.imageObjectPosition
                            ? { objectPosition: ev.imageObjectPosition }
                            : undefined
                        }
                        loading="lazy"
                      />
                    )}
                    <span className="event-cat-pill mono">
                      {CATEGORY_LABELS[ev.category][locale]}
                    </span>
                    <span className="event-date-pill mono">{ev.date}</span>
                    <div className="event-photo-caption">
                      <strong>{ev.title[locale]}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="past-events" className="events-tab-section">
      <div className="container">
        <div className="events-tab-head">
          <div className="events-heading-stack">
            <span className="events-kicker mono">
              <span className="events-kicker-dot" aria-hidden="true" />
              {locale === "en" ? "HONG KONG FIELD ARCHIVE · NEWEST → OLDEST" : "香港實戰檔案 · 由新至舊"}
            </span>
            <h1 className="events-eye-title events-eye-title-lg">
              {locale === "en" ? (
                <>
                  ROBOTS <span className="events-eye-accent">IN ACTION</span>
                </>
              ) : (
                <>
                  機械人<span className="events-eye-accent">實戰現場</span>
                </>
              )}
            </h1>
          </div>

          <div
            className="events-filter-bar"
            role="tablist"
            aria-label={locale === "en" ? "Filter past events" : "篩選活動類型"}
          >
            {FILTERS.map((f) => {
              const count =
                f.id === "all"
                  ? PAST_EVENTS.length
                  : PAST_EVENTS.filter((e) => e.category === f.id).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={`events-filter-btn ${filter === f.id ? "active" : ""}`}
                  onClick={() => setFilter(f.id)}
                >
                  <span>{f[locale]}</span>
                  <span className="events-count mono tabular">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="fl-surface events-empty">
            <p className="mono">
              {locale === "en"
                ? "More verified events & photos coming soon."
                : "更多真實活動記錄及相片即將上載。"}
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setFilter("all")}
            >
              {locale === "en" ? "Show All" : "查看全部"}
            </button>
          </div>
        ) : (
          <ol
            className="events-timeline"
            aria-label={locale === "en" ? "Past events timeline" : "過往活動時間軸"}
          >
            {sortedEvents.map((ev, idx) => (
              <li key={ev.id} className="timeline-item">
                <div className="timeline-rail">
                  <span className="timeline-date mono tabular">{ev.date}</span>
                  <span
                    className={`timeline-dot ${idx === 0 ? "latest" : ""}`}
                    aria-hidden="true"
                  />
                </div>

                <article className="fl-surface event-card timeline-card">
                  <div className="fl-overlay" aria-hidden="true" />
                  <div
                    className={`event-media timeline-media ${ev.gallery ? "photo-diptych" : ev.isPhoto ? "photo-single" : ""}`}
                  >
                    {ev.video ? (
                      <video
                        src={ev.video}
                        poster={ev.image}
                        autoPlay
                        loop
                        muted
                        playsInline
                        controls
                        preload="metadata"
                        aria-label={ev.imageAlt[locale]}
                      />
                    ) : ev.gallery && ev.gallery.length > 0 ? (
                      <div className="event-photo-grid">
                        {ev.gallery.map((photo, pIdx) => (
                          <img
                            key={pIdx}
                            src={photo.src}
                            alt={photo.alt[locale]}
                            style={
                              photo.objectPosition
                                ? { objectPosition: photo.objectPosition }
                                : undefined
                            }
                            loading="lazy"
                          />
                        ))}
                      </div>
                    ) : (
                      <img
                        src={ev.image}
                        alt={ev.imageAlt[locale]}
                        style={
                          ev.imageObjectPosition
                            ? { objectPosition: ev.imageObjectPosition }
                            : undefined
                        }
                        loading="lazy"
                      />
                    )}
                    <span className="event-cat-pill mono">
                      {CATEGORY_LABELS[ev.category][locale]}
                    </span>
                    {ev.photosPending && (
                      <span className="event-date-pill mono">
                        {locale === "en" ? "Photos soon" : "相片待補"}
                      </span>
                    )}
                  </div>

                  <div className="event-body timeline-body">
                    <div className="event-meta-line mono">
                      <span>{ev.district[locale]}</span>
                      <span>·</span>
                      <span>{ev.audience[locale]}</span>
                    </div>

                    <h3 className="event-title">{ev.title[locale]}</h3>
                    <p className="event-summary">{ev.summary[locale]}</p>

                    <div className="event-footer">
                      <div className="event-robot-chips">
                        {ev.robotsUsed.map((rid) => (
                          <span key={rid} className="event-robot-chip mono">
                            {robotNameMap[rid] || rid}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onBookSimilar(ev.robotsUsed)}
                      >
                        {locale === "en" ? "Similar ↗" : "租借同款 ↗"}
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
