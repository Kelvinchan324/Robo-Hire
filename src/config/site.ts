export type Locale = "en" | "zh" | "zh-cn";

export type DurationTierId = "half-day" | "full-day" | "multi-day";

export interface LocalizedText {
  en: string;
  zh: string;
}

export interface RobotSpecItem {
  label: LocalizedText;
  value: LocalizedText;
}

export interface RobotItem {
  id: string;
  code: string;
  name: string;
  zhName: string;
  status?: "available" | "developing";
  docsUrl?: string;
  category: LocalizedText;
  tagline: LocalizedText;
  description: LocalizedText;
  image: string;
  imageAlt: LocalizedText;
  isScenePhoto?: boolean;
  detailImage?: string;
  detailImageAlt?: LocalizedText;
  detailCaption?: LocalizedText;
  ratesHkd: {
    "half-day": number;
    "full-day": number;
    "multi-day": number; // per day (2+ days)
  };
  idealFor: LocalizedText[];
  highlights: LocalizedText[];
  telemetry: {
    dof: string;
    runtime: string;
    footprint: string;
    safetyClass: LocalizedText;
  };
  specs: RobotSpecItem[];
  venueNote: LocalizedText;
}

export interface AddonItem {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  priceHkd: number;
  billing: "per-day" | "per-booking";
  required?: boolean;
  recommended?: boolean;
}

export interface FaqItem {
  question: LocalizedText;
  answer: LocalizedText;
}

export const SITE_CONFIG = {
  brandName: "ROBO-HIRE",
  brandFullName: "AIRB — Applied Intelligent Robotics Base",
  brandNameZh: "ROBO-HIRE 香港機械人租賃 · AIRB",
  domain: "https://airb.hk",
  whatsappNumber: "85291058355",
  whatsappDisplay: "+852 9105 8355",
  email: "robo.kelvinchan@gmail.com",
  location: {
    en: "Hong Kong (HK Island · Kowloon · New Territories)",
    zh: "香港（港島 · 九龍 · 新界全區配送）",
  },
  currency: "HKD",
  currencySymbol: "HK$",
  ratesDisclaimer: {
    en: "Custom HKD quotations tailored to your robot lineup, venue, and support needs.",
    zh: "所有項目均按機械人組合、場地及支援需求提供度身港幣報價單。",
  },
} as const;

export const DURATION_TIERS: Array<{
  id: DurationTierId;
  code: string;
  name: LocalizedText;
  duration: LocalizedText;
  summary: LocalizedText;
  bestFor: LocalizedText;
  badge?: LocalizedText;
  features: LocalizedText[];
}> = [
  {
    id: "half-day",
    code: "PKG-01",
    name: { en: "Half-Day Mission", zh: "半日體驗方案" },
    duration: { en: "Up to 4 Hours", zh: "最長 4 小時" },
    summary: {
      en: "High-impact interactive robot deployment for morning assemblies, STEAM periods, and private parties.",
      zh: "適合學校早會示範、半日 STEAM 體驗課及私人派對的高互動部署。",
    },
    bestFor: {
      en: "School assemblies · Birthday parties",
      zh: "學校早會 · 生日及私人派對",
    },
    features: [
      { en: "Pre-charged battery packs & spare power", zh: "預先充滿電池及備用電源" },
      { en: "Pre-event safety briefing & zone checklist", zh: "活動前安全指引及場地檢查表" },
      { en: "Choice of 1–3 robots with bundle flexibility", zh: "可單租或自由配搭 1 至 3 款機械人" },
    ],
  },
  {
    id: "full-day",
    code: "PKG-02",
    name: { en: "Full-Day Deployment", zh: "全日活動方案" },
    duration: { en: "Up to 8 Hours", zh: "最長 8 小時" },
    summary: {
      en: "Complete school STEAM Day or exhibition showcase with continuous battery rotation and structured demo slots.",
      zh: "專為學校 STEAM Day、開放日及單日展覽設計，配備電池輪換及多場互動示範。",
    },
    bestFor: {
      en: "STEAM Days · Open Days · Single-day expos",
      zh: "學校 STEAM Day · 開放日 · 單日展覽",
    },
    badge: { en: "MOST POPULAR", zh: "最受歡迎" },
    features: [
      { en: "Full rotation charging kit for all-day uptime", zh: "全日輪換充電套裝，確保持續運作" },
      { en: "Custom demo sequence for K1–S6 or public crowds", zh: "可按幼稚園至中學生或公眾度身訂造示範流程" },
      { en: "Official HK school procurement quotation support", zh: "支援香港學校採購及 STEAM 津貼正式報價單" },
    ],
  },
  {
    id: "multi-day",
    code: "PKG-03",
    name: { en: "Multi-Day Showcase", zh: "多日展覽方案" },
    duration: { en: "2+ Days (Discounted Daily Rate)", zh: "2 日或以上（享每日優惠價）" },
    summary: {
      en: "Built for trade exhibitions, shopping mall activations, and multi-day school STEAM weeks with priority hardware backup.",
      zh: "適合大型展覽、商場推廣及學校 STEAM 週，享優惠日租並優先提供硬件支援。",
    },
    bestFor: {
      en: "Trade shows · Mall pop-ups · STEAM Weeks",
      zh: "大型展覽 · 商場推廣 · 學校 STEAM 週",
    },
    features: [
      { en: "Discounted per-day rate across all robots", zh: "全線機械人享多日租賃每日折扣" },
      { en: "Overnight diagnostics & battery health check", zh: "每日營運後檢測及電池狀態維護" },
      { en: "Priority standby support throughout the run", zh: "活動期間優先技術及備援支援" },
    ],
  },
];

export const ROBOTS: RobotItem[] = [
  {
    id: "unitree-go2-pro",
    code: "UNIT-01 // QUADRUPED",
    name: "Unitree Go2 Pro",
    zhName: "Unitree Go2 Pro 四足機械狗",
    category: {
      en: "AI Quadruped Robot Dog",
      zh: "AI 四足仿生機械狗",
    },
    tagline: {
      en: "4D LiDAR-guided agile quadruped built to stop crowds at school assemblies and exhibitions.",
      zh: "配備 4D 激光雷達與靈敏動態步態，於學校早會與大型展覽瞬間成為全場焦點。",
    },
    description: {
      en: "Our flagship dynamic quadruped brings cutting-edge locomotion and spatial perception right into your hall or booth. Watch students and guests light up as Go2 Pro trots, greets, climbs steps, navigates obstacles with 4D LiDAR, and responds to interactive commands.",
      zh: "旗艦級四足機械狗，結合超廣角 4D LiDAR 環境感知與靈活運動控制。無論是禮堂巡遊、互動握手、跳躍表演或障礙物感測示範，都能讓學生與嘉賓近距離感受尖端機械工程魅力。",
    },
    image: "/images/unitree-go2-pro.png",
    imageAlt: {
      en: "Unitree Go2 Pro quadruped robot dog official product photograph",
      zh: "Unitree Go2 Pro 四足機械狗實物照片",
    },
    ratesHkd: {
      "half-day": 3800,
      "full-day": 6200,
      "multi-day": 5400,
    },
    idealFor: [
      { en: "Primary & Secondary STEAM", zh: "中及小學 STEAM 活動" },
      { en: "Exhibitions & Booths", zh: "展覽及品牌展位" },
      { en: "Stage & Party Demos", zh: "舞台及派對表演" },
    ],
    highlights: [
      { en: "360° × 90° ultra-wide 4D LiDAR obstacle sensing", zh: "360° × 90° 超廣角 4D LiDAR 空間避障感測" },
      { en: "Dynamic tricks: handshake, stretch, dance, follow-me", zh: "多款互動動作：握手、伸展、跳舞及智能跟隨" },
      { en: "Real-time voice & remote teleoperation showcase", zh: "支援即時語音互動與專業人員精準遙控示範" },
    ],
    telemetry: {
      dof: "12 DOF",
      runtime: "1–2h / pack",
      footprint: "70 × 31 cm",
      safetyClass: { en: "Supervised Floor Zone", zh: "需配專人地面示範區" },
    },
    specs: [
      { label: { en: "Locomotion", zh: "運動結構" }, value: { en: "12-DOF high-torque aluminum-alloy quadruped", zh: "12 自由度高扭矩四足關節" } },
      { label: { en: "Perception", zh: "感測系統" }, value: { en: "4D Ultra-wide LiDAR L1 + Front HD Wide Camera", zh: "4D 超廣角激光雷達 L1 + 前置高清鏡頭" } },
      { label: { en: "Max Speed", zh: "最高速度" }, value: { en: "Up to 3.5 m/s (speed-limited indoors for school safety)", zh: "最高 3.5 米/秒（室內學校活動自動限速確保安全）" } },
      { label: { en: "Weight", zh: "機身重量" }, value: { en: "~15 kg including battery", zh: "約 15 公斤（含電池）" } },
      { label: { en: "Recommended Space", zh: "建議場地空間" }, value: { en: "3m × 3m flat indoor floor or covered stage", zh: "3 米 × 3 米平整室內地面或有蓋舞台" } },
    ],
    venueNote: {
      en: "Best on non-slip indoor floors or low-pile carpets. Spare batteries included for multi-session events.",
      zh: "建議於防滑室內地面或薄地毯運作，長時段活動已備有替換電池。",
    },
  },
  {
    id: "microduck-replica",
    code: "UNIT-02 // BIPEDAL",
    name: "Microduck Replica",
    zhName: "Microduck Replica 雙足迷你機械鴨",
    category: {
      en: "Expressive Bipedal Mini Robot",
      zh: "高親和力雙足迷你機械鴨",
    },
    tagline: {
      en: "Compact, expressive bipedal walker engineered to captivate kindergarten, primary students, and party guests.",
      zh: "外型討喜且具真實雙足步態工程結構，特別深受幼稚園、小學生及親子派對歡迎。",
    },
    description: {
      en: "Inspired by modern open-source bipedal robotics, Microduck Replica bridges adorable character personality with genuine servo-actuated walking mechanics. Its compact footprint and gentle speed make it the ideal first robotics encounter for young learners and family celebrations.",
      zh: "融合開源雙足步行機械人技術與生動造型，Microduck Replica 兼具真實多關節伺服驅動與親切外型。體積小巧、速度溫和，讓幼稚園及小學同學近距離探索雙足平衡與感應器原理。",
    },
    image: "/images/microduck-replica.png",
    imageAlt: {
      en: "Two real Microduck Replica bipedal mini robots (red/yellow and white/orange) sitting side by side",
      zh: "兩部紅黃及白橙配色 Microduck Replica 雙足迷你機械鴨實物合照",
    },
    detailImage: "/images/microduck-action.jpg",
    detailImageAlt: {
      en: "Microduck Replica wearing a festive mini Santa hat checking on its twin doing a roll-over",
      zh: "戴上迷你聖誕帽的 Microduck Replica 與翻滾同伴互動實拍",
    },
    detailCaption: {
      en: "ROLL & PLAY · TWINS",
      zh: "雙機互動 · 翻滾賣萌",
    },
    ratesHkd: {
      "half-day": 2200,
      "full-day": 3600,
      "multi-day": 3100,
    },
    idealFor: [
      { en: "Kindergarten & Primary", zh: "幼稚園及小學活動" },
      { en: "Birthday & Private Parties", zh: "生日及私人派對" },
      { en: "Interactive STEAM Corners", zh: "互動 STEAM 體驗角" },
    ],
    highlights: [
      { en: "Compact bipedal gait & expressive head/visor gestures", zh: "可愛雙足步態配搭生動頭部與光學面罩互動" },
      { en: "Kid-friendly tabletop or cushioned floor operation", zh: "適合桌面或軟墊地面近距離安全互動" },
      { en: "Great bridge for teaching balance, servos & coding concepts", zh: "講解機械關節、平衡感應及編程概念的最佳教具" },
    ],
    telemetry: {
      dof: "10+ DOF",
      runtime: "45–60m / pack",
      footprint: "26 × 18 cm",
      safetyClass: { en: "Kid-Friendly Tabletop / Floor", zh: "適合幼童近距離互動" },
    },
    specs: [
      { label: { en: "Locomotion", zh: "運動結構" }, value: { en: "Compact bipedal servo-actuated legs + articulated neck", zh: "雙足多伺服關節步行結構 + 可動頸部" } },
      { label: { en: "Interaction", zh: "互動表現" }, value: { en: "Expressive head tilts, waddle gait, LED visor cues", zh: "頭部轉動表情、趣味搖擺步態及 LED 光學提示" } },
      { label: { en: "Form Factor", zh: "體積規格" }, value: { en: "Desktop-scale compact chassis (~30 cm tall)", zh: "桌面級輕巧機身（約 30 厘米高）" } },
      { label: { en: "Target Age", zh: "適合對象" }, value: { en: "Ages 3+ (Kindergarten, Primary, Family Parties)", zh: "3 歲或以上（幼稚園、小學、親子派對）" } },
      { label: { en: "Recommended Space", zh: "建議場地空間" }, value: { en: "1.5m × 1.5m tabletop or smooth floor mat", zh: "1.5 米 × 1.5 米平整桌面或地面墊" } },
    ],
    venueNote: {
      en: "Requires minimal venue space—fits easily on a classroom demo table or party zone.",
      zh: "場地要求極低，課室示範桌或派對角落即可輕鬆展開體驗。",
    },
  },
  {
    id: "aloha-mini",
    code: "UNIT-03 // EMBODIED AI",
    name: "Aloha Mini",
    zhName: "Aloha Mini 雙臂具身 AI 機械人",
    category: {
      en: "Mobile Dual-Arm Teleoperation Robot",
      zh: "移動式雙臂遙操作具身智能機械人",
    },
    tagline: {
      en: "Compact bimanual embodied-AI platform for live teleoperation, pick-and-place demos, and secondary STEAM labs.",
      zh: "移動式雙臂協作與具身 AI 示範平台，專為中學 STEAM 講座、創科展及實時遙操作體驗打造。",
    },
    description: {
      en: "Showcase the frontier of embodied artificial intelligence. Aloha Mini combines an omnidirectional mobile base with dual articulated robotic arms, precision grippers, and stereo cameras—letting secondary students and exhibition visitors experience real bimanual manipulation and imitation-learning workflows.",
      zh: "把最前沿的具身智能（Embodied AI）帶到校園與展場！Aloha Mini 配備全向移動底盤、雙多關節機械臂、精密夾爪與立體視覺鏡頭，讓中學生與業界訪客即場體驗雙臂協作抓取與模仿學習原理。",
    },
    image: "/images/aloha-mini.png",
    imageAlt: {
      en: "Aloha Mini mobile dual-arm bimanual manipulation robot real hardware photograph",
      zh: "Aloha Mini 移動式雙臂機械人實物照片",
    },
    detailImage: "/images/aloha-mini-closeup.jpg",
    detailImageAlt: {
      en: "Close-up of Aloha Mini dual 6-DOF arms with wrist cameras picking red cubes into a yellow tray",
      zh: "Aloha Mini 雙六自由度機械臂配手腕鏡頭精準抓取紅色積木實拍",
    },
    detailCaption: {
      en: "DUAL-ARM PICK & PLACE",
      zh: "雙臂精準抓取實拍",
    },
    ratesHkd: {
      "half-day": 4500,
      "full-day": 7400,
      "multi-day": 6400,
    },
    idealFor: [
      { en: "Secondary STEAM & AI Talks", zh: "中學 STEAM 及 AI 專題講座" },
      { en: "Tech Expos & Innovation Fairs", zh: "創科展覽及業界峰會" },
      { en: "Hands-On Teleop Stations", zh: "即時遙操作互動攤位" },
    ],
    highlights: [
      { en: "Dual coordinated 6-DOF arms with parallel precision grippers", zh: "雙 6 自由度機械臂協作配精密平行夾爪" },
      { en: "Live human-to-robot teleoperation & manipulation demo", zh: "支援現場真人同步遙操作抓取示範" },
      { en: "Real-world introduction to Embodied AI & imitation learning", zh: "直觀展示具身 AI、視覺感測及機械人模仿學習" },
    ],
    telemetry: {
      dof: "Dual 6-DOF + Base",
      runtime: "2–3h / AC option",
      footprint: "55 × 45 cm",
      safetyClass: { en: "Operator-Guided Station", zh: "專人指導互動站" },
    },
    specs: [
      { label: { en: "Manipulation", zh: "機械臂系統" }, value: { en: "Dual articulated arms with precision parallel grippers", zh: "雙多關節機械臂配精密平行夾爪" } },
      { label: { en: "Mobility", zh: "移動底盤" }, value: { en: "Compact omnidirectional wheeled base", zh: "緊湊型全向移動輪式底盤" } },
      { label: { en: "Vision", zh: "視覺系統" }, value: { en: "Overhead stereo RGB-D camera bar + wrist camera ready", zh: "頂置立體視覺鏡頭組（支援多視角監控）" } },
      { label: { en: "Demo Modes", zh: "示範模式" }, value: { en: "Teleoperation pick-and-place, object sorting, AI replay", zh: "即時遙操作抓取、物件分類及 AI 動作重播" } },
      { label: { en: "Recommended Space", zh: "建議場地空間" }, value: { en: "2m × 2m booth/classroom zone with standard AC outlet nearby", zh: "2 米 × 2 米展位或課室空間（鄰近標準電源插座更佳）" } },
    ],
    venueNote: {
      en: "Can run on battery or continuous AC power for all-day exhibitions and STEM booths.",
      zh: "支援電池或持續交流電供電，適合全日展覽及創科攤位運作。",
    },
  },
  {
    id: "so101-arm",
    code: "UNIT-04 // 6-DOF LEADER-FOLLOWER ARM",
    name: "SO-101 Robot Arm",
    zhName: "SO-101 遙控機械臂",
    status: "available",
    category: {
      en: "6-DOF Tabletop Teleoperation Arm",
      zh: "6 自由度桌面遙控機械臂",
    },
    tagline: {
      en: "Compact 6-DOF leader-follower robotic arm for live teleoperation game booths, pick-and-place challenges, and LeRobot AI workshops.",
      zh: "輕巧 6 自由度主從遙控機械臂，專為現場互動夾糖遊戲攤位、精準抓取挑戰及 LeRobot 具身 AI 工作坊打造。",
    },
    description: {
      en: "Built on the open-source SO-101 architecture with 6 Feetech STS3215 serial-bus servos, the SO-101 Robot Arm pairs a lightweight handheld leader arm with a responsive follower arm. Guests and students can instantly grab prizes, sort objects, or experience real-time Embodied AI imitation learning on any standard table.",
      zh: "採用開源 SO-101 架構及 6 個 Feetech STS3215 總線舵機，配搭輕巧主手與高精度從手機械臂。學生及賓客可零門檻即時操控夾糖、分類物件，親身體驗具身 AI 模仿學習。",
    },
    image: "/images/so101-arm.png",
    imageAlt: {
      en: "SO-101 6-DOF robotic arm with precision gripper for Hong Kong STEAM workshops and interactive game booths",
      zh: "香港 STEAM 工作坊及互動攤位專用的 SO-101 六自由度機械臂",
    },
    ratesHkd: {
      "half-day": 0,
      "full-day": 0,
      "multi-day": 0,
    },
    idealFor: [
      { en: "School STEAM & Game Booths", zh: "學校創科日及遊戲攤位" },
      { en: "Hands-On Teleop Challenges", zh: "親子互動夾糖抓取挑戰" },
      { en: "Embodied AI & LeRobot Labs", zh: "具身 AI 及 LeRobot 工作坊" },
    ],
    highlights: [
      { en: "1:1 real-time leader-follower teleoperation (zero learning curve)", zh: "1:1 實時主從同步遙控，零門檻上手" },
      { en: "6-DOF Feetech STS3215 servos with precision parallel gripper", zh: "6 自由度 Feetech STS3215 舵機配精密平行夾爪" },
      { en: "Compact tabletop setup—fits any classroom desk or expo booth", zh: "緊湊桌面配置，一般課室書桌或展覽攤位即可擺放" },
    ],
    telemetry: {
      dof: "6-DOF + Gripper",
      runtime: "AC Continuous",
      footprint: "35 × 25 cm",
      safetyClass: { en: "Kid-Friendly Tabletop", zh: "親子安全桌面互動" },
    },
    specs: [
      { label: { en: "Degrees of Freedom", zh: "自由度" }, value: { en: "6-DOF articulated arm + parallel gripper (leader-follower pair)", zh: "6 自由度多關節機械臂 + 平行夾爪（支援主從雙臂配對）" } },
      { label: { en: "Actuators", zh: "驅動關節" }, value: { en: "6× Feetech STS3215 smart serial-bus servos", zh: "6× Feetech STS3215 智能總線舵機" } },
      { label: { en: "Demo Modes", zh: "示範模式" }, value: { en: "Candy/prize grabbing booth, object sorting, LeRobot AI replay", zh: "互動夾糖／夾公仔遊戲攤位、物件分類及 LeRobot AI 重播" } },
      { label: { en: "Recommended Space", zh: "建議場地空間" }, value: { en: "1m × 0.8m tabletop with standard 13A Hong Kong AC socket", zh: "1 米 × 0.8 米桌面空間及標準香港 13A 電源插座" } },
    ],
    venueNote: {
      en: "Ideal as a standalone interactive game booth or paired with Unitree Go2 Pro for school open days and parties.",
      zh: "適合單獨作為互動遊戲攤位，或配搭 Unitree Go2 Pro 打造學校開放日及派對雙重焦點。",
    },
  },
  {
    id: "pupper-v3",
    code: "UNIT-05 // R&D QUADRUPED",
    name: "Pupper V3",
    zhName: "Pupper V3 開源 AI 機械狗",
    status: "developing",
    docsUrl: "https://pupper-v3-documentation.readthedocs.io/en/latest/",
    category: {
      en: "Open-Source AI Quadruped · Developing",
      zh: "開源 AI 四足機械狗 · 開發中",
    },
    tagline: {
      en: "Compact Stanford-ecosystem RL quadruped with expressive LCD face, movable ears, and Raspberry Pi 5 AI compute.",
      zh: "源於史丹福創科生態的輕量級強化學習機械狗，配備表情屏幕、可動耳朵及 Raspberry Pi 5 AI 運算平台。",
    },
    description: {
      en: "Currently in active hardware assembly and reinforcement-learning policy integration at Robo-Hire. Pupper V3 pairs 12 brushless planetary actuators with a 4-inch expressive LCD face, 222° fisheye vision, voice interaction, and ROS 2 / MuJoCo MJX workflows—purpose-built for upcoming Hong Kong secondary and university STEAM workshops.",
      zh: "現正由 Robo-Hire 團隊進行組裝與強化學習步態調校。Pupper V3 結合 12 個無刷行星減速電機、4 吋互動表情屏幕、222° 魚眼視覺、語音互動及 ROS 2 / MuJoCo MJX 訓練框架，專為即將推出的中學及大專 AI 機械人工作坊打造。",
    },
    image: "/images/pupper-v3.png",
    imageAlt: {
      en: "Pupper V3 matte-black open-source AI quadruped robot standing with glowing blue LCD eyes",
      zh: "Pupper V3 啞黑色開源 AI 四足機械狗實物照片",
    },
    ratesHkd: {
      "half-day": 0,
      "full-day": 0,
      "multi-day": 0,
    },
    idealFor: [
      { en: "Secondary & Uni AI Workshops", zh: "中學及大專 AI 工作坊" },
      { en: "RL & ROS 2 STEAM Demos", zh: "強化學習及 ROS 2 示範" },
      { en: "Voice-Interactive Booths", zh: "語音互動展位體驗" },
    ],
    highlights: [
      { en: "12× Steadywin GIM4305 brushless actuators + 2× actuated ears", zh: "12 個 Steadywin GIM4305 無刷電機 + 雙可動耳朵" },
      { en: "Raspberry Pi 5 (8GB) with 4\" expressive LCD face & voice AI", zh: "Raspberry Pi 5（8GB）配 4 吋表情屏幕及語音 AI 互動" },
      { en: "MuJoCo MJX reinforcement-learning locomotion & ROS 2 stack", zh: "支援 MuJoCo MJX 強化學習步態訓練及 ROS 2 系統" },
    ],
    telemetry: {
      dof: "12 DOF + Ears",
      runtime: "In Testing",
      footprint: "25 × 22 cm",
      safetyClass: { en: "In Development (3 kg)", zh: "開發測試中（約 3 公斤）" },
    },
    specs: [
      { label: { en: "Status", zh: "目前狀態" }, value: { en: "Developing — hardware assembly & RL policy tuning in progress", zh: "開發中 — 團隊正進行硬件組裝及強化學習步態調校" } },
      { label: { en: "Actuators", zh: "驅動關節" }, value: { en: "12× Steadywin GIM4305 brushless (10:1 planetary) + 2× SG92R ear servos", zh: "12× Steadywin GIM4305 無刷行星電機 + 2× 耳朵舵機" } },
      { label: { en: "Compute", zh: "運算核心" }, value: { en: "Raspberry Pi 5 (8 GB) + M.2 AI accelerator slot", zh: "Raspberry Pi 5（8 GB）支援 M.2 AI 加速卡" } },
      { label: { en: "Vision & Audio", zh: "視覺與語音" }, value: { en: "222° Arducam IMX296 fisheye camera, BNO086 6-DOF IMU, mic & 3W speaker", zh: "222° 魚眼全局快門鏡頭、BNO086 IMU、收音咪及 3W 揚聲器" } },
      { label: { en: "Dimensions & Weight", zh: "尺寸與重量" }, value: { en: "25 × 22 × 20 cm (crouched) · ~3 kg", zh: "25 × 22 × 20 厘米 · 約 3 公斤" } },
    ],
    venueNote: {
      en: "Currently in development at Robo-Hire HK. Register interest via the inquiry form for early-access school STEAM pilots.",
      zh: "現正於 Robo-Hire 香港實驗室開發中，歡迎透過預約表單登記學校先導體驗查詢。",
    },
  },
  {
    id: "open-duck-mini",
    code: "UNIT-06 // R&D BIPEDAL",
    name: "Open Duck Mini",
    zhName: "Open Duck Mini 開源雙足機械鴨",
    status: "developing",
    docsUrl: "https://github.com/apirrone/open_duck_mini",
    category: {
      en: "Open-Source BDX-Style Bipedal · Developing",
      zh: "開源 BDX 風格雙足機械人 · 開發中",
    },
    tagline: {
      en: "Disney BDX-inspired 42 cm open-source bipedal walker powered by 14 Feetech STS3215 servos and onboard RL locomotion.",
      zh: "靈感源自 BDX 的 42 厘米開源雙足步行機械人，配備 14 個 Feetech STS3215 舵機及機載強化學習步態。",
    },
    description: {
      en: "Currently under active hardware build and MuJoCo Playground reinforcement-learning training at AIRB. Standing ~42 cm tall with 14 Feetech STS3215 serial-bus servos (5-DOF per leg + 4-DOF expressive neck/head), glowing LED eyes, BNO055 IMU, and Raspberry Pi Zero 2 W onboard ONNX policy inference.",
      zh: "現正由 AIRB 團隊組裝及以 MuJoCo Playground 訓練強化學習步態。機身高約 42 厘米，採用 14 個 Feetech STS3215 總線舵機（每腿 5 自由度 + 4 自由度頸部與頭部）、發光雙眼、BNO055 IMU 及 Raspberry Pi Zero 2 W 實時推論。",
    },
    image: "/images/open-duck-mini.png",
    imageAlt: {
      en: "Open Duck Mini v2 open-source bipedal robot with glowing eyes and articulated head",
      zh: "Open Duck Mini v2 開源雙足機械鴨實物照片",
    },
    ratesHkd: {
      "half-day": 0,
      "full-day": 0,
      "multi-day": 0,
    },
    idealFor: [
      { en: "School STEAM & AI Demos", zh: "學校 STEAM 及 AI 示範" },
      { en: "Exhibitions & Character Shows", zh: "展覽及互動角色表演" },
      { en: "MuJoCo RL Workshops", zh: "MuJoCo 強化學習工作坊" },
    ],
    highlights: [
      { en: "14× Feetech STS3215 serial-bus servos (10-DOF legs + 4-DOF head)", zh: "14 個 Feetech STS3215 舵機（雙腿 10 自由度 + 頭部 4 自由度）" },
      { en: "Raspberry Pi Zero 2 W running onboard ONNX RL walking policies", zh: "Raspberry Pi Zero 2 W 機載實時運行 ONNX 強化學習步態" },
      { en: "BNO055 IMU, foot contact microswitches & expressive glowing eyes", zh: "配備 BNO055 陀螺儀、足底接觸開關及生動發光雙眼" },
    ],
    telemetry: {
      dof: "14 DOF",
      runtime: "In Testing",
      footprint: "42 cm tall",
      safetyClass: { en: "In Development", zh: "開發測試中" },
    },
    specs: [
      { label: { en: "Status", zh: "目前狀態" }, value: { en: "Developing — hardware assembly & MuJoCo Playground RL training in progress", zh: "開發中 — 團隊正進行硬件組裝及 MuJoCo Playground 強化學習訓練" } },
      { label: { en: "Actuators", zh: "驅動關節" }, value: { en: "14× Feetech STS3215 7.4V serial-bus servos (5-DOF/leg + 4-DOF neck/head)", zh: "14× Feetech STS3215 7.4V 總線舵機（每腿 5 自由度 + 4 自由度頸頭）" } },
      { label: { en: "Compute", zh: "運算核心" }, value: { en: "Raspberry Pi Zero 2 W (onboard ONNX reinforcement-learning policies)", zh: "Raspberry Pi Zero 2 W（機載運行 ONNX 強化學習步態模型）" } },
      { label: { en: "Sensors", zh: "感測系統" }, value: { en: "BNO055 9-DOF IMU + 4× foot contact microswitches", zh: "BNO055 九軸 IMU + 4 個足底接觸感應開關" } },
      { label: { en: "Height", zh: "機身高度" }, value: { en: "~42 cm tall (3D-printed PLA frame with TPU grip soles)", zh: "約 42 厘米高（3D 列印 PLA 機身配 TPU 防滑鞋底）" } },
    ],
    venueNote: {
      en: "Currently in development at AIRB Hong Kong. Toggle waitlist in Rent a Robot to register early interest.",
      zh: "現正於 AIRB 香港實驗室開發中，歡迎於預約表單登記早鳥查詢。",
    },
  },
];

export const ADDONS: AddonItem[] = [
  {
    id: "operator",
    name: {
      en: "On-Site Robot Operator",
      zh: "駐場機械人操作員",
    },
    description: {
      en: "Trained technician handles live control, battery swaps, and safety perimeter (included by default).",
      zh: "由專業技術員全程負責實時操控、電池更換及安全管理（預設必須包含）。",
    },
    priceHkd: 1500,
    billing: "per-day",
    required: true,
    recommended: true,
  },
  {
    id: "logistics",
    name: {
      en: "HK Delivery & On-Site Setup",
      zh: "香港專車運送及現場安裝",
    },
    description: {
      en: "Round-trip transport, pre-event calibration, and post-event pack-down (included by default).",
      zh: "包來回運輸、活動前現場校準測試及活動後撤場清點（預設必須包含）。",
    },
    priceHkd: 800,
    billing: "per-booking",
    required: true,
    recommended: true,
  },
  {
    id: "robotics-talk",
    name: {
      en: "Robotics Talk & Live Q&A",
      zh: "機械人專題講座及現場問答",
    },
    description: {
      en: "Interactive bilingual talk covering embodied AI, sensors, locomotion & live audience Q&A.",
      zh: "雙語專題分享，深入淺出講解具身 AI、感測器與機械運動原理，配搭現場互動問答。",
    },
    priceHkd: 2200,
    billing: "per-booking",
  },
  {
    id: "custom-outfit",
    name: {
      en: "Custom Robot Outfit & Setup",
      zh: "機械人訂製服裝及主題佈置",
    },
    description: {
      en: "Themed robot costumes (e.g., Lion Dance, festive or brand styling) and custom event booth setup.",
      zh: "度身訂製機械人服飾（如醒獅裝、節日或品牌主題造型）及專屬活動佈置。",
    },
    priceHkd: 1200,
    billing: "per-booking",
  },
];

export const USE_CASES = [
  {
    code: "SEC-01",
    tag: { en: "K1–P6 EDUCATION", zh: "幼稚園及小學" },
    title: { en: "Kindergarten & Primary STEAM Days", zh: "幼稚園及小學 STEAM 體驗日" },
    description: {
      en: "Safe, awe-inspiring first encounters with robotics. Pair Microduck Replica for up-close curiosity with Unitree Go2 Pro for unforgettable hall demonstrations.",
      zh: "安全又充滿驚喜的機械人啟蒙體驗！以 Microduck Replica 進行近距離互動，配搭 Unitree Go2 Pro 禮堂巡演，激發小朋友對創科的興趣。",
    },
    recommendedFleet: ["Microduck Replica", "Unitree Go2 Pro"],
  },
  {
    code: "SEC-02",
    tag: { en: "S1–S6 & TERTIARY", zh: "中學及大專創科" },
    title: { en: "Secondary School STEM Fairs & AI Talks", zh: "中學 STEM 展覽及 AI 專題講座" },
    description: {
      en: "Move beyond slides with live 4D LiDAR perception and Aloha Mini bimanual teleoperation. Ideal for STEM showcases, open days, and career talks.",
      zh: "跳出簡報框架，現場實測 4D LiDAR 空間感測與 Aloha Mini 雙臂具身 AI 遙操作，最適合中學開放日、創科週及生涯規劃講座。",
    },
    recommendedFleet: ["Aloha Mini", "Unitree Go2 Pro"],
  },
  {
    code: "SEC-03",
    tag: { en: "B2B & PUBLIC", zh: "商業展覽" },
    title: { en: "Exhibitions, Trade Shows & Mall Pop-Ups", zh: "大型展覽、展位及商場推廣" },
    description: {
      en: "Turn booth foot-traffic into crowds. Live quadruped greetings and dual-arm interactive stations draw cameras, media, and brand engagement.",
      zh: "瞬間提升展位人流與打卡率！機械狗巡場互動與雙臂機械人體驗站能迅速吸引觀眾與媒體目光，強化品牌科技形象。",
    },
    recommendedFleet: ["Unitree Go2 Pro", "Aloha Mini"],
  },
  {
    code: "SEC-04",
    tag: { en: "CELEBRATIONS", zh: "私人派對" },
    title: { en: "Tech-Themed Birthday & Private Parties", zh: "未來科技主題生日及私人派對" },
    description: {
      en: "Give guests a robotic guest-of-honor. Controlled indoor demos, photo moments, and interactive tricks managed smoothly by our operator.",
      zh: "為派對加入最型格的機械人嘉賓！由駐場操作員帶領室內互動表演、趣緻打卡及安全體驗，大人小朋友同樣盡興。",
    },
    recommendedFleet: ["Microduck Replica", "Unitree Go2 Pro"],
  },
] as const;

export type EventCategory = "school" | "exhibition" | "party";

export interface PastEventItem {
  id: string;
  category: EventCategory;
  date: string;
  sortKey: string; // YYYY-MM for strict newest -> oldest timeline ordering
  district: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  audience: LocalizedText;
  robotsUsed: string[]; // RobotItem IDs
  image: string;
  video?: string;
  imageObjectPosition?: string;
  isPhoto?: boolean;
  gallery?: Array<{ src: string; alt: LocalizedText; objectPosition?: string }>;
  photosPending?: boolean;
  imageAlt: LocalizedText;
}

export const PAST_EVENTS: PastEventItem[] = [
  {
    id: "birthday-party-dec-2026",
    category: "party",
    date: "2026 / 12",
    sortKey: "2026-12",
    district: { en: "Hong Kong · Private Ballroom", zh: "香港 · 私人宴會廳" },
    title: {
      en: "Birthday Party Robot Show",
      zh: "生日派對機械人演出",
    },
    summary: {
      en: "Go2 Pro live tricks & Microduck twins.",
      zh: "Go2 Pro 現場表演配搭一對 Microduck 互動。",
    },
    audience: { en: "Family & Kids", zh: "親子及小朋友賓客" },
    robotsUsed: ["unitree-go2-pro", "microduck-replica"],
    image: "/images/events/party-dec-2026-go2.jpg",
    gallery: [
      {
        src: "/images/events/party-dec-2026-go2.jpg",
        alt: {
          en: "Unitree Go2 Pro robot dog performing at a Hong Kong birthday party celebration in December 2026",
          zh: "2026 年 12 月香港生日派對慶祝活動中的 Unitree Go2 Pro 機械狗",
        },
        objectPosition: "center 84%",
      },
      {
        src: "/images/events/party-dec-2026-microduck.jpg",
        alt: {
          en: "Two Microduck bipedal robots on a banquet table at a Hong Kong birthday party in December 2026",
          zh: "2026 年 12 月香港生日派對宴會桌上的兩部 Microduck 雙足機械鴨",
        },
        objectPosition: "center 94%",
      },
    ],
    imageAlt: {
      en: "Unitree Go2 Pro and Microduck replicas at a Hong Kong birthday party celebration in December 2026",
      zh: "2026 年 12 月香港生日派對中的 Unitree Go2 Pro 及 Microduck 機械人",
    },
  },
  {
    id: "zero-carbon-park-oct-2026",
    category: "exhibition",
    date: "2026 / 10",
    sortKey: "2026-10-b",
    district: { en: "Kowloon Bay · CIC-Zero Carbon Park", zh: "九龍灣 · 建造業零碳天地" },
    title: {
      en: "Zero Carbon Park · AI Expo",
      zh: "零碳天地 · AI 創科展",
    },
    summary: {
      en: "Outdoor multi-robot showcase with Go2 Pro, Aloha Mini & SO-101.",
      zh: "戶外多機聯展：Unitree Go2 Pro、Aloha Mini 及 SO-101 實景示範。",
    },
    audience: { en: "Public Exhibition Visitors", zh: "公眾及創科訪客" },
    robotsUsed: ["unitree-go2-pro", "aloha-mini", "so101-arm"],
    image: "/images/events/zero-carbon-park-ai-expo.jpg",
    imageObjectPosition: "56% 74%",
    isPhoto: true,
    imageAlt: {
      en: "Unitree Go2 Pro, Aloha Mini, and SO-101 robotics lineup outdoors at CIC-Zero Carbon Park AI Exhibition in Hong Kong",
      zh: "九龍灣建造業零碳天地 AI 創科展戶外展示的 Unitree Go2 Pro、Aloha Mini 及 SO-101 機械人陣容",
    },
  },
  {
    id: "hk-arts-centre-oct-2026",
    category: "exhibition",
    date: "2026 / 10",
    sortKey: "2026-10",
    district: { en: "Admiralty · Hong Kong Arts Centre", zh: "金鐘 · 香港藝術中心" },
    title: {
      en: "HK Arts Centre · Lion-Dance Go2",
      zh: "香港藝術中心 · 醒獅機械狗",
    },
    summary: {
      en: "Go2 Pro show at the Tradition & Intelligence exhibition.",
      zh: "《傳統與智能》展覽現場 Go2 Pro 醒獅演出。",
    },
    audience: { en: "Exhibition Visitors", zh: "展覽參觀者" },
    robotsUsed: ["unitree-go2-pro"],
    image: "/images/events/hk-arts-centre-go2.jpg",
    imageObjectPosition: "52% 62%",
    isPhoto: true,
    imageAlt: {
      en: "Unitree Go2 Pro lion-dance robot dog at the Tradition and Intelligence art exhibition at Hong Kong Arts Centre",
      zh: "金鐘香港藝術中心《傳統與智能》展覽中的 Unitree Go2 Pro 醒獅機械狗",
    },
  },
  {
    id: "real-estate-inspection-sep-2026",
    category: "exhibition",
    date: "2026 / 09",
    sortKey: "2026-09",
    district: { en: "Hong Kong · Commercial Property", zh: "香港 · 商業物業" },
    title: {
      en: "Smart Property Patrol · Go2",
      zh: "商業物業智能巡檢 · Go2",
    },
    summary: {
      en: "Live outdoor patrol & camera inspection demo.",
      zh: "現場實測 Go2 戶外巡邏與實時影像巡檢。",
    },
    audience: { en: "Property Management Team", zh: "物業管理團隊" },
    robotsUsed: ["unitree-go2-pro"],
    image: "/images/events/real-estate-inspection-go2.png",
    imageObjectPosition: "center 92%",
    isPhoto: true,
    imageAlt: {
      en: "Unitree Go2 robot dog with top camera during an outdoor Hong Kong real estate inspection demo",
      zh: "香港商業物業外進行實地巡檢示範的 Unitree Go2 機械狗",
    },
  },
  {
    id: "glasses-store-showcase-2026",
    category: "exhibition",
    date: "2026 / 09",
    sortKey: "2026-09-a",
    district: { en: "Hong Kong · Optical Retail Store", zh: "香港 · 眼鏡零售專門店" },
    title: {
      en: "Optical Store Street Show",
      zh: "眼鏡店街頭吸客演出",
    },
    summary: {
      en: "Storefront Go2 Pro greetings drawing walk-in crowds.",
      zh: "Go2 Pro 門前迎賓互動，瞬間吸引街頭人流。",
    },
    audience: { en: "Shoppers & Walk-ins", zh: "店舖顧客及訪客" },
    robotsUsed: ["unitree-go2-pro"],
    image: "/images/events/optical-store-go2.jpg",
    imageObjectPosition: "52% 82%",
    isPhoto: true,
    imageAlt: {
      en: "Unitree Go2 Pro robot dog standing inside an illuminated eyewear boutique during a Hong Kong optical store showcase",
      zh: "香港眼鏡專門店燈光展架前進行推廣演出的 Unitree Go2 Pro 機械狗",
    },
  },
  {
    id: "cas-robot-dog-demo-2026",
    category: "school",
    date: "2026 / 03",
    sortKey: "2026-03",
    district: { en: "Hong Kong · Civil Aid Service (CAS)", zh: "香港 · 民眾安全服務隊 (民安隊)" },
    title: {
      en: "Civil Aid Service · Go2 Demo",
      zh: "民安隊 · 機械狗操控體驗",
    },
    summary: {
      en: "Hands-on Go2 Pro driving session for CAS members.",
      zh: "民安隊成員親身操控 Go2 Pro 及近距離互動。",
    },
    audience: { en: "CAS Youth & Members", zh: "民安隊少年團及隊員" },
    robotsUsed: ["unitree-go2-pro"],
    image: "/images/events/cas-robot-dog-demo-blurred.png",
    imageObjectPosition: "center 64%",
    isPhoto: true,
    imageAlt: {
      en: "Unitree Go2 Pro standing and shaking hands during a Civil Aid Service robot dog demo in Hong Kong",
      zh: "民眾安全服務隊活動中站立握手的 Unitree Go2 Pro 機械狗",
    },
  },
  {
    id: "emsd-exhibition-2026",
    category: "exhibition",
    date: "2026",
    sortKey: "2026-04",
    district: { en: "Hong Kong · EMSD Exhibition", zh: "香港 · 機電工程署展覽" },
    title: {
      en: "EMSD Expo · Dual-Arm Teleop",
      zh: "機電署展覽 · 雙臂遙操作",
    },
    summary: {
      en: "Live Aloha Mini & SO-101 public teleop booth.",
      zh: "Aloha Mini 及 SO-101 公眾實時雙臂遙控攤位。",
    },
    audience: { en: "Public Exhibition Visitors", zh: "公眾及親子展覽訪客" },
    robotsUsed: ["aloha-mini", "so101-arm"],
    image: "/images/events/emsd-teleop-exhibition-blurred.png",
    imageObjectPosition: "center 58%",
    isPhoto: true,
    imageAlt: {
      en: "Visitors trying dual-arm Aloha Mini and SO-101 robot teleoperation at an EMSD exhibition in Hong Kong",
      zh: "機電工程署展覽中公眾體驗雙臂機械人遙操作的現場實拍",
    },
  },
  {
    id: "kns-open-day-feb-2026",
    category: "school",
    date: "2026 / 02",
    sortKey: "2026-02",
    district: { en: "Hong Kong · Kiangsu & Chekiang Nursery (KNS)", zh: "香港 · 蘇浙幼兒園 (KNS)" },
    title: {
      en: "KNS CNY · Lion Dance & Claw",
      zh: "蘇浙新春 · 醒獅狗及夾糖臂",
    },
    summary: {
      en: "Lion-dance Go2 show & SO-101 candy-grabbing booth.",
      zh: "醒獅 Go2 賀歲演出配搭 SO-101 夾糖遊戲攤位。",
    },
    audience: { en: "Students & Families", zh: "幼兒園師生及家長" },
    robotsUsed: ["unitree-go2-pro", "so101-arm"],
    image: "/images/events/kns-lion-dance-go2.jpg",
    gallery: [
      {
        src: "/images/events/kns-lion-dance-go2.jpg",
        alt: {
          en: "Unitree Go2 robot dog in a red lion dance costume performing alongside a golden lion dancer at Kiangsu and Chekiang Nursery",
          zh: "蘇浙幼兒園新春活動中與金獅同台演出的醒獅裝 Unitree Go2 機械狗",
        },
        objectPosition: "64% 68%",
      },
      {
        src: "/images/events/kns-so101-arm-booth-blurred.png",
        alt: {
          en: "Hands-on SO-101 robotic arm candy-grabbing game booth at KNS school event",
          zh: "蘇浙幼兒園活動中的 SO-101 機械臂互動夾糖遊戲攤位",
        },
        objectPosition: "center 52%",
      },
    ],
    imageAlt: {
      en: "KNS school lion-dance robot dog performance and SO-101 robotic arm booth",
      zh: "蘇浙幼兒園醒獅機械狗表演及 SO-101 機械臂遊戲攤位",
    },
  },
  {
    id: "aloha-mini-dev-dec-2025",
    category: "exhibition",
    date: "2025 / 12",
    sortKey: "2025-12",
    district: { en: "Hong Kong · Robotics R&D Lab", zh: "香港 · 機械人研發實驗室" },
    title: {
      en: "Aloha Mini · First Lab Trials",
      zh: "Aloha Mini · 實驗室首測",
    },
    summary: {
      en: "Omni-base navigation, lift & bottle pick-and-place.",
      zh: "全向移動、升降立柱及實時夾取水樽測試。",
    },
    audience: { en: "AIRB Engineering Team", zh: "AIRB 工程研發團隊" },
    robotsUsed: ["aloha-mini"],
    image: "/images/aloha-mini.png",
    video: "/images/events/aloha-mini-dev-dec-2025.mp4",
    isPhoto: true,
    imageAlt: {
      en: "Aloha Mini mobile dual-arm robot performing omnidirectional navigation and water bottle pick-and-place during December 2025 development trials",
      zh: "2025 年 12 月研發測試中的 Aloha Mini 移動雙臂機械人進行全向移動及夾取水樽示範",
    },
  },
];

export const FAQS: FaqItem[] = [
  {
    question: {
      en: "Are the robots safe for kindergarten and primary school students?",
      zh: "機械人對幼稚園及小學學生安全嗎？",
    },
    answer: {
      en: "Yes. For school and party bookings, our trained on-site operator enforces indoor speed limits, manages a clear interaction perimeter, and guides students step-by-step. Microduck Replica is especially suited for younger children (ages 3+), while Unitree Go2 Pro and Aloha Mini run under supervised demonstration protocols.",
      zh: "非常安全。學校及派對活動可安排駐場專業操作員，於室內啟用限速模式、劃定安全互動區並逐步引導學生體驗。Microduck Replica 特別適合 3 歲以上幼童近距離互動，而 Unitree Go2 Pro 與 Aloha Mini 均在專人監護下安全示範。",
    },
  },
  {
    question: {
      en: "Can we combine multiple robots for one school STEAM Day or exhibition?",
      zh: "我們可以在同一個學校 STEAM Day 或展覽同時租借多部機械人嗎？",
    },
    answer: {
      en: "Yes—our most popular school STEAM setup pairs Unitree Go2 Pro for the main assembly demo with Microduck Replica and Aloha Mini as hands-on classroom or booth stations. Select multiple units in the calculator below to see an instant HKD estimate.",
      zh: "可以！最受歡迎的學校 STEAM 組合是以 Unitree Go2 Pro 擔任禮堂主示範，同時配置 Microduck Replica 與 Aloha Mini 作為課室或攤位互動站。您可直接在下方計算器同時勾選多部機械人，即時查看港幣預算。",
    },
  },
  {
    question: {
      en: "Do you provide official quotations and invoices for Hong Kong school procurement?",
      zh: "你們是否提供符合香港學校採購及 STEAM 津貼要求的正式報價單？",
    },
    answer: {
      en: "Yes. After submitting your inquiry or WhatsApp summary, we issue a formal HKD company quotation with itemized robot rental, operator, and workshop lines suitable for school procurement and STEAM funding records.",
      zh: "提供。收到您的預約摘要或 WhatsApp 查詢後，我們會發出正式港幣公司報價單及發票，清楚列明機械人租賃、操作員及工作坊項目，方便學校採購及申請相關津貼。",
    },
  },
  {
    question: {
      en: "How far in advance should we reserve our robots?",
      zh: "需要提前多久預訂機械人？",
    },
    answer: {
      en: "We recommend booking 5–7 days in advance for single-robot parties or demos, and 2–3 weeks ahead during peak school STEAM months (March–July & November–December) or for multi-day exhibitions.",
      zh: "一般單日派對或示範建議提前 5 至 7 日預訂；如屬學校 STEAM 旺季（3 至 7 月及 11 至 12 月）或多日大型展覽，建議提前 2 至 3 星期鎖定檔期。",
    },
  },
  {
    question: {
      en: "What venue setup or power is required on event day?",
      zh: "活動當日場地需要準備甚麼空間或電源？",
    },
    answer: {
      en: "A flat indoor floor (3m × 3m for Unitree Go2 Pro; 1.5m–2m for Microduck Replica or Aloha Mini) and access to one standard 13A Hong Kong wall socket for charging spare batteries. No special venue Wi-Fi is required for core demonstrations.",
      zh: "只需平整室內場地（Unitree Go2 Pro 建議 3 米 × 3 米；Microduck Replica 及 Aloha Mini 約 1.5 至 2 米）以及一個標準香港 13A 電源插座供備用電池充電。核心示範無須依賴場地 Wi-Fi。",
    },
  },
];

export function buildContactLinks(summary: string, organization: string) {
  const subject = "ROBO-HIRE Robot Rental Inquiry" + (organization ? " - " + organization : "");
  return {
    whatsappHref: `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(summary)}`,
    mailtoHref: `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`,
  };
}
