"use client";

import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { EventCategory, Locale, PAST_EVENTS, ROBOTS } from "@/config/site";
import { pickText, tLocale } from "@/utils/zhConvert";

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

const SHORT_ROBOT_LABELS: Record<string, { en: string; zh: string }> = {
  "unitree-go2-pro": { en: "Go2 Pro", zh: "Go2 Pro" },
  "microduck-replica": { en: "Microduck", zh: "Microduck" },
  "aloha-mini": { en: "Aloha Mini", zh: "Aloha Mini" },
  "so101-arm": { en: "SO-101 Arm", zh: "SO-101 機械臂" },
  "pupper-v3": { en: "Pupper V3", zh: "Pupper V3" },
};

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
  const [robotFilter, setRobotFilter] = useState<string>("all");
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    hovered: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const availableRobotFilters = useMemo(() => {
    const usedIds = new Set<string>();
    for (const ev of PAST_EVENTS) {
      for (const rid of ev.robotsUsed) usedIds.add(rid);
    }
    return ROBOTS.filter((r) => usedIds.has(r.id));
  }, []);

  // Always ordered strictly newest -> oldest, filtered by both event type and robot
  const sortedEvents = useMemo(() => {
    const base = PAST_EVENTS.filter((e) => {
      const matchCategory = filter === "all" || e.category === filter;
      const matchRobot = robotFilter === "all" || e.robotsUsed.includes(robotFilter);
      return matchCategory && matchRobot;
    });
    return [...base].sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [filter, robotFilter]);

  const shouldLoopHome = sortedEvents.length >= 3;

  const homePhotoLoop = useMemo(() => {
    if (!shouldLoopHome) return sortedEvents;
    return [...sortedEvents, ...sortedEvents];
  }, [sortedEvents, shouldLoopHome]);

  // Smooth infinite auto-scroll with seamless wrap; pauses on hover/drag
  useEffect(() => {
    if (!embedded || !shouldLoopHome) return;
    const el = viewportRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    el.scrollLeft = 0;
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
  }, [embedded, shouldLoopHome, filter, robotFilter]);

  const onMarqueePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const el = viewportRef.current;
    if (!el) return;
    if (shouldLoopHome) {
      const half = el.scrollWidth / 2;
      if (half > 0 && el.scrollLeft < 2) {
        el.scrollLeft += half;
      }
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
    let next = dragStateRef.current.startScrollLeft - dx;
    if (shouldLoopHome) {
      const half = el.scrollWidth / 2;
      if (half > 0) {
        if (next < 0) {
          next += half;
          dragStateRef.current.startScrollLeft += half;
        } else if (next >= half) {
          next -= half;
          dragStateRef.current.startScrollLeft -= half;
        }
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
                {tLocale(locale, "LIVE IN HONG KONG", "香港現場實錄")}
              </span>
              <h2 className="events-eye-title">
                {locale === "en" ? (
                  <>
                    ROBOTS <span className="events-eye-accent">IN ACTION</span>
                  </>
                ) : (
                  <>
                    {tLocale(locale, "", "機械人")}
                    <span className="events-eye-accent">{tLocale(locale, "", "實戰現場")}</span>
                  </>
                )}
              </h2>
            </div>
            {onOpenEvents && (
              <button type="button" className="btn btn-outline btn-sm" onClick={onOpenEvents}>
                {tLocale(locale, "All Events ↗", "全部活動詳情 ↗")}
              </button>
            )}
          </div>

          <div className="events-dual-filters events-dual-filters-home">
            <div
              className="events-filter-bar"
              role="tablist"
              aria-label={tLocale(locale, "Filter by event type", "按活動類型篩選")}
            >
              {FILTERS.map((f) => {
                const count = PAST_EVENTS.filter(
                  (e) =>
                    (f.id === "all" || e.category === f.id) &&
                    (robotFilter === "all" || e.robotsUsed.includes(robotFilter))
                ).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.id}
                    className={`events-filter-btn ${filter === f.id ? "active" : ""}`}
                    onClick={() => setFilter(f.id)}
                  >
                    <span>{pickText(f, locale)}</span>
                    <span className="events-count mono tabular">{count}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="events-filter-bar events-robot-filter-bar"
              role="tablist"
              aria-label={tLocale(locale, "Filter by robot", "按機械人篩選")}
            >
              <button
                type="button"
                role="tab"
                aria-selected={robotFilter === "all"}
                className={`events-filter-btn ${robotFilter === "all" ? "active" : ""}`}
                onClick={() => setRobotFilter("all")}
              >
                <span>{tLocale(locale, "All Robots", "全部機械人")}</span>
              </button>
              {availableRobotFilters.map((r) => {
                const count = PAST_EVENTS.filter(
                  (e) =>
                    (filter === "all" || e.category === filter) && e.robotsUsed.includes(r.id)
                ).length;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={robotFilter === r.id}
                    className={`events-filter-btn ${robotFilter === r.id ? "active" : ""}`}
                    onClick={() => setRobotFilter(r.id)}
                  >
                    <span>{(SHORT_ROBOT_LABELS[r.id] ? pickText(SHORT_ROBOT_LABELS[r.id], locale) : undefined) ?? r.name}</span>
                    <span className="events-count mono tabular">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="container">
            <div className="fl-surface events-empty">
              <p className="mono">
                {tLocale(locale, "No events match this combination yet.", "暫未有符合此篩選組合的活動記錄。")}
              </p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setFilter("all");
                  setRobotFilter("all");
                }}
              >
                {tLocale(locale, "Reset Filters", "重設篩選")}
              </button>
            </div>
          </div>
        ) : (
        <div
          ref={viewportRef}
          className={`events-marquee-viewport ${dragging ? "dragging" : ""} ${!shouldLoopHome ? "events-marquee-static" : ""}`}
          aria-label={tLocale(locale, "Past events photo gallery — drag to explore", "過往活動相片廊 — 可拖曳瀏覽")}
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
              const isDup = shouldLoopHome && idx >= homePhotoLoop.length / 2;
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
                        aria-label={isDup ? undefined : pickText(ev.imageAlt, locale)}
                      />
                    ) : ev.gallery && ev.gallery.length > 0 ? (
                      <div className="event-photo-grid">
                        {ev.gallery.map((photo, pIdx) => (
                          <img
                            key={pIdx}
                            src={photo.src}
                            alt={isDup ? "" : pickText(photo.alt, locale)}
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
                        alt={isDup ? "" : pickText(ev.imageAlt, locale)}
                        style={
                          ev.imageObjectPosition
                            ? { objectPosition: ev.imageObjectPosition }
                            : undefined
                        }
                        loading="lazy"
                      />
                    )}
                    <span className="event-cat-pill mono">
                      {pickText(CATEGORY_LABELS[ev.category], locale)}
                    </span>
                    <span className="event-date-pill mono">{ev.date}</span>
                    <div className="event-photo-caption">
                      <strong>{pickText(ev.title, locale)}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        )}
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
              {tLocale(locale, "HONG KONG FIELD ARCHIVE · NEWEST → OLDEST", "香港實戰檔案 · 由新至舊")}
            </span>
            <h1 className="events-eye-title events-eye-title-lg">
              {locale === "en" ? (
                <>
                  ROBOTS <span className="events-eye-accent">IN ACTION</span>
                </>
              ) : (
                <>
                  {tLocale(locale, "", "機械人")}
                  <span className="events-eye-accent">{tLocale(locale, "", "實戰現場")}</span>
                </>
              )}
            </h1>
          </div>

          <div className="events-dual-filters">
            <div
              className="events-filter-bar"
              role="tablist"
              aria-label={tLocale(locale, "Filter by event type", "按活動類型篩選")}
            >
              {FILTERS.map((f) => {
                const count = PAST_EVENTS.filter(
                  (e) =>
                    (f.id === "all" || e.category === f.id) &&
                    (robotFilter === "all" || e.robotsUsed.includes(robotFilter))
                ).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.id}
                    className={`events-filter-btn ${filter === f.id ? "active" : ""}`}
                    onClick={() => setFilter(f.id)}
                  >
                    <span>{pickText(f, locale)}</span>
                    <span className="events-count mono tabular">{count}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="events-filter-bar events-robot-filter-bar"
              role="tablist"
              aria-label={tLocale(locale, "Filter by robot", "按機械人篩選")}
            >
              <button
                type="button"
                role="tab"
                aria-selected={robotFilter === "all"}
                className={`events-filter-btn ${robotFilter === "all" ? "active" : ""}`}
                onClick={() => setRobotFilter("all")}
              >
                <span>{tLocale(locale, "All Robots", "全部機械人")}</span>
              </button>
              {availableRobotFilters.map((r) => {
                const count = PAST_EVENTS.filter(
                  (e) =>
                    (filter === "all" || e.category === filter) && e.robotsUsed.includes(r.id)
                ).length;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={robotFilter === r.id}
                    className={`events-filter-btn ${robotFilter === r.id ? "active" : ""}`}
                    onClick={() => setRobotFilter(r.id)}
                  >
                    <span>{(SHORT_ROBOT_LABELS[r.id] ? pickText(SHORT_ROBOT_LABELS[r.id], locale) : undefined) ?? r.name}</span>
                    <span className="events-count mono tabular">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="fl-surface events-empty">
            <p className="mono">
              {tLocale(locale, "No events match this combination yet.", "暫未有符合此篩選組合的活動記錄。")}
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setFilter("all");
                setRobotFilter("all");
              }}
            >
              {tLocale(locale, "Reset Filters", "重設篩選")}
            </button>
          </div>
        ) : (
          <ol
            className="events-timeline"
            aria-label={tLocale(locale, "Past events timeline", "過往活動時間軸")}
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
                        aria-label={pickText(ev.imageAlt, locale)}
                      />
                    ) : ev.gallery && ev.gallery.length > 0 ? (
                      <div className="event-photo-grid">
                        {ev.gallery.map((photo, pIdx) => (
                          <img
                            key={pIdx}
                            src={photo.src}
                            alt={pickText(photo.alt, locale)}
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
                        alt={pickText(ev.imageAlt, locale)}
                        style={
                          ev.imageObjectPosition
                            ? { objectPosition: ev.imageObjectPosition }
                            : undefined
                        }
                        loading="lazy"
                      />
                    )}
                    <span className="event-cat-pill mono">
                      {pickText(CATEGORY_LABELS[ev.category], locale)}
                    </span>
                    {ev.photosPending && (
                      <span className="event-date-pill mono">
                        {tLocale(locale, "Photos soon", "相片待補")}
                      </span>
                    )}
                  </div>

                  <div className="event-body timeline-body">
                    <div className="event-meta-line mono">
                      <span>{pickText(ev.district, locale)}</span>
                      <span>·</span>
                      <span>{pickText(ev.audience, locale)}</span>
                    </div>

                    <h3 className="event-title">{pickText(ev.title, locale)}</h3>
                    <p className="event-summary">{pickText(ev.summary, locale)}</p>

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
                        {tLocale(locale, "Similar ↗", "租借同款 ↗")}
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
