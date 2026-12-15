"use client";

import { useCallback, FormEvent, PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { HeroRobot } from "./HeroDuck";
import { FlashlightController } from "@/components/FlashlightController";
import { LocalAiAssistant } from "@/components/LocalAiAssistant";
import { PastEventsTab } from "@/components/PastEventsTab";
import { RoboHireMark, RoboHireWordmark } from "@/components/RoboHireMark";
import { RobotSpecDialog } from "@/components/RobotSpecDialog";
import { SimRobotId, UnitreeGo2MujocoSim } from "@/components/UnitreeGo2MujocoSim";
import { pickText, tLocale, toSimplified } from "@/utils/zhConvert";
import {
  ADDONS,
  DURATION_TIERS,
  DurationTierId,
  FAQS,
  Locale,
  ROBOTS,
  buildContactLinks,
  RobotItem,
  SITE_CONFIG,
} from "@/config/site";


type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";
type PageTab = "showcase" | "mujoco" | "events";
type BookingStep = 0 | 1 | 2 | 3;

function formatDateDMY(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d}/${m}/${y.slice(-2)}`;
}

const RENTAL_ROBOTS = ROBOTS.filter((robot) => robot.status !== "developing");

// Adjacent catalog entries share a slide. Navigation selects its first robot.
function nextPair(index: number, direction: number) {
  return (index - index % 2 + direction * 2 + ROBOTS.length) % ROBOTS.length;
}

function toSimRobotId(robotId: string): SimRobotId {
  if (robotId === "aloha-mini") return "aloha";
  if (robotId === "open-duck-mini") return "openduck";
  if (robotId === "so101-arm") return "so101";
  if (robotId === "microduck-replica") return "microduck";
  if (robotId === "pupper-v3") return "pupper";
  return "go2";
}

const ROBOT_HEIGHT_BADGE: Record<string, string> = {
  "aloha-mini": "1.06m",
  "open-duck-mini": "0.42m",
  "unitree-go2-pro": "0.40m",
  "so101-arm": "0.35m",
  "microduck-replica": "0.27m",
  "pupper-v3": "0.25m",
};

const EVENT_TYPE_OPTIONS = [
  { id: "school-steam", en: "School", zh: "學校" },
  { id: "exhibition", en: "Exhibition", zh: "展覽" },
  { id: "party", en: "Party", zh: "派對" },
  { id: "corporate", en: "Corporate", zh: "企業" },
] as const;

const KINETIC_ITEMS = [
  "UNITREE GO2 PRO",
  "ALOHA MINI",
  "SO-101 ARM",
  "MICRODUCK",
  "PUPPER V3",
  "OPEN DUCK MINI",
  "HONG KONG ROBOTICS",
];

export function RoboHireApp() {
  const [locale, setLocale] = useState<Locale>("en");
  const [themePref, setThemePref] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [openHeaderMenu, setOpenHeaderMenu] = useState<null | "theme" | "lang">(null);
  const headerMenusRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<PageTab>("showcase");
  const [inBookSection, setInBookSection] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [simRobot, setSimRobot] = useState<SimRobotId>("go2");
  const [loading, setLoading] = useState(true);
  const [introPlayed, setIntroPlayed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const readyModels = useRef(new Set<SimRobotId>());
  const [pairReady, setPairReady] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const image = new Image();
    let timer: number | undefined;
    let cancelled = false;
    image.src = "/images/airb-fleet.webp";
    image.decode().then(() => {
      if (!cancelled) timer = window.setTimeout(() => setIntroPlayed(true), 3600);
    }).catch(() => { if (!cancelled) setIntroPlayed(true); });
    const limit = window.setTimeout(() => setLeaving(true), 5500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(limit);
    };
  }, [loading]);
  const reportReady = useCallback((id: SimRobotId) => {
    readyModels.current.add(id);
    if (readyModels.current.size >= 2) setPairReady(true);
  }, []);
  useEffect(() => {
    if (!loading) return;
    if (activeTab !== "showcase" || location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLoading(false);
      return;
    }
    if (!leaving) {
      if (pairReady && introPlayed) setLeaving(true);
      return;
    }
    const timer = window.setTimeout(() => setLoading(false), 280);
    return () => window.clearTimeout(timer);
  }, [loading, leaving, pairReady, introPlayed, activeTab]);

  const [heroRobotIdx, setHeroRobotIdx] = useState(0);
  const [heroSlideDir, setHeroSlideDir] = useState<1 | -1>(1);
  const [heroDragX, setHeroDragX] = useState(0);
  const [heroDragging, setHeroDragging] = useState(false);
  const [scanTick, setScanTick] = useState(0);
  const heroSwipeRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  });
  const [activeSpecRobot, setActiveSpecRobot] = useState<RobotItem | null>(null);
  const [fleetExpanded, setFleetExpanded] = useState(false);

  // Step-by-step Booking Wizard State (clean empty defaults — zero default pricing)
  const [bookingStep, setBookingStep] = useState<BookingStep>(0);
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "unitree-go2-pro": 0,
    "microduck-replica": 0,
    "aloha-mini": 0,
    "so101-arm": 0,
  });
  const [devWaitlist, setDevWaitlist] = useState<Record<string, boolean>>({
    "pupper-v3": false,
    "open-duck-mini": false,
  });
  const [durationTier, setDurationTier] = useState<DurationTierId | "">("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [selectedAddons, setSelectedAddons] = useState<Record<string, boolean>>({
    operator: true,
    logistics: true,
    "robotics-talk": false,
    "custom-outfit": false,
  });

  // Contact State (Step 4)
  const [contactName, setContactName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventType, setEventType] = useState("");
  const [notes, setNotes] = useState("");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const announcerRef = useRef<HTMLDivElement>(null);
  const startDateInputRef = useRef<HTMLInputElement>(null);
  const endDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("robo-hire-theme");
      if (saved === "light" || saved === "dark" || saved === "system") {
        setThemePref(saved);
      }
    } catch {
      // storage unavailable
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const applyResolved = () => {
      const next: ResolvedTheme =
        themePref === "system" ? (mq.matches ? "dark" : "light") : themePref;
      setResolvedTheme(next);
      document.documentElement.dataset.theme = next;
    };
    applyResolved();
    try {
      window.localStorage.setItem("robo-hire-theme", themePref);
    } catch {
      // storage unavailable
    }
    if (themePref === "system") {
      mq.addEventListener("change", applyResolved);
      return () => mq.removeEventListener("change", applyResolved);
    }
  }, [themePref]);

  useEffect(() => {
    document.documentElement.lang =
      locale === "zh" ? "zh-HK" : locale === "zh-cn" ? "zh-CN" : "en";
  }, [locale]);

  useEffect(() => {
    if (!openHeaderMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (headerMenusRef.current && !headerMenusRef.current.contains(e.target as Node)) {
        setOpenHeaderMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenHeaderMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openHeaderMenu]);

  useEffect(() => {
    if (window.location.hash === "#mujoco") {
      setActiveTab("mujoco");
    } else if (window.location.hash === "#past-events") {
      setActiveTab("events");
    }
  }, []);

  const openMujocoTab = (targetRobot?: SimRobotId) => {
    if (targetRobot) setSimRobot(targetRobot);
    setActiveTab("mujoco");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEventsTab = () => {
    setActiveTab("events");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openShowcaseSection = (sectionId: string) => {
    setOpenHeaderMenu(null);
    setActiveTab("showcase");
    if (sectionId === "top") {
      setInBookSection(false);
      if (window.location.hash) {
        try {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch {
          // ignore
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      return;
    }
    requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    });
  };

  // Sync aria-invalid and aria-describedby with :user-invalid (Modern Web Guidance)
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const syncAria = (target: EventTarget | null, announce = false) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("input, select, textarea")) return;
      const invalid = target.matches(":user-invalid");
      target.setAttribute("aria-invalid", invalid ? "true" : "false");
      linkError(target, invalid);
      if (invalid && announce && target.dataset.error && announcerRef.current) {
        const errEl = document.getElementById(target.dataset.error);
        if (errEl) announcerRef.current.textContent = errEl.textContent || "";
      }
    };

    form.querySelectorAll("input, select, textarea").forEach((el) => {
      el.setAttribute("aria-invalid", "false");
    });

    const onBlur = (e: FocusEvent) => syncAria(e.target, true);
    const onInput = (e: Event) => syncAria(e.target, false);
    const onInvalid = (e: Event) => syncAria(e.target, false);

    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("invalid", onInvalid, true);

    return () => {
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("invalid", onInvalid, true);
    };
  }, [bookingStep, activeTab]);

  const rentalDays = useMemo(() => {
    if (durationTier !== "multi-day") return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 2;
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(2, diff);
  }, [durationTier, startDate, endDate]);

  const selection = useMemo(() => {
    const robotLines = RENTAL_ROBOTS.filter(
      (r) => (quantities[r.id] || 0) > 0
    ).map((r) => ({ robot: r, qty: quantities[r.id] || 0 }));

    const addonLines = ADDONS.filter((a) => a.required || selectedAddons[a.id]);
    const totalUnits = robotLines.reduce((sum, l) => sum + l.qty, 0);

    return { robotLines, addonLines, totalUnits };
  }, [quantities, selectedAddons]);

  const selectHeroRobot = (idx: number) => {
    if (Math.floor(idx / 2) !== Math.floor(heroRobotIdx / 2)) setHeroSlideDir(idx >= heroRobotIdx ? 1 : -1);
    setHeroRobotIdx(idx);
    setScanTick((n) => n + 1);
  };

  const stepHeroRobot = (delta: 1 | -1) => {
    setHeroSlideDir(delta);
    setHeroRobotIdx((prev) => nextPair(prev, delta));
    setScanTick((n) => n + 1);
  };

  const onHeroPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    heroSwipeRef.current = { active: true, startX: e.clientX, startY: e.clientY };
    setHeroDragging(true);
    setHeroDragX(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onHeroPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!heroSwipeRef.current.active) return;
    const dx = e.clientX - heroSwipeRef.current.startX;
    const dy = e.clientY - heroSwipeRef.current.startY;
    if (Math.abs(dx) > Math.abs(dy) * 0.8) {
      setHeroDragX(Math.max(-110, Math.min(110, dx * 0.62)));
    }
  };

  const finishHeroSwipe = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!heroSwipeRef.current.active) return;
    const dx = e.clientX - heroSwipeRef.current.startX;
    const dy = e.clientY - heroSwipeRef.current.startY;
    heroSwipeRef.current.active = false;
    setHeroDragging(false);
    setHeroDragX(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)) {
      stepHeroRobot(dx < 0 ? 1 : -1);
    }
  };

  useEffect(() => {
    if (activeTab !== "showcase") {
      setInBookSection(false);
      return;
    }
    const checkBook = () => {
      const bookEl = document.getElementById("book");
      if (!bookEl) return;
      const rect = bookEl.getBoundingClientRect();
      setInBookSection(rect.top <= window.innerHeight * 0.45 && rect.bottom >= 120);
    };
    checkBook();
    window.addEventListener("scroll", checkBook, { passive: true });
    window.addEventListener("resize", checkBook, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkBook);
      window.removeEventListener("resize", checkBook);
    };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "showcase") return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (window.scrollY > 440) return;
      if (e.key === "ArrowRight") {
        setHeroSlideDir(1);
        setHeroRobotIdx((prev) => nextPair(prev, 1));
        setScanTick((n) => n + 1);
      } else if (e.key === "ArrowLeft") {
        setHeroSlideDir(-1);
        setHeroRobotIdx((prev) => nextPair(prev, -1));
        setScanTick((n) => n + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTab]);

  const adjustQty = (robotId: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [robotId]: Math.max(0, Math.min(5, (prev[robotId] || 0) + delta)),
    }));
  };

  const toggleRobotInEstimator = (robotId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [robotId]: (prev[robotId] || 0) > 0 ? 0 : 1,
    }));
  };

  const handleTierSwitch = (tier: DurationTierId) => {
    setDurationTier((prev) => {
      const nextTier = prev === tier ? "" : tier;
      if (nextTier === "multi-day") {
        if (startDate && endDate && endDate <= startDate) {
          const s = new Date(startDate);
          if (!Number.isNaN(s.getTime())) {
            s.setDate(s.getDate() + 1);
            setEndDate(s.toISOString().slice(0, 10));
          }
        }
      } else if (nextTier) {
        setEndDate(startDate);
      }
      return nextTier;
    });
  };

  const handleBookSimilar = (robotIds: string[]) => {
    const next: Record<string, number> = {
      "unitree-go2-pro": 0,
      "microduck-replica": 0,
      "aloha-mini": 0,
      "so101-arm": 0,
    };
    for (const id of robotIds) {
      next[id] = 1;
    }
    setQuantities(next);
    setBookingStep(0);
    openShowcaseSection("book");
  };

  const buildSummaryText = (refCode?: string) => {
    const tierObj = DURATION_TIERS.find((t) => t.id === durationTier);
    const evObj = EVENT_TYPE_OPTIONS.find((e) => e.id === eventType);
    const robotSummary =
      selection.robotLines.length > 0
        ? selection.robotLines.map((l) => `- ${l.robot.name} × ${l.qty}`).join("\n")
        : tLocale(locale, "- Open to recommendation", "- 待推薦");

    const addonSummary =
      selection.addonLines.length > 0
        ? selection.addonLines.map((a) => `- ${pickText(a.name, locale)}`).join("\n")
        : null;

    const startDmy = formatDateDMY(startDate);
    const endDmy = formatDateDMY(endDate);
    const dateRange =
      durationTier === "multi-day"
        ? startDmy && endDmy
          ? `${startDmy} to ${endDmy} (${rentalDays}d)`
          : startDmy || null
        : startDmy || null;

    const metaParts = [
      evObj ? pickText(evObj, locale) : null,
      tierObj ? pickText(tierObj.name, locale) : null,
      dateRange,
    ].filter(Boolean);

    return [
      `[ROBO-HIRE]${refCode ? ` #${refCode}` : ""}`,
      metaParts.length > 0 ? metaParts.join(" · ") : null,
      robotSummary,
      ...ROBOTS.filter((r) => r.status === "developing" && devWaitlist[r.id]).map(
        (r) => `- ${r.name} (Developing · Waitlist)`
      ),
      addonSummary,
      contactName ? `${tLocale(locale, "Name", "聯絡人")}: ${contactName}` : null,
      organization ? `${tLocale(locale, "Org", "機構")}: ${organization}` : null,
      phone ? `${tLocale(locale, "Phone", "電話")}: ${phone}` : null,
      email ? `Email: ${email}` : null,
      notes ? `${tLocale(locale, "Notes", "備註")}: ${notes}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleBookingSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setSubmittedRef(`RH-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const { whatsappHref, mailtoHref } = buildContactLinks(
    buildSummaryText(submittedRef || undefined), organization
  );

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(submittedRef || undefined));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      // Clipboard unavailable
    }
  };

  const heroRobot = ROBOTS[heroRobotIdx];
  const pairStart = heroRobotIdx - heroRobotIdx % 2;

  // Crisp one-word guidance per step with live compact status hint
  const activeWaitlistRobots = ROBOTS.filter((r) => r.status === "developing" && devWaitlist[r.id]);
  const optionalAddonCount = selection.addonLines.filter((a) => !a.required).length;
  const wizardSteps = [
    {
      idx: 0 as BookingStep,
      num: "01",
      en: "Robots",
      zh: "機械人",
      meta:
        selection.totalUnits > 0
          ? `${selection.totalUnits} ${tLocale(locale, "unit(s)", "部")}`
          : activeWaitlistRobots.length > 0
            ? tLocale(locale, "Waitlist", "候補")
            : tLocale(locale, "Pick", "選擇"),
    },
    {
      idx: 1 as BookingStep,
      num: "02",
      en: "Date",
      zh: "日期",
      meta: (() => {
        const tierShort =
          durationTier === "half-day"
            ? "4h"
            : durationTier === "full-day"
              ? "8h"
              : durationTier === "multi-day"
                ? `${rentalDays}d`
                : "";
        const dmy = formatDateDMY(startDate);
        if (tierShort && dmy) return `${tierShort} · ${dmy}`;
        if (dmy) return dmy;
        if (tierShort) return tierShort;
        return "DD/MM/YY";
      })(),
    },
    {
      idx: 2 as BookingStep,
      num: "03",
      en: "Support",
      zh: "支援",
      meta:
        optionalAddonCount > 0
          ? tLocale(locale, `Included +${optionalAddonCount}`, `已含 +${optionalAddonCount}`)
          : tLocale(locale, "Included", "已含操作"),
    },
    {
      idx: 3 as BookingStep,
      num: "04",
      en: "Send",
      zh: "聯絡",
      meta: submittedRef ? `#${submittedRef}` : tLocale(locale, "Quote", "報價"),
    },
  ];

  const hasSelection = selection.totalUnits > 0 || activeWaitlistRobots.length > 0;
  const isStep4Complete =
    Boolean(submittedRef) ||
    (contactName.trim().length > 0 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
      phone.trim().replace(/\D/g, "").length >= 8);
  const showSummary = bookingStep === 3 && isStep4Complete;

  return (
    <>
      <FlashlightController />
      {loading && (
        <div className="airb-loading" data-leaving={leaving} role="status" aria-label={tLocale(locale,"Loading robots","正在載入機器人")}>
          <div className="airb-orbit" aria-hidden="true">
            <div className="airb-hub"><RoboHireMark size={100} /></div>
            {["go2","microduck","openduck","pupper","so101","aloha"].map((id,i) => (
              <span key={id} style={{
                transform: `rotate(${i*60}deg) translateX(155%) rotate(${-i*60}deg)`,
                backgroundPositionX: `${i*20}%`
              }} />
            ))}
          </div>
        </div>
      )}

      <a href="#main-content" className="skip-link visually-hidden">
        {tLocale(locale, "Skip to main content", "跳至主要內容")}
      </a>

      <div ref={announcerRef} aria-live="polite" className="visually-hidden" />

      {/* Minimal Floating Pill Header */}
      <header className="site-header">
        <div className="header-bar">
          <a
            href="#top"
            className="brand-link"
            aria-label="ROBO-HIRE by AIRB Home"
            onClick={(e) => {
              e.preventDefault();
              openShowcaseSection("top");
            }}
          >
            <RoboHireMark size={36} />
            <RoboHireWordmark height={18} />
            <span className="visually-hidden">ROBO-HIRE by AIRB — Applied Intelligent Robotics Base</span>
          </a>

          <div className="page-tabs" role="tablist" aria-label={tLocale(locale, "Page views", "頁面分頁")}>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "showcase" && !inBookSection}
              className={`page-tab-btn ${activeTab === "showcase" && !inBookSection ? "active" : ""}`}
              onClick={() => openShowcaseSection("top")}
            >
              {activeTab === "showcase" && !inBookSection && (
                <span className="tab-live-dot" aria-hidden="true" />
              )}
              {tLocale(locale, "Home", "首頁")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "mujoco"}
              className={`page-tab-btn ${activeTab === "mujoco" ? "active" : ""}`}
              onClick={() => openMujocoTab()}
            >
              {activeTab === "mujoco" && <span className="tab-live-dot" aria-hidden="true" />}
              {tLocale(locale, "3D Simulator", "3D 模擬器")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "events"}
              className={`page-tab-btn ${activeTab === "events" ? "active" : ""}`}
              onClick={openEventsTab}
            >
              {activeTab === "events" && <span className="tab-live-dot" aria-hidden="true" />}
              {tLocale(locale, "Events", "過往活動")}
            </button>
            <a
              href="#book"
              className={`page-tab-link ${activeTab === "showcase" && inBookSection ? "active" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                openShowcaseSection("book");
              }}
            >
              {activeTab === "showcase" && inBookSection && (
                <span className="tab-live-dot" aria-hidden="true" />
              )}
              {tLocale(locale, "Rent a Robot", "租借機械人")}
            </a>
          </div>

          <div className="header-actions" ref={headerMenusRef}>
            {/* Compact Theme Dropdown */}
            <div className="header-dropdown">
              <button
                type="button"
                className={`header-drop-trigger ${openHeaderMenu === "theme" ? "open" : ""}`}
                onClick={() => setOpenHeaderMenu((m) => (m === "theme" ? null : "theme"))}
                aria-haspopup="menu"
                aria-expanded={openHeaderMenu === "theme"}
                aria-label={tLocale(locale, "Color theme", "外觀主題")}
                title={
                  themePref === "light"
                    ? tLocale(locale, "Light", "淺色")
                    : themePref === "dark"
                      ? tLocale(locale, "Dark", "深色")
                      : tLocale(locale, "System", "跟隨系統")
                }
              >
                <span aria-hidden="true">
                  {themePref === "light" ? "☀" : themePref === "dark" ? "☾" : "◐"}
                </span>
                <span className="header-drop-caret" aria-hidden="true">▾</span>
              </button>

              {openHeaderMenu === "theme" && (
                <div className="header-drop-menu" role="menu" aria-label={tLocale(locale, "Select theme", "選擇主題")}>
                  {(
                    [
                      { id: "light", icon: "☀", en: "Light", zh: "淺色" },
                      { id: "system", icon: "◐", en: "Auto", zh: "系統" },
                      { id: "dark", icon: "☾", en: "Dark", zh: "深色" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={themePref === opt.id}
                      className={`header-drop-item ${themePref === opt.id ? "active" : ""}`}
                      onClick={() => {
                        setThemePref(opt.id);
                        setOpenHeaderMenu(null);
                      }}
                    >
                      <span className="header-drop-item-left">
                        <span aria-hidden="true">{opt.icon}</span>
                        <span>{pickText(opt, locale)}</span>
                      </span>
                      {themePref === opt.id && <span className="header-drop-check" aria-hidden="true">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Compact Language Dropdown */}
            <div className="header-dropdown">
              <button
                type="button"
                className={`header-drop-trigger ${openHeaderMenu === "lang" ? "open" : ""}`}
                onClick={() => setOpenHeaderMenu((m) => (m === "lang" ? null : "lang"))}
                aria-haspopup="menu"
                aria-expanded={openHeaderMenu === "lang"}
                aria-label={tLocale(locale, "Language", "語言")}
              >
                <span className="mono">
                  {locale === "en" ? "EN" : locale === "zh-cn" ? "简中" : "繁中"}
                </span>
                <span className="header-drop-caret" aria-hidden="true">▾</span>
              </button>

              {openHeaderMenu === "lang" && (
                <div className="header-drop-menu" role="menu" aria-label={tLocale(locale, "Select language", "選擇語言")}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={locale === "en"}
                    className={`header-drop-item ${tLocale(locale, "active", "")}`}
                    onClick={() => {
                      setLocale("en");
                      setOpenHeaderMenu(null);
                    }}
                  >
                    <span>English</span>
                    {locale === "en" && <span className="header-drop-check" aria-hidden="true">✓</span>}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={locale === "zh"}
                    className={`header-drop-item ${locale === "zh" ? "active" : ""}`}
                    onClick={() => {
                      setLocale("zh");
                      setOpenHeaderMenu(null);
                    }}
                  >
                    <span>繁體中文</span>
                    {locale === "zh" && <span className="header-drop-check" aria-hidden="true">✓</span>}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={locale === "zh-cn"}
                    className={`header-drop-item ${locale === "zh-cn" ? "active" : ""}`}
                    onClick={() => {
                      setLocale("zh-cn");
                      setOpenHeaderMenu(null);
                    }}
                  >
                    <span>简体中文</span>
                    {locale === "zh-cn" && <span className="header-drop-check" aria-hidden="true">✓</span>}
                  </button>
                </div>
              )}
            </div>

            <a
              href="#book"
              className="header-cta"
              onClick={(e) => {
                e.preventDefault();
                openShowcaseSection("book");
              }}
            >
              {tLocale(locale, "Rent ↗", "租借 ↗")}
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
        {activeTab === "mujoco" ? (
          <section id="mujoco" className="mujoco-tab-section">
            <div className="container">
              <UnitreeGo2MujocoSim
                locale={locale}
                theme={resolvedTheme}
                robot={simRobot}
                onRobotChange={setSimRobot}
                onBookRobot={(r) => {
                  if (r === "pupper" || r === "openduck") {
                    setDevWaitlist((prev) => ({
                      ...prev,
                      [r === "openduck" ? "open-duck-mini" : "pupper-v3"]: true,
                    }));
                    setBookingStep(3);
                  } else {
                    const key =
                      r === "microduck"
                        ? "microduck-replica"
                        : r === "aloha"
                          ? "aloha-mini"
                          : r === "so101"
                            ? "so101-arm"
                            : "unitree-go2-pro";
                    setQuantities((prev) => ({
                      ...prev,
                      [key]: Math.max(1, prev[key] || 0),
                    }));
                    setBookingStep(0);
                  }
                  openShowcaseSection("book");
                }}
              />
            </div>
          </section>
        ) : activeTab === "events" ? (
          <PastEventsTab locale={locale} onBookSimilar={handleBookSimilar} />
        ) : (
          <>
            {/* 1. Full-Viewport Editorial Hero with Artistic Volumetric Light & Lidar Rings */}
            <section id="top" className="editorial-hero">
              <div className="hero-art-glow" aria-hidden="true" />
              <svg
                className="hero-radar-svg"
                viewBox="0 0 600 600"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="300" cy="300" r="260" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="4 8" />
                <circle cx="300" cy="300" r="195" stroke="currentColor" strokeOpacity="0.18" />
                <circle cx="300" cy="300" r="130" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 6" />
                <path d="M300 24V72M300 528V576M24 300H72M528 300H576" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
              </svg>
              <div className="hero-corner-marks" aria-hidden="true">
                <span className="corner tl" />
                <span className="corner tr" />
                <span className="corner bl" />
                <span className="corner br" />
              </div>
              <div key={scanTick} className="hero-scan-line" aria-hidden="true" />

              <div className="hero-stage-overlay">
                <div className="hero-editorial-row">
                  <h1 className="hero-display-word" aria-label="ROBO-HIRE">
                    <span className="hero-word-robo">ROBO</span>
                    <span className="hero-word-dash" aria-hidden="true" />
                    <span className="hero-word-hire">HIRE</span>
                  </h1>
                  <p className="hero-kicker-block">
                    <span className="hero-kicker-line" aria-hidden="true" />
                    <span className="events-kicker-dot" aria-hidden="true" />
                    <span>
                      {tLocale(locale, "ROBOT RENTAL FOR HONG KONG · BY AIRB", "香港機械人租賃 · AIRB")}
                    </span>
                    <span className="hero-kicker-line" aria-hidden="true" />
                  </p>
                </div>

                <div
                  className={`hero-robot-showcase ${heroDragging ? "dragging" : ""}`}
                  onPointerDown={onHeroPointerDown}
                  onPointerMove={onHeroPointerMove}
                  onPointerUp={finishHeroSwipe}
                  onPointerCancel={finishHeroSwipe}
                >
                  <button
                    type="button"
                    className="hero-nav-arrow prev"
                    aria-label={tLocale(locale, "Previous robot pair", "上一組機器人")}
                    onClick={() => stepHeroRobot(-1)}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>

                  <div
                    className="hero-photo-track hero-pair"
                    style={{
                      transform: heroDragX !== 0 ? `translate3d(${heroDragX}px, 0, 0)` : undefined,
                      transition: heroDragging ? "none" : "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {ROBOTS.slice(pairStart, pairStart + 2).map((robot, offset) => {
                      const idx = pairStart + offset;
                      const cadOnly = robot.id === "so101-arm";
                      return (
                        <div key={robot.id} className={`hero-member ${heroSlideDir > 0 ? "slide-from-right" : "slide-from-left"}`}>
                          <HeroRobot onReady={reportReady} id={toSimRobotId(robot.id)}
                            src={cadOnly ? "/images/so101-cad.png" : robot.image}
                            alt={cadOnly ? robot.name + " CAD" : pickText(robot.imageAlt, locale)} />
                          <button type="button" className="hero-member-name"
                            aria-pressed={idx === heroRobotIdx} onClick={() => selectHeroRobot(idx)}>
                            {!cadOnly && <img src={robot.image} alt="" draggable={false} />}
                            {robot.name}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="hero-nav-arrow next"
                    aria-label={tLocale(locale, "Next robot pair", "下一組機器人")}
                    onClick={() => stepHeroRobot(1)}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>

                <div className="hero-bottom-dock">
                  <div className="glass-pill" role="tablist" aria-label="Switch featured robot">
                    {ROBOTS.map((r, idx) => (
                      <button
                        key={r.id}
                        type="button"
                        role="tab"
                        aria-selected={heroRobotIdx === idx}
                        className={`pill-switch-btn ${heroRobotIdx === idx ? "active" : ""}`}
                        onClick={() => selectHeroRobot(idx)}
                      >
                        {heroRobotIdx === idx && <span className="pill-blue-dot" aria-hidden="true" />}
                        {r.name}
                        {r.status === "developing" && (
                          <span className="pill-dev-tag">{tLocale(locale, "Dev", "開發中")}</span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div
                    className="hero-cta-row"
                    style={{ display: "inline-flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}
                  >
                    <button
                      type="button"
                      className="hero-action-pill secondary-pill"
                      onClick={() => openMujocoTab(toSimRobotId(heroRobot.id))}
                    >
                      <span>{tLocale(locale, "3D Lineup Sim", "4 機 3D 模擬")}</span>
                      <span className="pill-arrow-circle" aria-hidden="true">
                        ▶
                      </span>
                    </button>
                    <a
                      href="#book"
                      className="hero-action-pill"
                      onClick={(e) => {
                        e.preventDefault();
                        if (heroRobot.status === "developing") {
                          setDevWaitlist((prev) => ({ ...prev, [heroRobot.id]: true }));
                          setBookingStep(3);
                        } else {
                          setQuantities((prev) => ({
                            ...prev,
                            [heroRobot.id]: Math.max(1, prev[heroRobot.id] || 0),
                          }));
                          setBookingStep(0);
                        }
                        openShowcaseSection("book");
                      }}
                    >
                      <span>
                        {heroRobot.status === "developing"
                          ? tLocale(locale, `Waitlist ${heroRobot.name}`, `查詢 ${heroRobot.name}`)
                          : tLocale(locale, `Rent ${heroRobot.name}`, `租借 ${heroRobot.name}`)}
                      </span>
                      <span className="pill-arrow-circle" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Artistic Kinetic Editorial Ribbon */}
            <div className="kinetic-ribbon" aria-hidden="true">
              <div className="kinetic-track">
                {[...KINETIC_ITEMS, ...KINETIC_ITEMS, ...KINETIC_ITEMS, ...KINETIC_ITEMS].map(
                  (label, i) => (
                    <span
                      key={i}
                      className={`kinetic-word ${i % 2 === 1 ? "kinetic-outline" : ""}`}
                    >
                      {label}
                      <span className="kinetic-sep">◆</span>
                    </span>
                  )
                )}
              </div>
            </div>

            {/* 2. Past Events — Photo-Only Horizontal Auto-Looping Gallery */}
            <PastEventsTab
              locale={locale}
              embedded
              onBookSimilar={handleBookSimilar}
              onOpenEvents={openEventsTab}
            />

            {/* 3. Rent a Robot — Guided Step-by-Step Rental Section */}
            <section id="book" className="section">
              <div className="container">
                <div className="section-top rent-header-row">
                  <div className="events-heading-stack">
                    <span className="events-kicker mono">
                      <span className="events-kicker-dot" aria-hidden="true" />
                      {tLocale(locale, "CUSTOM HKD QUOTE", "度身港幣報價")}
                    </span>
                    <h2 className="events-eye-title">
                      {locale === "en" ? (
                        <>
                          RENT <span className="events-eye-accent">A ROBOT</span>
                        </>
                      ) : (
                        <>
                          {tLocale(locale, "", "租借")}
                          <span className="events-eye-accent">{tLocale(locale, "", "機械人")}</span>
                        </>
                      )}
                    </h2>
                  </div>
                  <span className="mono rent-step-counter">
                    {tLocale(locale, `STEP 0${bookingStep + 1} / 04`, `步驟 0${bookingStep + 1} / 04`)}
                  </span>
                </div>

                {/* Full-width Guided Steps Tab Bar */}
                <div
                  className="rent-stepper"
                  role="tablist"
                  aria-label={tLocale(locale, "Rental steps", "租借步驟")}
                >
                  <div
                    className="rent-stepper-progress"
                    style={{ width: `${((bookingStep + 1) / 4) * 100}%` }}
                    aria-hidden="true"
                  />
                  {wizardSteps.map((s) => {
                    const isActive = bookingStep === s.idx;
                    const isDone = bookingStep > s.idx;
                    return (
                      <button
                        key={s.idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`rent-step-tab ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
                        onClick={() => setBookingStep(s.idx)}
                      >
                        <span className="rent-step-badge mono" aria-hidden="true">
                          {isDone ? "✓" : s.num}
                        </span>
                        <span className="rent-step-text">
                          <span className="rent-step-label">{pickText(s, locale)}</span>
                          <span className="rent-step-meta mono">{s.meta}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className={`book-grid ${showSummary ? "" : "book-grid-single"}`}>
                  <div className="fl-surface book-panel">
                    <div className="fl-overlay" aria-hidden="true" />

                    {/* Step 01: Robots */}
                    {bookingStep === 0 && (
                      <div className="wizard-pane">
                        <h3 className="wizard-q">{tLocale(locale, "Robots", "機械人")}</h3>
                        <div className="picker-list">
                          {RENTAL_ROBOTS.map((r) => {
                            const qty = quantities[r.id] || 0;
                            const isOn = qty > 0;
                            return (
                              <div
                                key={r.id}
                                className={`picker-row ${isOn ? "active" : ""}`}
                              >
                                <div className="picker-left">
                                  <div className="picker-thumb-box">
                                    <img src={r.image} alt="" className="picker-thumb" />
                                  </div>
                                  <div>
                                    <strong style={{ display: "block", fontSize: "0.95rem" }}>
                                      {locale === "en" ? r.name : (locale === "zh-cn" ? toSimplified(r.zhName) : r.zhName)}
                                    </strong>
                                    <span
                                      className="mono"
                                      style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}
                                    >
                                      {ROBOT_HEIGHT_BADGE[r.id]} ·{" "}
                                      {tLocale(locale, "Ready", "供應中")}
                                    </span>
                                  </div>
                                </div>

                                <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                                  {isOn && (
                                    <div className="qty-control" aria-label={`${r.name} quantity`}>
                                      <button
                                        type="button"
                                        className="qty-btn"
                                        onClick={() => adjustQty(r.id, -1)}
                                        aria-label={`Decrease ${r.name} quantity`}
                                      >
                                        −
                                      </button>
                                      <span className="qty-val mono tabular">{qty}</span>
                                      <button
                                        type="button"
                                        className="qty-btn"
                                        onClick={() => adjustQty(r.id, 1)}
                                        aria-label={`Increase ${r.name} quantity`}
                                      >
                                        +
                                      </button>
                                    </div>
                                  )}

                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isOn}
                                    className={`toggle-switch ${isOn ? "on" : ""}`}
                                    onClick={() => toggleRobotInEstimator(r.id)}
                                    aria-label={r.name}
                                  >
                                    <span className="toggle-knob" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Step 02: Date */}
                    {bookingStep === 1 && (
                      <div className="wizard-pane">
                        <h3 className="wizard-q">{tLocale(locale, "Schedule", "日期")}</h3>

                        <div className="tier-row" role="radiogroup" aria-label="Duration">
                          {DURATION_TIERS.map((tier) => (
                            <button
                              key={tier.id}
                              type="button"
                              role="radio"
                              aria-checked={durationTier === tier.id}
                              className={`tier-chip ${durationTier === tier.id ? "active" : ""}`}
                              onClick={() => handleTierSwitch(tier.id)}
                            >
                              <strong style={{ display: "block", fontSize: "0.9rem" }}>
                                {tier.id === "half-day"
                                  ? tLocale(locale, "Half-Day", "半日")
                                  : tier.id === "full-day"
                                    ? tLocale(locale, "Full-Day", "全日")
                                    : tLocale(locale, "Multi-Day", "多日")}
                              </strong>
                              <span
                                className="mono"
                                style={{ fontSize: "0.74rem", color: "var(--ink-secondary)" }}
                              >
                                {tier.id === "half-day"
                                  ? "4h"
                                  : tier.id === "full-day"
                                    ? "8h"
                                    : "2+d"}
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="event-type-pills" role="radiogroup" aria-label="Event type">
                          {EVENT_TYPE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={eventType === opt.id}
                              className={`event-type-pill ${eventType === opt.id ? "active" : ""}`}
                              onClick={() => setEventType((prev) => (prev === opt.id ? "" : opt.id))}
                            >
                              {pickText(opt, locale)}
                            </button>
                          ))}
                        </div>

                        <div className="form-grid">
                          <div className="field">
                            <label htmlFor="event-start-date">
                              {tLocale(locale, "Start (DD/MM/YY)", "開始日期 (DD/MM/YY)")}
                            </label>
                            <div
                              className={`date-picker-shell ${startDate ? "has-value" : ""}`}
                              onClick={() => {
                                const el = startDateInputRef.current;
                                if (!el) return;
                                el.focus();
                                try {
                                  el.showPicker?.();
                                } catch {
                                  // Fallback for browsers without showPicker
                                }
                              }}
                            >
                              <span className="date-picker-display mono tabular">
                                {formatDateDMY(startDate) || "DD/MM/YY"}
                              </span>
                              <svg
                                className="date-picker-icon"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                              </svg>
                              <input
                                ref={startDateInputRef}
                                id="event-start-date"
                                type="date"
                                className="date-picker-native"
                                value={startDate}
                                onClick={(e) => {
                                  try {
                                    e.currentTarget.showPicker?.();
                                  } catch {
                                    // ignore
                                  }
                                }}
                                onChange={(e) => {
                                  const next = e.target.value;
                                  setStartDate(next);
                                  if (durationTier !== "multi-day" || !endDate || next > endDate) {
                                    setEndDate(next);
                                  }
                                }}
                              />
                            </div>
                          </div>
                          <div className="field">
                            <label htmlFor="event-end-date">
                              {tLocale(locale, "End (DD/MM/YY)", "結束日期 (DD/MM/YY)")}
                            </label>
                            <div
                              className={`date-picker-shell ${(durationTier === "multi-day" ? endDate : startDate) ? "has-value" : ""} ${durationTier !== "multi-day" ? "disabled" : ""}`}
                              onClick={() => {
                                if (durationTier !== "multi-day") return;
                                const el = endDateInputRef.current;
                                if (!el) return;
                                el.focus();
                                try {
                                  el.showPicker?.();
                                } catch {
                                  // Fallback
                                }
                              }}
                            >
                              <span className="date-picker-display mono tabular">
                                {formatDateDMY(durationTier === "multi-day" ? endDate : startDate) || "DD/MM/YY"}
                              </span>
                              <svg
                                className="date-picker-icon"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                              </svg>
                              <input
                                ref={endDateInputRef}
                                id="event-end-date"
                                type="date"
                                className="date-picker-native"
                                min={startDate || undefined}
                                value={durationTier === "multi-day" ? endDate : startDate}
                                disabled={durationTier !== "multi-day"}
                                onClick={(e) => {
                                  if (durationTier !== "multi-day") return;
                                  try {
                                    e.currentTarget.showPicker?.();
                                  } catch {
                                    // ignore
                                  }
                                }}
                                onChange={(e) => setEndDate(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 03: Support */}
                    {bookingStep === 2 && (
                      <div className="wizard-pane">
                        <h3 className="wizard-q">{tLocale(locale, "Support", "支援")}</h3>
                        <div className="picker-list">
                          {ADDONS.map((addon) => {
                            const isRequired = Boolean(addon.required);
                            const checked = isRequired || Boolean(selectedAddons[addon.id]);
                            return (
                              <div
                                key={addon.id}
                                className={`picker-row ${checked ? "active" : ""}`}
                              >
                                <div>
                                  <strong style={{ display: "block", fontSize: "0.94rem" }}>
                                    {pickText(addon.name, locale)}
                                  </strong>
                                  <span
                                    className="mono"
                                    style={{ fontSize: "0.74rem", color: "var(--ink-secondary)" }}
                                  >
                                    {isRequired
                                      ? tLocale(locale, "Included · Required", "預設包含 · 必須")
                                      : tLocale(locale, "Optional", "選配")}
                                  </span>
                                </div>
                                {isRequired ? (
                                  <span className="addon-included-badge mono">
                                    {tLocale(locale, "Included", "已包含")}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={checked}
                                    className={`toggle-switch ${checked ? "on" : ""}`}
                                    onClick={() =>
                                      setSelectedAddons((prev) => ({
                                        ...prev,
                                        [addon.id]: !prev[addon.id],
                                      }))
                                    }
                                    aria-label={pickText(addon.name, locale)}
                                  >
                                    <span className="toggle-knob" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Step 04: Contact */}
                    {bookingStep === 3 && (
                      <div className="wizard-pane">
                        <h3 className="wizard-q">{tLocale(locale, "Contact", "聯絡")}</h3>
                        <form ref={formRef} onSubmit={handleBookingSubmit} className="form-grid" noValidate>
                          <div className="field">
                            <label htmlFor="contact-name">{tLocale(locale, "Name *", "姓名 *")}</label>
                            <input
                              id="contact-name"
                              name="name"
                              type="text"
                              required
                              autoComplete="name"
                              data-error="name-error"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              placeholder={tLocale(locale, "Ms. Chan", "陳老師")}
                            />
                            <div id="name-error" className="error-msg">
                              {tLocale(locale, "Required.", "必填。")}
                            </div>
                          </div>

                          <div className="field">
                            <label htmlFor="contact-org">{tLocale(locale, "Org", "機構")}</label>
                            <input
                              id="contact-org"
                              name="organization"
                              type="text"
                              autoComplete="organization"
                              value={organization}
                              onChange={(e) => setOrganization(e.target.value)}
                              placeholder={tLocale(locale, "Optional", "選填")}
                            />
                          </div>

                          <div className="field">
                            <label htmlFor="contact-email">{tLocale(locale, "Email *", "電郵 *")}</label>
                            <input
                              id="contact-email"
                              name="email"
                              type="email"
                              required
                              autoComplete="email"
                              data-error="email-error"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="name@school.edu.hk"
                            />
                            <div id="email-error" className="error-msg">
                              {tLocale(locale, "Invalid email.", "電郵無效。")}
                            </div>
                          </div>

                          <div className="field">
                            <label htmlFor="contact-phone">{tLocale(locale, "Phone *", "電話 *")}</label>
                            <input
                              id="contact-phone"
                              name="tel"
                              type="tel"
                              required
                              minLength={8}
                              autoComplete="tel"
                              data-error="phone-error"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+852 9XXX XXXX"
                            />
                            <div id="phone-error" className="error-msg">
                              {tLocale(locale, "8+ digits.", "最少 8 位數字。")}
                            </div>
                          </div>

                          <div className="field full">
                            <label htmlFor="event-notes">{tLocale(locale, "Notes", "備註")}</label>
                            <input
                              id="event-notes"
                              type="text"
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder={tLocale(locale, "District, audience...", "地區、人數...")}
                            />
                          </div>

                          <div className="field full">
                            <button type="submit" className="btn btn-primary">
                              {tLocale(locale, "Confirm & Create Ref", "確認並產生編號")}
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Step Wizard Prev / Next Bar */}
                    <div className="wizard-nav">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={bookingStep === 0}
                        onClick={() => setBookingStep((s) => Math.max(0, s - 1) as BookingStep)}
                      >
                        ← {tLocale(locale, "Back", "上一步")}
                      </button>

                      <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                        {bookingStep + 1} / 4
                      </span>

                      {bookingStep < 3 ? (
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          onClick={() => setBookingStep((s) => Math.min(3, s + 1) as BookingStep)}
                        >
                          {tLocale(locale, "Next →", "下一步 →")}
                        </button>
                      ) : showSummary ? (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-whatsapp btn-sm"
                        >
                          WhatsApp ↗
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          onClick={() => formRef.current?.requestSubmit()}
                        >
                          {tLocale(locale, "View Summary →", "查看摘要 →")}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clean Custom-Quote Summary — Revealed only after Step 04 info is filled */}
                  {showSummary && (
                  <aside className="quote-card" aria-label={tLocale(locale, "Booking summary", "預約摘要")}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span
                        className="mono"
                        style={{ fontSize: "0.74rem", color: "var(--blue)", fontWeight: 600 }}
                      >
                        {tLocale(locale, "SUMMARY", "摘要")}
                      </span>
                      <span className="mono tabular" style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                        {selection.totalUnits} {tLocale(locale, "unit(s)", "部")}
                      </span>
                    </div>

                    <div className="quote-lines">
                      {!hasSelection ? (
                        <span style={{ color: "var(--ink-muted)" }}>
                          {tLocale(locale, "Select robots in 01.", "於 01 選擇機械人。")}
                        </span>
                      ) : (
                        <>
                          {selection.robotLines.map((l) => (
                            <div key={l.robot.id} className="quote-line">
                              <span>{l.robot.name}</span>
                              <strong className="mono tabular">× {l.qty}</strong>
                            </div>
                          ))}
                          {activeWaitlistRobots.map((r) => (
                            <div key={r.id} className="quote-line" style={{ color: "#b45309" }}>
                              <span>{r.name}</span>
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => setDevWaitlist(prev => ({ ...prev, [r.id]: false }))}>
                                {tLocale(locale, "Remove", "移除")}
                              </button>
                              <span className="mono">{tLocale(locale, "Waitlist", "早鳥")}</span>
                            </div>
                          ))}
                        </>
                      )}

                      {selection.addonLines.map((a) => (
                        <div key={a.id} className="quote-line" style={{ color: "var(--ink-secondary)" }}>
                          <span>+ {pickText(a.name, locale)}</span>
                          <span className="mono">✓</span>
                        </div>
                      ))}
                    </div>

                    <div className="quote-total-row">
                      <span style={{ fontWeight: 500 }}>{tLocale(locale, "Quote", "報價")}</span>
                      <span className="quote-custom-tag mono">
                        {tLocale(locale, "Custom", "度身報價")}
                      </span>
                    </div>

                    <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--ink-muted)" }} className="mono tabular">
                      {(() => {
                        const s = formatDateDMY(startDate);
                        const e = formatDateDMY(endDate);
                        if (durationTier === "multi-day") {
                          return s && e
                            ? `${s} → ${e} (${rentalDays}d)`
                            : s
                              ? `${s} · Multi-Day`
                              : tLocale(locale, "Multi-Day · DD/MM/YY", "多日 · DD/MM/YY");
                        }
                        const dur =
                          durationTier === "half-day"
                            ? "4h"
                            : durationTier === "full-day"
                              ? "8h"
                              : "";
                        if (s && dur) return `${s} · ${dur}`;
                        if (s) return s;
                        if (dur) return `${dur} · DD/MM/YY`;
                        return tLocale(locale, "Date: DD/MM/YY", "日期：DD/MM/YY");
                      })()}
                    </p>

                    {submittedRef && (
                      <div className="quote-confirm-banner" role="status">
                        <strong>#{submittedRef}</strong>
                      </div>
                    )}

                    <div className="quote-actions">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp"
                      >
                        {tLocale(locale, "WhatsApp ↗", "WhatsApp 發送 ↗")}
                      </a>
                      <a href={mailtoHref} className="btn btn-outline">
                        {tLocale(locale, "Email", "電郵查詢")}
                      </a>
                      <button type="button" className="btn btn-outline btn-sm" onClick={handleCopySummary}>
                        {copiedSummary
                          ? tLocale(locale, "Copied ✓", "已複製 ✓")
                          : tLocale(locale, "Copy", "複製")}
                      </button>
                    </div>
                  </aside>
                  )}
                </div>
              </div>
            </section>

            {/* 4. Compact Fleet Section (Small Strip by Default, Expandable) */}
            <section id="fleet" className="section fleet-compact-section">
              <div className="container">
                <div className="section-top" style={{ marginBottom: "22px" }}>
                  <div className="events-heading-stack">
                    <span className="events-kicker mono">
                      <span className="events-kicker-dot" aria-hidden="true" />
                      {tLocale(locale, "READY FOR DEPLOYMENT", "隨時出動")}
                    </span>
                    <h2 className="events-eye-title">
                      {locale === "en" ? (
                        <>
                          OUR <span className="events-eye-accent">FLEET</span>
                        </>
                      ) : (
                        <>
                          {tLocale(locale, "", "機械人")}
                          <span className="events-eye-accent">{tLocale(locale, "", "陣容")}</span>
                        </>
                      )}
                    </h2>
                  </div>
                  <div style={{ display: "inline-flex", gap: "8px", alignItems: "center" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openMujocoTab("go2")}
                    >
                      {tLocale(locale, "3D Lineup ▶", "3D 尺寸 ▶")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-expanded={fleetExpanded}
                      onClick={() => setFleetExpanded((v) => !v)}
                    >
                      {fleetExpanded
                        ? tLocale(locale, "Compact ↑", "精簡 ↑")
                        : tLocale(locale, "More ↓", "詳情 ↓")}
                    </button>
                  </div>
                </div>

                {!fleetExpanded ? (
                  <div className="fleet-compact-strip">
                    {ROBOTS.map((robot) => {
                      const isDeveloping = robot.status === "developing";
                      return (
                        <div
                          key={robot.id}
                          className={`fl-surface fleet-mini-card ${isDeveloping ? "developing" : ""}`}
                        >
                          <div className="fl-overlay" aria-hidden="true" />
                          <div className="fleet-mini-thumb">
                            <img src={robot.image} alt={pickText(robot.imageAlt, locale)} loading="lazy" />
                          </div>
                          <div className="fleet-mini-info">
                            <div className="fleet-mini-top">
                              <strong>{robot.name}</strong>
                              <span className="mono fleet-mini-h">{ROBOT_HEIGHT_BADGE[robot.id]}</span>
                            </div>
                            <span className="mono fleet-mini-price">
                              {isDeveloping
                                ? tLocale(locale, "● Developing", "● 開發中")
                                : tLocale(locale, "Ready", "供應中")}
                            </span>
                            <div className="fleet-mini-actions">
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => openMujocoTab(toSimRobotId(robot.id))}
                              >
                                3D
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => setActiveSpecRobot(robot)}
                              >
                                {tLocale(locale, "Specs", "規格")}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="fleet-grid">
                    {ROBOTS.map((robot, idx) => {
                      const isDeveloping = robot.status === "developing";
                      const selectedQty = quantities[robot.id] || 0;
                      const isSelected = !isDeveloping && selectedQty > 0;
                      return (
                        <article
                          key={robot.id}
                          className={`fl-surface fleet-card reveal-card ${isSelected ? "selected" : ""} ${isDeveloping ? "developing" : ""}`}
                        >
                          <div className="fl-overlay" aria-hidden="true" />
                          <div className="fleet-media">
                            <img src={robot.image} alt={pickText(robot.imageAlt, locale)} loading="lazy" />
                            <span className="fleet-index mono">
                              0{idx + 1} · {ROBOT_HEIGHT_BADGE[robot.id]}
                            </span>
                            {isDeveloping && (
                              <span className="fleet-status-badge mono">
                                <span className="dev-pulse-dot" aria-hidden="true" />
                                {tLocale(locale, "Developing", "開發中")}
                              </span>
                            )}
                          </div>

                          <div className="fleet-body">
                            <h3 className="fleet-name">
                              {locale === "en" ? robot.name : (locale === "zh-cn" ? toSimplified(robot.zhName) : robot.zhName)}
                            </h3>
                            <p className="fleet-meta">
                              {robot.idealFor.map((t) => pickText(t, locale)).join(" · ")}
                            </p>

                            <div className="fleet-footer">
                              <span className={`fleet-price mono ${isDeveloping ? "fleet-price-dev" : ""}`}>
                                {isDeveloping
                                  ? tLocale(locale, "Developing", "開發中")
                                  : tLocale(locale, "Custom Quote", "度身報價")}
                              </span>
                              <div className="fleet-btns">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => openMujocoTab(toSimRobotId(robot.id))}
                                >
                                  3D
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setActiveSpecRobot(robot)}
                                >
                                  {tLocale(locale, "Specs", "規格")}
                                </button>
                                {isDeveloping ? (
                                  <button
                                    type="button"
                                    className="btn btn-dark btn-sm"
                                    onClick={() => {
                                      setDevWaitlist((prev) => ({ ...prev, [robot.id]: true }));
                                      setBookingStep(3);
                                      openShowcaseSection("book");
                                    }}
                                  >
                                    {tLocale(locale, "Waitlist ↗", "查詢 ↗")}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-dark"}`}
                                    onClick={() => {
                                      toggleRobotInEstimator(robot.id);
                                      openShowcaseSection("book");
                                    }}
                                  >
                                    {isSelected
                                      ? tLocale(locale, `Added (${selectedQty})`, `已選 (${selectedQty})`)
                                      : tLocale(locale, "+ Select", "+ 選擇")}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* 5. Minimal FAQ */}
            <section id="faq" className="section">
              <div className="container">
                <div className="section-top" style={{ marginBottom: "22px" }}>
                  <div className="events-heading-stack">
                    <span className="events-kicker mono">
                      <span className="events-kicker-dot" aria-hidden="true" />
                      {tLocale(locale, "BEFORE YOU BOOK", "預訂須知")}
                    </span>
                    <h2 className="events-eye-title">
                      {locale === "en" ? (
                        <>
                          COMMON <span className="events-eye-accent">QUESTIONS</span>
                        </>
                      ) : (
                        <>
                          {tLocale(locale, "", "常見")}
                          <span className="events-eye-accent">{tLocale(locale, "", "問題")}</span>
                        </>
                      )}
                    </h2>
                  </div>
                </div>

                <div className="faq-list">
                  {FAQS.map((faq, idx) => (
                    <details key={idx} className="faq-item">
                      <summary>
                        <span>{pickText(faq.question, locale)}</span>
                        <span className="faq-plus" aria-hidden="true">
                          +
                        </span>
                      </summary>
                      <p className="faq-body">{pickText(faq.answer, locale)}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-accent-bar" aria-hidden="true" />
        <div className="container">
          <div className="footer-grid">
            {/* Brand Column */}
            <div className="footer-brand-col">
              <a
                href="#top"
                className="footer-brand-lockup"
                onClick={(e) => {
                  e.preventDefault();
                  openShowcaseSection("top");
                }}
              >
                <RoboHireMark size={38} />
                <RoboHireWordmark height={18} />
              </a>
              <p className="footer-parent-line">
                {tLocale(locale, "AIRB — Applied Intelligent Robotics Base", "AIRB 應用智能機械人基地")}
              </p>
              <div className="footer-region-pill mono">
                <span className="events-kicker-dot" aria-hidden="true" />
                <span>
                  {tLocale(locale, "HONG KONG · HK ISLAND · KOWLOON · NT", "香港全區 · 港島 · 九龍 · 新界")}
                </span>
              </div>
            </div>

            {/* Navigation Column */}
            <div className="footer-nav-col">
              <span className="footer-col-label mono">
                {tLocale(locale, "EXPLORE", "瀏覽")}
              </span>
              <nav className="footer-nav-links" aria-label={tLocale(locale, "Footer navigation", "頁尾導覽")}>
                <button type="button" onClick={() => openShowcaseSection("top")}>
                  <span>{tLocale(locale, "Home", "首頁")}</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button type="button" onClick={() => openMujocoTab()}>
                  <span>{tLocale(locale, "3D Simulator", "3D 模擬器")}</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button type="button" onClick={openEventsTab}>
                  <span>{tLocale(locale, "Robots in Action", "機械人實戰現場")}</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button type="button" onClick={() => openShowcaseSection("book")}>
                  <span>{tLocale(locale, "Rent a Robot", "租借機械人")}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </nav>
            </div>

            {/* Direct Contact Column */}
            <div className="footer-contact-col">
              <span className="footer-col-label mono">
                {tLocale(locale, "DIRECT CONTACT", "即時聯絡")}
              </span>
              <div className="footer-contact-cards">
                <a
                  href={`https://wa.me/${SITE_CONFIG.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-contact-card"
                >
                  <span className="footer-contact-icon whatsapp" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                  </span>
                  <span className="footer-contact-text">
                    <span className="footer-contact-kicker mono">WhatsApp</span>
                    <strong className="mono tabular">{SITE_CONFIG.whatsappDisplay}</strong>
                  </span>
                </a>

                <a href={`mailto:${SITE_CONFIG.email}`} className="footer-contact-card">
                  <span className="footer-contact-icon email" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <span className="footer-contact-text">
                    <span className="footer-contact-kicker mono">Email</span>
                    <strong className="mono">{SITE_CONFIG.email}</strong>
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom mono">
            <span>© 2026 ROBO-HIRE · AIRB — Applied Intelligent Robotics Base</span>
            <div className="footer-crawler-links" aria-label="Machine-readable endpoints">
              <a href="/llms.txt">llms</a>
              <span aria-hidden="true">·</span>
              <a href="/sitemap.xml">sitemap</a>
              <span aria-hidden="true">·</span>
              <a href="/robots.txt">robots</a>
            </div>
          </div>
        </div>
      </footer>

      <RobotSpecDialog
        robot={activeSpecRobot}
        locale={locale}
        isSelected={activeSpecRobot ? (quantities[activeSpecRobot.id] || 0) > 0 : false}
        onClose={() => setActiveSpecRobot(null)}
        onToggleSelect={(id) => toggleRobotInEstimator(id)}
      />

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={tLocale(locale, "Back to top", "返回頂部")}
          title={tLocale(locale, "Back to top", "返回頂部")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </button>
      )}

      <LocalAiAssistant
        locale={locale}
        onOpenSim={(r) => openMujocoTab(r)}
        onOpenEvents={openEventsTab}
        onApplyQuote={(patch) => {
          if (patch.quantities) {
            setQuantities((prev) => ({ ...prev, ...patch.quantities }));
          }
          if (patch.tier) {
            handleTierSwitch(patch.tier);
          }
          if (patch.addons) {
            setSelectedAddons((prev) => ({ ...prev, ...patch.addons }));
          }
          if (patch.note) {
            if (patch.note.includes("Pupper")) {
              setDevWaitlist((prev) => ({ ...prev, "pupper-v3": true }));
            }
            if (patch.note.includes("Open Duck")) {
              setDevWaitlist((prev) => ({ ...prev, "open-duck-mini": true }));
            }
            setNotes((prev) => (prev.includes(patch.note!) ? prev : `${prev ? `${prev}\n` : ""}${patch.note}`));
          }
          setBookingStep(patch.note ? 3 : 0);
          openShowcaseSection("book");
        }}
      />
    </>
  );
}
