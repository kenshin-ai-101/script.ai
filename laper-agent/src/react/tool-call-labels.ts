import type { ScreenwritingAgentLabels } from "./context";

/** Production chatPanel tool phrase catalog (zh). */
const TOOL_LABELS_ZH: Record<string, string> = {
  "tool.phrase.inProgress": "正在{{intent}}",
  "tool.phrase.done": "已{{intent}}",
  "tool.phrase.failed": "{{intent}}失败",
  "tool.fallback": "处理请求",
  "tool.intent.sep": "",
  "tool.suffix.list": "列表",
  "tool.suffix.node": "剧本",

  "tool.action.read_script": "查阅剧本",
  "tool.action.grep_script": "检索剧本",
  "tool.action.read_entities": "查看",
  "tool.action.edit_script": "更新",
  "tool.action.edit_entity": "更新",
  "tool.action.read_file": "阅读文件",
  "tool.action.list_files": "列出文件",
  "tool.action.grep_workspace": "搜索工作区",
  "tool.action.file_stat": "查看文件信息",

  "tool.enum.scope_mode.full": "全文",
  "tool.enum.scope_mode.outline": "大纲",
  "tool.enum.scope_mode.scene": "场次",
  "tool.enum.scope_mode.node": "节点",
  "tool.enum.scope_mode.range": "范围",

  "tool.enum.entity_type.project_meta": "项目信息",
  "tool.enum.entity_type.outline": "故事大纲",
  "tool.enum.entity_type.characters": "人物",
  "tool.enum.entity_type.character": "人物",
  "tool.enum.entity_type.locations": "地点",
  "tool.enum.entity_type.location": "地点",
  "tool.enum.entity_type.location_groups": "地点分组",
  "tool.enum.entity_type.location_group": "地点分组",
  "tool.enum.entity_type.beats": "节拍",
  "tool.enum.entity_type.beat": "节拍",
  "tool.enum.entity_type.scenes": "场次",
  "tool.enum.entity_type.scene": "场次",
  "tool.enum.entity_type.props": "道具",
  "tool.enum.entity_type.prop": "道具",
  "tool.enum.entity_type.shots": "镜头",
  "tool.enum.entity_type.shot": "镜头",

  "tool.enum.op.insert": "写入",
  "tool.enum.op.patch": "修改",
  "tool.enum.op.replace": "替换",
  "tool.enum.op.delete": "删除",
  "tool.enum.op.move": "移动",
  "tool.enum.op.create": "创建",
  "tool.enum.op.update": "更新",
  "tool.enum.op.create_character": "创建人物",
  "tool.enum.op.create_location": "创建地点",
  "tool.enum.op.create_beat": "创建节拍",
  "tool.enum.op.create_scene": "创建场次",
  "tool.enum.op.upsert_characters": "创建人物",
  "tool.enum.op.upsert_locations": "创建地点",
  "tool.enum.op.upsert_beats": "修改节拍",
  "tool.enum.op.replace_beats": "修改节拍",
  "tool.enum.op.update_project_meta": "更新项目信息",

  "tool.enum.outline_mode.append": "追加",
  "tool.enum.outline_mode.replace": "替换",
};

const TOOL_LABELS_EN: Record<string, string> = {
  "tool.phrase.inProgress": "{{intent}}…",
  "tool.phrase.done": "{{intent}}",
  "tool.phrase.failed": "{{intent}} failed",
  "tool.fallback": "Working",
  "tool.intent.sep": " ",
  "tool.suffix.list": " list",
  "tool.suffix.node": " script",

  "tool.action.read_script": "Review script",
  "tool.action.grep_script": "Search script",
  "tool.action.read_entities": "Review",
  "tool.action.edit_script": "Update",
  "tool.action.edit_entity": "Update",
  "tool.action.read_file": "Read file",
  "tool.action.list_files": "List files",
  "tool.action.grep_workspace": "Search workspace",
  "tool.action.file_stat": "Inspect file",

  "tool.enum.scope_mode.full": "full script",
  "tool.enum.scope_mode.outline": "outline",
  "tool.enum.scope_mode.scene": "scene",
  "tool.enum.scope_mode.node": "node",
  "tool.enum.scope_mode.range": "range",

  "tool.enum.entity_type.project_meta": "project info",
  "tool.enum.entity_type.outline": "story outline",
  "tool.enum.entity_type.characters": "characters",
  "tool.enum.entity_type.character": "character",
  "tool.enum.entity_type.locations": "locations",
  "tool.enum.entity_type.location": "location",
  "tool.enum.entity_type.beats": "beats",
  "tool.enum.entity_type.beat": "beat",
  "tool.enum.entity_type.scenes": "scenes",
  "tool.enum.entity_type.scene": "scene",

  "tool.enum.op.insert": "write",
  "tool.enum.op.patch": "edit",
  "tool.enum.op.replace": "replace",
  "tool.enum.op.delete": "delete",
  "tool.enum.op.create": "create",
  "tool.enum.op.update": "update",
  "tool.enum.op.create_character": "create character",
  "tool.enum.op.create_location": "create location",
  "tool.enum.op.create_beat": "create beat",
  "tool.enum.op.create_scene": "create scene",
  "tool.enum.op.upsert_characters": "create characters",
  "tool.enum.op.upsert_locations": "create locations",
  "tool.enum.op.upsert_beats": "update beats",
  "tool.enum.op.replace_beats": "update beats",
  "tool.enum.op.update_project_meta": "update project info",
};

function interpolate(
  template: string,
  values: Record<string, string | undefined>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "");
}

export function createToolCallLabelTranslator(
  locale: "zh" | "en" = "zh",
): (key: string, options?: { defaultValue?: string; intent?: string }) => string {
  const catalog = locale === "zh" ? TOOL_LABELS_ZH : TOOL_LABELS_EN;
  return (key, options) => {
    const template = catalog[key] ?? options?.defaultValue ?? key;
    if (options?.intent !== undefined) {
      return interpolate(template, { intent: options.intent }).trim();
    }
    return template;
  };
}

/** Map legacy agent labels locale hint — default zh for this product surface. */
export function toolCallLabelsFromAgentLabels(_labels: ScreenwritingAgentLabels) {
  return createToolCallLabelTranslator("zh");
}
