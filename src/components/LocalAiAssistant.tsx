"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  DURATION_TIERS,
  DurationTierId,
  Locale,
  PAST_EVENTS,
  ROBOTS,
  SITE_CONFIG,
} from "@/config/site";
import { SimRobotId } from "@/components/UnitreeGo2MujocoSim";
import { RoboHireMark } from "@/components/RoboHireMark";
import { tLocale, toSimplified } from "@/utils/zhConvert";

interface AssistantAction {
  label: string;
  type: "sim" | "book" | "events" | "apply-quote";
  simRobot?: SimRobotId;
  quotePatch?: {
    quantities?: Record<string, number>;
    tier?: DurationTierId;
    addons?: Record<string, boolean>;
    note?: string;
  };
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  actions?: AssistantAction[];
}

interface LocalAiAssistantProps {
  locale: Locale;
  onOpenSim: (robot?: SimRobotId) => void;
  onOpenEvents: () => void;
  onApplyQuote: (patch: {
    quantities?: Record<string, number>;
    tier?: DurationTierId;
    addons?: Record<string, boolean>;
    note?: string;
  }) => void;
}

function answerLocally(rawQuery: string, locale: Locale): { text: string; actions?: AssistantAction[] } {
  const q = rawQuery.toLowerCase().trim();
  const isZh = locale !== "en" || /[\u4e00-\u9fff]/.test(q);

  const hasGo2 = /go2|unitree|機械狗|四足狗|dog/.test(q);
  const hasDuck = /duck|microduck|鴨|雙足/.test(q);
  const hasAloha = /aloha|dual.?arm|雙臂/.test(q);
  const hasSo101 = /so.?101|robot.?arm|arm|機械臂|夾糖/.test(q);
  const hasPupper = /pupper|developing|開發中/.test(q);
  const hasAnyRobot = hasGo2 || hasDuck || hasAloha || hasSo101;

  const hasDurationOrQty =
    /half|full|multi|4h|8h|day|days|半日|全日|多日|兩日|三日/.test(q) ||
    /\b[1-5]\s*(x|×|unit|robot|go2|duck|microduck|aloha|台|部|隻)/.test(q);
  const hasPrice =
    /price|cost|rate|how much|hk\$|hkd|quote|budget|fee|價|幾錢|報價|收費|租金/.test(q) ||
    (hasAnyRobot && hasDurationOrQty);
  const hasSize = /size|big|tall|height|compare|scale|dimension|weight|幾高|幾大|尺寸|重量|比較/.test(q);
  const hasSchool = /kindergarten|primary|secondary|school|steam|stem|student|kid|child|edb|學校|幼稚園|小學|中學|學生|津貼/.test(q);
  const hasParty = /party|birthday|wedding|family|派對|生日|親子/.test(q);
  const hasExpo = /expo|exhibition|booth|mall|corporate|trade|展覽|展位|商場|企業/.test(q);
  const hasEvent = /past|event|case|history|portfolio|之前|過往|活動|案例/.test(q);
  const hasSafety = /safe|safety|operator|insurance|space|floor|安全|操作員|場地/.test(q);
  const hasBook = /book|reserve|advance|lead time|contact|whatsapp|email|invoice|預約|查詢|聯絡|發票/.test(q);
  const hasSim = /sim|mujoco|3d|roll|action|trick|move|walk|模擬|翻滾|動作/.test(q);

  // 1. Pupper V3 (Developing)
  if (hasPupper && !hasPrice) {
    return {
      text: isZh
        ? "Pupper V3 目前處於開發測試階段（25 cm 高、3 kg、12 個無刷電機、Raspberry Pi 5、4 吋表情屏幕）。你可以在 3D 模擬器預覽其尺寸與動作，或登記早鳥查詢。"
        : "Pupper V3 is currently in development (25 cm tall, 3 kg, 12 brushless actuators, Raspberry Pi 5, 4\" LCD face). Preview its 1:1 scale and trot in our 3D simulator, or join the waitlist.",
      actions: [
        { label: isZh ? "3D 預覽 Pupper ▶" : "Preview Pupper in 3D ▶", type: "sim", simRobot: "pupper" },
        {
          label: isZh ? "登記早鳥查詢 ↗" : "Join Waitlist ↗",
          type: "apply-quote",
          quotePatch: { note: "Interested in Pupper V3 (Developing) early-access pilot." },
        },
      ],
    };
  }

  // 2. Custom Quote Builder (No hardcoded default pricing)
  if (hasPrice) {
    const tier: DurationTierId =
      /half|4h|4 hour|半日/.test(q)
        ? "half-day"
        : /multi|2 day|3 day|week|多日|兩日|三日/.test(q)
          ? "multi-day"
          : "full-day";
    const tierLabel = DURATION_TIERS.find((t) => t.id === tier)!.name[isZh ? "zh" : "en"];

    const matchedRobots = ROBOTS.filter(
      (r) =>
        r.status !== "developing" &&
        ((r.id === "unitree-go2-pro" && hasGo2) ||
          (r.id === "microduck-replica" && hasDuck) ||
          (r.id === "aloha-mini" && hasAloha) ||
          (r.id === "so101-arm" && hasSo101))
    );

    if (matchedRobots.length > 0) {
      const qtyMatch = q.match(/\b([1-5])\s*(x|×|unit|robot|go2|duck|microduck|aloha|台|部|隻)?/);
      const qty = qtyMatch ? Math.min(5, Math.max(1, Number(qtyMatch[1]))) : 1;
      const includeOp = /operator|staff|tech|操作員|駐場/.test(q);
      const includeWorkshop = /workshop|steam|導師|工作坊/.test(q);
      const includeDelivery = /deliver|transport|setup|運送|安裝/.test(q);

      const patchQty: Record<string, number> = {
        "unitree-go2-pro": 0,
        "microduck-replica": 0,
        "aloha-mini": 0,
        "so101-arm": 0,
      };
      const parts: string[] = [];
      for (const r of matchedRobots) {
        patchQty[r.id] = qty;
        parts.push(`${qty}× ${r.name}`);
      }
      if (includeOp) parts.push(isZh ? "駐場操作員" : "On-Site Operator");
      if (includeWorkshop) parts.push(isZh ? "STEAM 工作坊" : "STEAM Workshop");
      if (includeDelivery) parts.push(isZh ? "專車運送" : "HK Delivery");

      return {
        text: isZh
          ? `已為你準備度身報價配置（${tierLabel}）：${parts.join(" + ")}。所有活動均按場地、時長及學校／企業需求提供正式報價單。`
          : `Ready to pre-fill your custom quote (${tierLabel}): ${parts.join(" + ")}. Pricing is tailored per venue, duration, and school/event needs.`,
        actions: [
          {
            label: isZh ? "套用至預約表單 ↗" : "Apply to Booking ↗",
            type: "apply-quote",
            quotePatch: {
              quantities: patchQty,
              tier,
              addons: {
                operator: includeOp,
                "robotics-talk": includeWorkshop,
                logistics: includeDelivery,
              },
            },
          },
        ],
      };
    }

    return {
      text: isZh
        ? "我們提供半日（4 小時）、全日（8 小時）及多日展覽方案，並按機械人組合、場地與是否需要駐場操作員／STEAM 導師提供度身正式報價單。請先在下方選擇機械人與日期！"
        : "We offer Half-Day (4h), Full-Day (8h), and Multi-Day rentals with custom HKD quotations tailored to your robot lineup, venue, and on-site support needs. Pick your robots & dates below for an instant inquiry.",
      actions: [{ label: isZh ? "開始選擇 ↗" : "Start Booking ↗", type: "book" }],
    };
  }

  // 3. Size & Tallest-to-Shortest Comparison
  if (hasSize || hasSim) {
    return {
      text: isZh
        ? "全部 4 款機械人已按 1:1 高度由高至矮排列於 3D 模擬器（旁配 1.7m / 1.25m 參考人形機械人）：\n1. Aloha Mini — 1.06 m（雙臂抓取、升降、底盤遙控）\n2. Unitree Go2 Pro — 0.40 m（四足步態、深蹲、揮手、伸展）\n3. Microduck Replica — 0.27 m（步行、翻滾起身、跳躍、蹲下、打招呼）\n4. Pupper V3（開發中）— 0.25 m（四足步態、深蹲、揮手）"
        : "All 4 robots stand tallest → shortest at 1:1 scale beside a 1.7m / 1.25m reference humanoid in our 3D simulator:\n1. Aloha Mini — 1.06 m (Drive, Pick & Place, Wave Arms, Lift)\n2. Unitree Go2 Pro — 0.40 m (Drive, Squat, Wave, Stretch)\n3. Microduck Replica — 0.27 m (Drive, Roll & Rise, Hop, Crouch, Greet)\n4. Pupper V3 (Dev) — 0.25 m (Drive, Squat, Wave)",
      actions: [
        {
          label: isZh ? "啟動 4 機 3D 模擬器 ▶" : "Open 3D Lineup ▶",
          type: "sim",
          simRobot: hasDuck ? "microduck" : hasAloha ? "aloha" : hasPupper ? "pupper" : "go2",
        },
      ],
    };
  }

  // 4. School STEAM Recommendation
  if (hasSchool) {
    if (/kindergarten|k1|k2|k3|toddler|幼稚園/.test(q)) {
      return {
        text: isZh
          ? "幼稚園及初小推薦 Microduck Replica（27 cm 高、可翻滾及打招呼）配搭 Unitree Go2 Pro（室內安全限速互動）。支援香港學校正式報價單及 EDB STEAM 津貼文件。"
          : "For kindergarten & junior primary, we recommend Microduck Replica (27 cm tall, roll & greet tricks) + Unitree Go2 Pro (speed-limited indoor demos). Official HK school quotes & EDB STEAM grant docs supported.",
        actions: [
          { label: isZh ? "3D 試玩 Microduck ▶" : "Try Microduck 3D ▶", type: "sim", simRobot: "microduck" },
          {
            label: isZh ? "套用幼稚園組合 ↗" : "Apply School Bundle ↗",
            type: "apply-quote",
            quotePatch: {
              quantities: { "unitree-go2-pro": 1, "microduck-replica": 1, "aloha-mini": 0 },
              tier: "half-day",
            },
          },
        ],
      };
    }
    return {
      text: isZh
        ? "中小學 STEAM Day 熱門配搭：Unitree Go2 Pro（4D LiDAR 四足運動）+ Aloha Mini（雙臂具身 AI 實時遙操作）。可提供正式學校報價單及雙語工作坊導師。"
        : "Top primary & secondary STEAM pairing: Unitree Go2 Pro (4D LiDAR quadruped) + Aloha Mini (live dual-arm Embodied AI teleoperation). Official HK school quotations and bilingual facilitators available.",
      actions: [
        {
          label: isZh ? "套用 STEAM 組合 ↗" : "Apply STEAM Bundle ↗",
          type: "apply-quote",
          quotePatch: {
            quantities: { "unitree-go2-pro": 1, "microduck-replica": 0, "aloha-mini": 1 },
            tier: "full-day",
          },
        },
        { label: isZh ? "過往活動" : "Past Events", type: "events" },
      ],
    };
  }

  // 5. Parties
  if (hasParty) {
    return {
      text: isZh
        ? "生日及私人派對最受歡迎是 Microduck Replica 配搭 Unitree Go2 Pro，體積輕巧，客廳或會所即可進行翻滾、握手及互動拍照。"
        : "For birthday & private parties, Microduck Replica + Unitree Go2 Pro are crowd favorites—compact enough for clubhouses or home spaces with roll, handshake, and photo-op tricks.",
      actions: [
        {
          label: isZh ? "套用派對組合 ↗" : "Apply Party Bundle ↗",
          type: "apply-quote",
          quotePatch: {
            quantities: { "unitree-go2-pro": 1, "microduck-replica": 1, "aloha-mini": 0 },
            tier: "half-day",
          },
        },
      ],
    };
  }

  // 6. Exhibitions
  if (hasExpo) {
    return {
      text: isZh
        ? "展覽及商場推廣推薦 Unitree Go2 Pro 吸引人流，配搭 Aloha Mini 讓訪客即場體驗雙臂 AI 抓取（支援交流電全日運作及多日方案）。"
        : "For exhibitions & mall pop-ups, pair Unitree Go2 Pro for foot traffic with Aloha Mini for hands-on dual-arm AI teleoperation (AC power supported for all-day runs).",
      actions: [
        {
          label: isZh ? "套用多日展覽組合 ↗" : "Apply Expo Bundle ↗",
          type: "apply-quote",
          quotePatch: {
            quantities: { "unitree-go2-pro": 1, "microduck-replica": 0, "aloha-mini": 1 },
            tier: "multi-day",
          },
        },
      ],
    };
  }

  // 7. Past Events
  if (hasEvent) {
    const sample = PAST_EVENTS.slice(0, 3)
      .map((e) => `• ${e.title[isZh ? "zh" : "en"]} (${e.district[isZh ? "zh" : "en"]})`)
      .join("\n");
    return {
      text: isZh
        ? `過往香港部署包括：\n${sample}\n按任何活動卡的「預約同款」即可一鍵套用相同機械人配置。`
        : `Recent Hong Kong deployments include:\n${sample}\nClick "Similar ↗" on any event card to pre-fill its exact robot setup.`,
      actions: [{ label: isZh ? "瀏覽過往活動" : "Browse Events", type: "events" }],
    };
  }

  // 8. Safety / Space / Operator
  if (hasSafety) {
    return {
      text: isZh
        ? "所有活動均可配專業駐場操作員，負責室內限速、電池輪換及安全區管理。建議空間：Microduck 1.5m×1.5m、Aloha Mini 2m×2m、Go2 Pro 3m×3m 平整室內地面。"
        : "Every booking can include a trained on-site operator managing speed limits, battery swaps, and safety zones. Space needed: 1.5m×1.5m (Microduck), 2m×2m (Aloha Mini), 3m×3m flat floor (Go2 Pro).",
      actions: [{ label: isZh ? "前往預約 ↗" : "Start Booking ↗", type: "book" }],
    };
  }

  // 9. Booking / Contact
  if (hasBook) {
    return {
      text: isZh
        ? `建議提早 5–7 日預約單機活動（大型展覽或學校旺季建議提早 2 星期）。填妥 4 步預約後可一鍵經 WhatsApp (${SITE_CONFIG.whatsappDisplay}) 或電郵 (${SITE_CONFIG.email}) 索取正式報價。`
        : `We recommend booking 5–7 days ahead (2+ weeks for peak school season or multi-day expos). Finish the 4-step form to send your brief via WhatsApp (${SITE_CONFIG.whatsappDisplay}) or email (${SITE_CONFIG.email}).`,
      actions: [{ label: isZh ? "前往預約 ↗" : "Go to Booking ↗", type: "book" }],
    };
  }

  if (hasGo2 || hasDuck || hasAloha || hasSo101) {
    const r = ROBOTS.find(
      (item) =>
        (hasGo2 && item.id === "unitree-go2-pro") ||
        (hasDuck && item.id === "microduck-replica") ||
        (hasAloha && item.id === "aloha-mini") ||
        (hasSo101 && item.id === "so101-arm")
    )!;
    const simId: SimRobotId =
      r.id === "unitree-go2-pro"
        ? "go2"
        : r.id === "microduck-replica"
          ? "microduck"
          : r.id === "so101-arm"
            ? "so101"
            : "aloha";
    return {
      text: isZh
        ? `${r.zhName}：${r.tagline.zh}\n佔地 ${r.telemetry.footprint} · ${r.telemetry.dof}。`
        : `${r.name}: ${r.tagline.en}\nFootprint ${r.telemetry.footprint} · ${r.telemetry.dof}.`,
      actions: [
        { label: isZh ? `3D 試玩 ${r.name} ▶` : `Try ${r.name} 3D ▶`, type: "sim", simRobot: simId },
        {
          label: isZh ? `選擇 ${r.name} ↗` : `Select ${r.name} ↗`,
          type: "apply-quote",
          quotePatch: { quantities: { [r.id]: 1 }, tier: "full-day" },
        },
      ],
    };
  }

  return {
    text: isZh
      ? "我可以幫你配搭機械人組合（例如「2部 Go2 全日加操作員」）、比較 4 款機械人尺寸、推薦學校／派對方案，或介紹 Pupper V3 進度。"
      : "I can build a custom robot lineup (try \"2 Go2 full day with operator\"), compare all 4 robot heights, recommend school/party setups, or share Pupper V3 status.",
    actions: [
      { label: isZh ? "4 機 3D 對比 ▶" : "Compare 4 Robots ▶", type: "sim", simRobot: "go2" },
      { label: isZh ? "開始預約 ↗" : "Book ↗", type: "book" },
    ],
  };
}

export function LocalAiAssistant({
  locale,
  onOpenSim,
  onOpenEvents,
  onApplyQuote,
}: LocalAiAssistantProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      text: "Hi! Ask me about robot sizes, school STEAM or party setups, custom quotes, or Pupper V3.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "welcome"
        ? [
            {
              id: "welcome",
              role: "assistant",
              text: tLocale(
                locale,
                "Hi! Ask me about robot sizes, school STEAM or party setups, custom quotes, or Pupper V3.",
                "你好！請問想了解機械人尺寸、學校 STEAM／派對配搭、度身報價，還是 Pupper V3？"
              ),
            },
          ]
        : prev
    );
  }, [locale]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuestion = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const rawReply = answerLocally(trimmed, locale);
    const reply =
      locale === "zh-cn"
        ? {
            text: toSimplified(rawReply.text),
            actions: rawReply.actions?.map((a) => ({ ...a, label: toSimplified(a.label) })),
          }
        : rawReply;
    const nowId = String(Date.now());
    setMessages((prev) => [
      ...prev,
      { id: `${nowId}-u`, role: "user", text: trimmed },
      { id: `${nowId}-a`, role: "assistant", text: reply.text, actions: reply.actions },
    ]);
    setInput("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const quickPrompts =
    locale === "zh-cn"
      ? ["幼儿园推荐", "比较 4 款高度", "定制报价", "Pupper V3"]
      : locale === "zh"
        ? ["幼稚園推薦", "比較 4 款高度", "度身報價", "Pupper V3"]
        : ["Kindergarten?", "Compare 4 sizes", "Custom quote", "Pupper V3"];

  return (
    <div className="ai-dock">
      {open && (
        <section
          className="ai-panel"
          role="dialog"
          aria-label={tLocale(locale, "Robo-Hire Local AI Assistant", "Robo-Hire 本地 AI 助手")}
        >
          <header className="ai-panel-head">
            <div className="ai-head-title">
              <RoboHireMark size={22} />
              <strong>ROBO-HIRE AI</strong>
              <span className="ai-local-tag mono">{tLocale(locale, "Local", "本地")}</span>
            </div>
            <button
              type="button"
              className="ai-close-btn"
              onClick={() => setOpen(false)}
              aria-label={tLocale(locale, "Close assistant", "關閉助手")}
            >
              ×
            </button>
          </header>

          <div ref={listRef} className="ai-messages">
            {messages.map((m) => (
              <div key={m.id} className={`ai-msg ${m.role}`}>
                <p>{m.text}</p>
                {m.actions && m.actions.length > 0 && (
                  <div className="ai-msg-actions">
                    {m.actions.map((act, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="ai-action-chip"
                        onClick={() => {
                          if (act.type === "sim") {
                            setOpen(false);
                            onOpenSim(act.simRobot);
                          } else if (act.type === "events") {
                            setOpen(false);
                            onOpenEvents();
                          } else if (act.type === "apply-quote" && act.quotePatch) {
                            setOpen(false);
                            onApplyQuote(act.quotePatch);
                          } else {
                            setOpen(false);
                            onApplyQuote({});
                          }
                        }}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="ai-quick-row">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                className="ai-quick-chip"
                onClick={() => sendQuestion(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <form className="ai-input-row" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tLocale(locale, "Ask anything...", "輸入問題...")}
              aria-label={tLocale(locale, "Ask a question", "輸入查詢問題")}
            />
            <button type="submit" className="ai-send-btn" aria-label="Send">
              ↗
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="ai-launcher"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <RoboHireMark size={22} />
        <span>{tLocale(locale, "Ask AI", "AI 查詢")}</span>
      </button>
    </div>
  );
}
