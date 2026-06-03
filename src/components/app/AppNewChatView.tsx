"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  BookOpen,
  FileText,
  Feather,
  Lightbulb,
  Loader2,
  Plus,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { LaperApiError } from "@/lib/laper-api";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";
import { pathAfterCreateProject } from "@/lib/navigate-after-create-project";
import { localePath } from "@/lib/paths";
import { createAppProject } from "@/lib/projects";

function appNewPlaceholder(locale: string) {
  if (locale === "zh") return "从任何灵感或手头文件开始...";
  if (locale === "es")
    return "Empieza con una idea, un borrador o un archivo...";
  return "Start with an idea, a draft, or a file...";
}

type StarterKey = "format" | "idea" | "writing" | "plot" | "character";

type StarterItem = {
  key: StarterKey;
  Icon: LucideIcon;
};

const STARTERS: StarterItem[] = [
  { key: "format", Icon: FileText },
  { key: "idea", Icon: Lightbulb },
  { key: "writing", Icon: Feather },
  { key: "plot", Icon: BookOpen },
  { key: "character", Icon: UserRound },
];

const STARTER_COPY = {
  zh: {
    close: "关闭",
    files: "文件",
    removeFile: "移除文件",
    send: "开始创作",
    emptyHint: "先写一点想法，或者从下方选择一个任务。",
    labels: {
      format: "整理格式",
      idea: "临时想法",
      writing: "写作",
      plot: "剧情",
      character: "角色",
    },
    prompts: {
      format: [
        "把我粘贴的文本整理成标准剧本格式",
        "修正所有场景标题（内/外、地点、时间）",
        "把这段对白和动作按标准格式排版",
        "把这段小说节选转换成剧本场景",
        "统一全篇人物提示和对白缩进",
        "清理我的转场和镜头标题",
      ],
      idea: [
        "我有一个一句话想法，帮我发展成完整故事",
        "把这个前提发展成三个不同方向",
        "这个设定里可以挖掘出什么戏剧冲突？",
        "把我脑海里的场景变成一个开场",
        "为这个想法找到钩子和主题",
        "这个概念适合什么类型和篇幅？",
      ],
      writing: [
        "写一场发生在深夜便利店的戏",
        "给我的主角写一句带潜台词的对白",
        "把这场戏改得更紧张",
        "为这场戏写一个意想不到的结尾",
        "用动作和细节表现情绪，而不是对白",
        "给这段对白增加一层潜台词",
      ],
      plot: [
        "帮我搭一个三幕式大纲",
        "按《救猫咪》风格列出关键节拍",
        "让中点反转更有冲击力",
        "检查我的剧情有没有逻辑漏洞",
        "在第二幕加一个推动主角的转折点",
        "帮我把 A 故事和 B 故事编织在一起",
      ],
      character: [
        "设计一个有秘密和弱点的反派",
        "为我的主角写一份完整背景故事",
        "梳理这个角色的人物弧光",
        "让这两个角色的关系更丰富、更紧张",
        "给一个配角设计令人难忘的标志性特征",
        "明确每个角色想要什么、害怕什么",
      ],
    },
  },
  en: {
    close: "Close",
    files: "Files",
    removeFile: "Remove file",
    send: "Start creating",
    emptyHint: "Write a little first, or pick a starter below.",
    labels: {
      format: "Format",
      idea: "Quick idea",
      writing: "Writing",
      plot: "Plot",
      character: "Character",
    },
    prompts: {
      format: [
        "Turn my pasted text into proper screenplay format",
        "Fix every scene heading (INT/EXT, location, time of day)",
        "Lay out this dialogue and action in standard format",
        "Convert this novel excerpt into screenplay scenes",
        "Standardize character cues and dialogue indentation throughout",
        "Clean up my transitions and shot headings",
      ],
      idea: [
        "I have a one-line idea, help me grow it into a full story",
        "Spin this premise into three different directions",
        "What dramatic conflict can I mine from this setup?",
        "Turn the scene in my head into an opening",
        "Find a hook and a theme for this idea",
        "What genre and length suit this concept?",
      ],
      writing: [
        "Write a scene in a late-night convenience store",
        "Give my lead a line of dialogue with subtext",
        "Rewrite this scene with more tension",
        "Write an unexpected ending for this scene",
        "Show emotion through action and detail, not dialogue",
        "Add a layer of subtext to this dialogue",
      ],
      plot: [
        "Build me a three-act outline",
        "Lay out the key beats, Save the Cat style",
        "Make the midpoint twist hit harder",
        "Check my plot for logic holes",
        "Add a turning point that pushes my protagonist in act two",
        "Help me weave the A-story and B-story together",
      ],
      character: [
        "Design a villain with a secret and a weakness",
        "Write a full backstory for my lead",
        "Map out this character's arc",
        "Make these two characters' dynamic richer and tenser",
        "Give a supporting character a memorable signature trait",
        "Clarify what each character wants and fears",
      ],
    },
  },
  es: {
    close: "Cerrar",
    files: "Archivos",
    removeFile: "Quitar archivo",
    send: "Empezar",
    emptyHint: "Escribe una idea o elige una opción.",
    labels: {
      format: "Formato",
      idea: "Idea rápida",
      writing: "Escritura",
      plot: "Trama",
      character: "Personaje",
    },
    prompts: {
      format: [
        "Convierte mi texto pegado en formato correcto de guion",
        "Corrige todos los encabezados de escena (INT/EXT, lugar, hora)",
        "Maqueta este diálogo y acción en formato estándar",
        "Convierte este fragmento de novela en escenas de guion",
        "Estandariza las entradas de personaje y la sangría del diálogo",
        "Limpia mis transiciones y encabezados de plano",
      ],
      idea: [
        "Tengo una idea de una línea, ayúdame a convertirla en una historia completa",
        "Lleva esta premisa en tres direcciones diferentes",
        "¿Qué conflicto dramático puedo extraer de este planteamiento?",
        "Convierte la escena que tengo en mente en una apertura",
        "Encuentra un gancho y un tema para esta idea",
        "¿Qué género y duración encajan con este concepto?",
      ],
      writing: [
        "Escribe una escena en una tienda de conveniencia de madrugada",
        "Dale a mi protagonista una línea de diálogo con subtexto",
        "Reescribe esta escena con más tensión",
        "Escribe un final inesperado para esta escena",
        "Muestra la emoción con acción y detalle, no con diálogo",
        "Añade una capa de subtexto a este diálogo",
      ],
      plot: [
        "Construye un esquema en tres actos",
        "Enumera los beats clave al estilo Save the Cat",
        "Haz que el giro del punto medio golpee más fuerte",
        "Revisa mi trama en busca de agujeros lógicos",
        "Añade un punto de giro que empuje a mi protagonista en el segundo acto",
        "Ayúdame a entrelazar la historia A y la historia B",
      ],
      character: [
        "Diseña un villano con un secreto y una debilidad",
        "Escribe una historia de fondo completa para mi protagonista",
        "Traza el arco de este personaje",
        "Haz que la dinámica de estos dos personajes sea más rica y tensa",
        "Dale a un personaje secundario un rasgo distintivo memorable",
        "Aclara qué quiere y qué teme cada personaje",
      ],
    },
  },
} satisfies Record<
  string,
  {
    close: string;
    files: string;
    removeFile: string;
    send: string;
    emptyHint: string;
    labels: Record<StarterKey, string>;
    prompts: Record<StarterKey, string[]>;
  }
>;

function starterCopy(locale: string) {
  if (locale === "zh") return STARTER_COPY.zh;
  if (locale === "es") return STARTER_COPY.es;
  return STARTER_COPY.en;
}

function AppNewFooter() {
  const { dict, locale } = useDictionary();
  const legalTerms = localePath(locale, "legal/terms");
  const legalPrivacy = localePath(locale, "legal/privacy");

  return (
    <footer className="absolute inset-x-0 bottom-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-6 text-[13px] text-muted-foreground">
      <span>Laper AI, Inc.</span>
      <span aria-hidden>·</span>
      <a
        href="https://chunxiang.ai"
        target="_blank"
        rel="noreferrer"
        className="transition-colors hover:text-foreground"
      >
        ChunXiangZhao (CEO)
      </a>
      <span aria-hidden>·</span>
      <span>Hubei, Wuhan</span>
      <span aria-hidden>·</span>
      <a
        href="mailto:zhaochunxiang@laper.ai"
        className="transition-colors hover:text-foreground"
      >
        zhaochunxiang@laper.ai
      </a>
      <a href={legalTerms} className="transition-colors hover:text-foreground">
        {dict.hero.terms}
      </a>
      <span aria-hidden>·</span>
      <a href={legalPrivacy} className="transition-colors hover:text-foreground">
        {dict.hero.privacy}
      </a>
    </footer>
  );
}

function AppNewComposer({
  onSubmit,
  disabled,
}: {
  onSubmit: (message: string) => Promise<boolean>;
  disabled?: boolean;
}) {
  const { locale } = useDictionary();
  const copy = starterCopy(locale);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [activeStarter, setActiveStarter] = useState<StarterKey | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canSend = draft.trim().length > 0 || files.length > 0;
  const blocked = disabled || !canSend;

  const fitTextAreaToContent = useCallback(() => {
    const textArea = textAreaRef.current;
    if (!textArea) return;
    textArea.style.height = "auto";
    textArea.style.height = `${textArea.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    fitTextAreaToContent();
  }, [draft, fitTextAreaToContent]);

  const submit = useCallback(async () => {
    const text = draft.trim();
    if (disabled || (!text && files.length === 0)) return;

    const fileSections = await Promise.all(
      files.map(async (file) => {
        const isTextLike =
          file.type.startsWith("text/") ||
          /\.(fdx|fountain|md|markdown|txt|json|csv)$/i.test(file.name);
        if (!isTextLike || file.size > 250_000) {
          return `# File: ${file.name}\n[File selected; content not embedded]`;
        }
        return `# File: ${file.name}\n${await file.text()}`;
      }),
    );
    const submitted = await onSubmit(
      [text, ...fileSections].filter(Boolean).join("\n\n"),
    );
    if (submitted) {
      setDraft("");
      setFiles([]);
    }
  }, [disabled, draft, files, onSubmit]);

  const pickStarterPrompt = useCallback(
    (prompt: string) => {
      setDraft(prompt);
      setActiveStarter(null);
      window.requestAnimationFrame(() => {
        textAreaRef.current?.focus();
        fitTextAreaToContent();
      });
    },
    [fitTextAreaToContent],
  );

  return (
    <div className="w-full max-w-[704px]">
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_6px_24px_rgba(15,23,42,0.08)]">
        <div className="px-4 pt-3">
          <textarea
            ref={textAreaRef}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              fitTextAreaToContent();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (canSend) {
                  void submit();
                }
              }
            }}
            placeholder={appNewPlaceholder(locale)}
            aria-label={appNewPlaceholder(locale)}
            rows={1}
            disabled={disabled}
            autoFocus
            className="min-h-[54px] w-full resize-none overflow-hidden border-0 bg-transparent text-[18px] font-normal leading-[1.65] text-foreground outline-none placeholder:text-muted-foreground/60 disabled:opacity-60"
          />
        </div>

        {files.length > 0 ? (
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {files.map((file, index) => (
              <span
                key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                className="inline-flex max-w-[240px] items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                title={file.name}
              >
                <span className="truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setFiles((current) =>
                      current.filter((_, fileIndex) => fileIndex !== index),
                    )
                  }
                  disabled={disabled}
                  aria-label={copy.removeFile}
                  className="text-muted-foreground/70 transition-colors hover:text-foreground disabled:cursor-not-allowed"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <div className="flex h-11 items-center justify-between px-3 pb-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            disabled={disabled}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (selected.length > 0) {
                setFiles((current) => [...current, ...selected]);
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="inline-flex h-8 items-center gap-1.5 rounded-2xl border border-border bg-background px-3 text-sm text-foreground shadow-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>{copy.files}</span>
          </button>
          {(canSend || disabled) && (
            <button
              type="button"
              onClick={() => void submit()}
              disabled={blocked}
              aria-label={copy.send}
              title={copy.send}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-30"
            >
              {disabled ? (
                <Loader2 className="h-[17px] w-[17px] animate-spin" />
              ) : (
                <ArrowUp className="h-[17px] w-[17px]" />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-3 min-h-9">
        <div
          className={`flex flex-wrap items-center justify-center gap-2 transition-opacity duration-150 ${
            activeStarter ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          {STARTERS.map(({ key, Icon }) => (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => setActiveStarter(key)}
              className="inline-flex h-9 items-center gap-2 rounded-2xl border border-border bg-card px-3.5 text-sm text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon className="h-[15px] w-[15px] text-muted-foreground/60" />
              <span>{copy.labels[key]}</span>
            </button>
          ))}
        </div>

        {activeStarter ? (
          <div className="absolute inset-x-0 top-0 z-10 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_18px_46px_rgba(15,23,42,0.16)]">
            <div className="p-2">
              <div className="flex items-center justify-between pl-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                  {(() => {
                    const Icon =
                      STARTERS.find((starter) => starter.key === activeStarter)
                        ?.Icon ?? Sparkles;
                    return (
                      <Icon className="h-[15px] w-[15px] text-muted-foreground" />
                    );
                  })()}
                  {copy.labels[activeStarter]}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStarter(null)}
                  title={copy.close}
                  aria-label={copy.close}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1 flex flex-col">
                {copy.prompts[activeStarter].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickStarterPrompt(prompt)}
                    className="rounded-lg px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function titleFromPrompt(message: string, fallback: string) {
  const firstLine =
    message
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^#+\s*File:\s*/i, "")
          .replace(/^#+\s*/, "")
          .trim(),
      )
      .find(Boolean) ?? fallback;
  return firstLine.length > 48
    ? `${firstLine.slice(0, 48).trim()}...`
    : firstLine;
}

export function AppNewChatView() {
  const router = useRouter();
  const { dict, locale } = useDictionary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (message: string) => {
      const prompt = message.trim();
      if (!prompt) return false;
      setBusy(true);
      setError(null);
      try {
        const project = await createAppProject({
          title: titleFromPrompt(prompt, dict.app.list.newScript),
        });
        router.push(
          pathAfterCreateProject(locale, project.id, {
            initialPrompt: prompt,
            autoOpenCopilot: true,
          }),
        );
        return true;
      } catch (err) {
        if (err instanceof LaperApiError && err.isProjectLimitReached) {
          openSubscriptionLimitModal("project_limit");
          setBusy(false);
          return false;
        }
        setError(err instanceof Error ? err.message : dict.app.loginRequired);
        setBusy(false);
        return false;
      }
    },
    [dict.app.list.newScript, dict.app.loginRequired, locale, router],
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col items-center justify-center px-6 pb-14">
      <div className="mb-9">
        <Logo size={34} showWordmark wordmarkClassName="text-[40px]" priority />
      </div>
      <AppNewComposer onSubmit={submit} disabled={busy} />
      {error ? (
        <div className="mt-3 w-full max-w-[704px] rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      <AppNewFooter />
    </div>
  );
}
