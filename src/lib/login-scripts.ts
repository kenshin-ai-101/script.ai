export type LoginScriptLineType =
  | "scene"
  | "action"
  | "character"
  | "dialogue"
  | "transition";

export type LoginScriptLine = {
  type: LoginScriptLineType;
  text: string;
};

export type LoginScript = {
  id: string;
  title: string;
  lines: LoginScriptLine[];
};

export const LOGIN_SIDE_VIDEO =
  "https://r2.laper.ai/laper-web-assets/loginside.mp4";

export const LOGIN_SCRIPT_CHAR_MS: Record<LoginScriptLineType, number> = {
  scene: 8,
  character: 5,
  dialogue: 4,
  action: 5,
  transition: 10,
};

const EN_SCRIPTS: LoginScript[] = [
  {
    id: "social_network",
    title: "THE SOCIAL NETWORK",
    lines: [
      { type: "scene", text: "INT. CONFERENCE ROOM - DAY" },
      {
        type: "action",
        text: "MARK ZUCKERBERG sits across from LAWYERS. Cold. Calculating.",
      },
      { type: "character", text: "LAWYER" },
      { type: "dialogue", text: "Mr. Zuckerberg, do I have your full attention?" },
      { type: "character", text: "MARK ZUCKERBERG" },
      { type: "dialogue", text: "No." },
      { type: "character", text: "LAWYER" },
      { type: "dialogue", text: "Do you think I deserve it?" },
      { type: "character", text: "MARK ZUCKERBERG" },
      { type: "dialogue", text: "What?" },
      { type: "character", text: "LAWYER" },
      {
        type: "dialogue",
        text: "Do you think I deserve your full attention?",
      },
      {
        type: "character",
        text: "MARK ZUCKERBERG",
      },
      {
        type: "dialogue",
        text: "I think if your clients are innocent, it's because they're morons.",
      },
      { type: "transition", text: "SMASH CUT TO:" },
    ],
  },
  {
    id: "inception",
    title: "INCEPTION",
    lines: [
      { type: "scene", text: "INT. WAREHOUSE - DREAM LEVEL 2 - DAY" },
      {
        type: "action",
        text: "COBB and ARIADNE walk through a folding city. Gravity shifts.",
      },
      { type: "character", text: "ARIADNE" },
      { type: "dialogue", text: "Why are we here?" },
      { type: "character", text: "COBB" },
      { type: "dialogue", text: "This is my world. I built all of this." },
      {
        type: "action",
        text: "Buildings FOLD upward, defying physics.",
      },
      { type: "character", text: "ARIADNE" },
      { type: "dialogue", text: "How is this possible?" },
      { type: "character", text: "COBB" },
      {
        type: "dialogue",
        text: "In dreams, your mind creates and perceives the world simultaneously. It's so fast, you don't realize it's happening.",
      },
      { type: "action", text: "The world COLLAPSES around them." },
      { type: "transition", text: "MATCH CUT TO:" },
    ],
  },
];

const ZH_SCRIPTS: LoginScript[] = [
  {
    id: "startup_dream",
    title: "硅谷创业梦",
    lines: [
      { type: "scene", text: "内景. 车库 - 深夜" },
      {
        type: "action",
        text: "杂乱的桌子上摆满了笔记本电脑和披萨盒。艾米莉（28岁，T恤牛仔裤）疯狂地敲击键盘。",
      },
      { type: "character", text: "艾米莉" },
      { type: "dialogue", text: "我们做到了！算法终于跑通了！" },
      {
        type: "action",
        text: "她的联合创始人杰克冲进来，手里拿着手机。",
      },
      { type: "character", text: "杰克" },
      { type: "dialogue", text: "红杉资本要见我们！他们想投一千万！" },
      { type: "character", text: "艾米莉" },
      { type: "dialogue", text: "什么？我们还没有产品原型！" },
      { type: "character", text: "杰克" },
      { type: "dialogue", text: "他们不在乎。他们投的是团队，是愿景。" },
      {
        type: "action",
        text: "艾米莉站起来，走到白板前。上面写满了代码和商业模型。",
      },
      { type: "character", text: "艾米莉" },
      { type: "dialogue", text: "那我们最好有个该死的愿景。" },
      {
        type: "action",
        text: "她拿起马克笔，开始写下大大的三个字：改变世界。",
      },
      { type: "character", text: "杰克" },
      { type: "dialogue", text: "（微笑）这就是我们的愿景。" },
      { type: "action", text: "两人击掌。窗外天空开始泛白。" },
      { type: "transition", text: "淡入：" },
    ],
  },
];

let lastScriptIndex = -1;

export function pickLoginScript(locale: string): LoginScript {
  const pool = locale.startsWith("zh") ? ZH_SCRIPTS : EN_SCRIPTS;
  let index: number;
  do {
    index = Math.floor(Math.random() * pool.length);
  } while (index === lastScriptIndex && pool.length > 1);
  lastScriptIndex = index;
  return pool[index]!;
}
