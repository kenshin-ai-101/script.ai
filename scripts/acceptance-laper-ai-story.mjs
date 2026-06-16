/**
 * Local acceptance run for Script AI chat (ep_1 / 金台夕照 story).
 * Usage: node scripts/acceptance-laper-ai-story.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const outDir = resolve(root, ".acceptance-runs");
mkdirSync(outDir, { recursive: true });

const BASE = "http://localhost:3000";
const RECENTS = `${BASE}/app/recents`;

const STORY = `北京金台夕照的爱情故事
2011年4月11日上午，北京地铁10号线上，男生看到一位姑娘在读安.兰德的《源泉》。男生也非常喜欢这本书，他觉得他人生的很多智慧和勇气都源于这本书。因此当他遇到这个在嘈杂地铁里安静地读《源泉》的姑娘时，顿时产生了知遇知己的感觉，随后与姑娘进行了非常友好的交流。但地铁的速度快过了他的用勇气，在金台夕照站，姑娘下车了，没有留下联系方式。

**02**
在接下来的一周，男生非常懊悔，每天都缠着朋友向他倾诉自己的遭遇和苦恼。朋友忍无可忍，于是建议男生上微博去寻找姑娘，还建议他做一个视频以表诚恳。

于是，4月17日，男生发出了第一条微博："北京地铁10号线，往劲松方向。你在读Ayn Rand's \\"The Fountainhead\\"。我在读Tony Blair的自传。我们聊了几句，你在金台夕照站下车。没有留下联系。我想认识你。六度人脉理论说，地球上所有的人都可以通过六层以内的熟人链和任何其他人联系起来，男生认为只要有心，还是有希望找到姑娘的。

4月20日，男生做了一个3分钟的小视频，用粉笔画的形式把事情的经过演示了一遍。第二天，凤凰卫视把这个事情报道了，于是男生寻人启示突然被大家关注到，微博被转发了几千次，小半个北京城都在帮男生找姑娘。

**03**
4月22日凌晨，男生更新微博说他找到姑娘了，但并不是一个完美的结局。原来，姑娘特地注册了一个微博来回复男生，从她的视角断断续续地讲述了这个故事。大意是姑娘已有男友，是与她一起买下了那本《the fountainhead》的男孩子，那天的地铁相遇很美好也让她很开心，在查书评的时候才发现男生在找她，她很感谢男生的真诚，同时相信男生能找到自己的真爱。

**04**
但是，故事并没有就此结束，应该说，故事才刚刚开始。有一位女生围观了这个事情，在看到了故事的结尾后，她给男生微博留言，说这么美你们应该拍成故事呀，并写了几个画面，写得非常优美，引起了男生一位朋友的注意。

**05**
那时的女生在大学当老师多年，稳定的工作让她感到无聊，因此不断寻找着新的事物来改变自己沉闷的工作和生活，正是由于这些尝试，她认识了男生，也认识了其他新朋友。

**06**
优秀的人发着光，温暖自己的同时也照亮了别人；美好的爱情也发着光，光线冲破迷雾为迷路的人们指引了前进的方向。`;

function parseEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

function projectRefFromUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host.split(".")[0];
  } catch {
    return null;
  }
}

async function getSession(env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !serviceKey || !anonKey) {
    throw new Error("Missing Supabase env for auth bootstrap");
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: list, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1,
  });
  if (listErr) throw listErr;
  const user = list?.users?.[0];
  if (!user?.email) {
    throw new Error("No Supabase users found — sign in once on localhost first");
  }

  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: user.email,
    options: {
      redirectTo: RECENTS,
    },
  });
  if (linkErr) throw linkErr;

  const tokenHash = linkData?.properties?.hashed_token;
  if (!tokenHash) {
    throw new Error("Could not generate magic link token for E2E auth");
  }

  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: verifyData, error: verifyErr } = await anon.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });
  if (verifyErr) throw verifyErr;
  if (!verifyData.session) {
    throw new Error("verifyOtp did not return a session");
  }
  return {
    session: verifyData.session,
    supabaseUrl: url,
    anonKey,
  };
}

async function loginWithSession(page, session, supabaseUrl, anonKey) {
  await page.goto(`${BASE}/login`, {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  await page.evaluate(
    async ({ access_token, refresh_token, supabaseUrl, anonKey }) => {
      const { createBrowserClient } = await import(
        "https://esm.sh/@supabase/ssr@0.6.1"
      );
      const supabase = createBrowserClient(supabaseUrl, anonKey);
      const { error } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (error) throw error;
    },
    {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      supabaseUrl,
      anonKey,
    },
  );
  await page.goto(RECENTS, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  if (page.url().includes("/login")) {
    throw new Error("Session cookies were not persisted after setSession");
  }
}

async function openProject(page) {
  await page.goto(RECENTS, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  if (page.url().includes("/login")) {
    throw new Error("Still redirected to login");
  }

  const storyCard = page.getByText("北京金台夕照的爱情故事").first();
  if (await storyCard.isVisible({ timeout: 8000 }).catch(() => false)) {
    await storyCard.click();
    await page.waitForURL(/\/app\/project\//, { timeout: 60_000 });
    return page.url();
  }

  const newScript = page.getByText("新剧本").first();
  if (await newScript.isVisible({ timeout: 5000 }).catch(() => false)) {
    await newScript.click();
    await page.waitForURL(/\/app\/project\//, { timeout: 60_000 });
    return page.url();
  }

  const createNav = page.getByRole("button", { name: /^新建$/ }).first();
  if (await createNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    await createNav.click();
    await page.waitForURL(/\/app\/project\//, { timeout: 60_000 });
    return page.url();
  }

  const projectLink = page.locator('a[href*="/app/project/"]').first();
  if (await projectLink.isVisible({ timeout: 8000 }).catch(() => false)) {
    await projectLink.click();
    await page.waitForURL(/\/app\/project\//, { timeout: 30_000 });
    return page.url();
  }

  throw new Error("Could not create or open a project");
}

function normalizeEp1Url(url) {
  const u = new URL(url);
  const parts = u.pathname.split("/").filter(Boolean);
  const projectIdx = parts.indexOf("project");
  if (projectIdx === -1) throw new Error("Not a project URL: " + url);
  const projectId = parts[projectIdx + 1];
  u.pathname = u.pathname.replace(
    /\/ep_[^/]+/,
    "/ep_1",
  );
  if (!u.pathname.includes("/ep_")) {
    const parts = u.pathname.split("/").filter(Boolean);
    const projectIdx = parts.indexOf("project");
    const projectId = parts[projectIdx + 1];
    u.pathname = `/app/project/${projectId}/ep_1/script`;
  } else if (!u.pathname.endsWith("/script")) {
    u.pathname = u.pathname.replace(/\/[^/]+$/, "/script");
  }
  return u.toString();
}

async function run() {
  const env = parseEnv(readFileSync(resolve(root, ".env.local"), "utf8"));
  const { session, supabaseUrl, anonKey } = await getSession(env);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "zh-CN",
  });
  const page = await context.newPage();
  const report = {
    startedAt: new Date().toISOString(),
    checks: [],
    toolBubbles: [],
    urlBefore: null,
    urlAfter: null,
    errors: [],
  };

  const pass = (id, detail) => report.checks.push({ id, status: "PASS", detail });
  const fail = (id, detail) => report.checks.push({ id, status: "FAIL", detail });
  const warn = (id, detail) => report.checks.push({ id, status: "WARN", detail });

  try {
    await loginWithSession(page, session, supabaseUrl, anonKey);
    pass("auth", "Supabase session established in browser");

    const projectUrl = await openProject(page);
    const ep1Url = normalizeEp1Url(projectUrl);
    await page.goto(ep1Url, { waitUntil: "networkidle", timeout: 60_000 });
    report.urlBefore = page.url();
    pass("ep1_page", report.urlBefore);

    await page.screenshot({
      path: resolve(outDir, "01-ep1-script.png"),
      fullPage: false,
    });

    await page.waitForTimeout(3000);
    await page.evaluate(() => {
      window.__laperAI?.openPanel();
    });
    await page.waitForTimeout(1200);

    const input = page.locator("textarea").last();
    await input.waitFor({ state: "visible", timeout: 30_000 });
    pass("open_panel", "Script AI panel opened (textarea visible)");
    await page.screenshot({
      path: resolve(outDir, "02-panel-open.png"),
      fullPage: false,
    });

    await input.fill(
      `请根据以下故事创建完整剧本项目：查阅剧本、生成角色、地点、场次、剧本和节拍。\n\n${STORY}`,
    );

    const send = page.getByRole("button", { name: /发送|Send/i }).last();
    if (await send.isEnabled().catch(() => false)) {
      await send.click();
    } else {
      await input.press("Enter");
    }
    pass("story_sent", "Story submitted to Script AI");

    const deadline = Date.now() + 300_000;
    let sawThinking = false;
    let sawInProgress = false;
    let sawDone = false;
    const seenLabels = new Set();

    while (Date.now() < deadline) {
      const bodyText = await page.locator("body").innerText();
      for (const line of bodyText.split("\n")) {
        const t = line.trim();
        if (!t) continue;
        if (/正在/.test(t) && /(查阅|创建|修改|查看|写入|更新)/.test(t)) {
          sawInProgress = true;
          seenLabels.add(t);
        }
        if (/^已/.test(t) && /(查阅|创建|修改|查看|写入|更新|剧本|人物|地点|场次|节拍)/.test(t)) {
          sawDone = true;
          seenLabels.add(t);
        }
        if (/卡住了|Martini|Rolling|Thinking|思考/i.test(t)) {
          sawThinking = true;
        }
      }

      report.toolBubbles = [...seenLabels];

      const busy =
        (await page.locator(".animate-spin").count()) > 0 ||
        /正在/.test(bodyText);
      if (sawDone && !busy) break;
      await page.waitForTimeout(1500);
    }

    report.urlAfter = page.url();
    await page.screenshot({
      path: resolve(outDir, "03-after-agent.png"),
      fullPage: false,
    });

    if (sawInProgress) pass("tool_in_progress", "Saw in-progress tool labels (正在…)");
    else fail("tool_in_progress", "No in-progress tool bubble text observed");

    if (sawDone) pass("tool_done", "Saw completed tool labels (已…)");
    else fail("tool_done", "No completed tool bubble text observed");

    if (sawThinking) pass("thinking", "Thinking indicator phrases appeared");
    else warn("thinking", "No thinking phrase detected (may have finished quickly)");

    const beforeDim = report.urlBefore.match(/\/(script|beats|characters|locations|scenes)(?:\?|$|\/)/)?.[1];
    const afterDim = report.urlAfter.match(/\/(script|beats|characters|locations|scenes)(?:\?|$|\/)/)?.[1];
    if (beforeDim && afterDim && beforeDim === afterDim) {
      pass("no_auto_nav", `Stayed on ${afterDim} (no forced dimension jump)`);
    } else if (beforeDim && afterDim && beforeDim !== afterDim) {
      fail("no_auto_nav", `Navigated ${beforeDim} → ${afterDim} during agent run`);
    } else {
      warn("no_auto_nav", `Could not compare dimensions: ${report.urlBefore} → ${report.urlAfter}`);
    }

    const expectedPatterns = [/查阅.*剧本/, /人物|角色|地点|场次|节拍|剧本/];
    const matched = expectedPatterns.filter((re) =>
      [...seenLabels].some((l) => re.test(l)),
    );
    if (matched.length >= 2) {
      pass("story_flow_labels", `Tool labels cover script workflow (${matched.length} patterns)`);
    } else {
      warn(
        "story_flow_labels",
        `Limited tool labels captured: ${[...seenLabels].slice(0, 12).join(" | ")}`,
      );
    }
  } catch (err) {
    report.errors.push(err instanceof Error ? err.message : String(err));
    fail("runtime", report.errors.at(-1));
    await page.screenshot({
      path: resolve(outDir, "error.png"),
      fullPage: false,
    }).catch(() => {});
  } finally {
    report.finishedAt = new Date().toISOString();
    const outPath = resolve(outDir, `report-${Date.now()}.json`);
    writeFileSync(outPath, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    console.log("Screenshots + report:", outDir);
    await browser.close();
    const failed = report.checks.filter((c) => c.status === "FAIL").length;
    process.exit(failed > 0 || report.errors.length > 0 ? 1 : 0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
