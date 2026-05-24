import type { Locale } from "@/i18n/config";
import type { EntityThemeColorKey } from "@/lib/entity-theme-colors";

export type EntityColorLabels = Record<
  EntityThemeColorKey | "custom",
  { name: string } | string
>;

function label(name: string): { name: string } {
  return { name };
}

const EN: EntityColorLabels = {
  racing_green: label("Racing Green"),
  british_green: label("British Green"),
  emerald_forest: label("Emerald Forest"),
  jade_green: label("Jade Green"),
  tiffany_cyan: label("Tiffany Cyan"),
  persian_green: label("Persian Green"),
  deep_teal: label("Deep Teal"),
  midnight_teal: label("Midnight Teal"),
  grass_green: label("Grass Green"),
  spring_green: label("Spring Green"),
  military_olive: label("Military Olive"),
  olive_drab: label("Olive Drab"),
  oscar_gold: label("Oscar Gold"),
  amber_gold: label("Amber Gold"),
  burnt_orange: label("Burnt Orange"),
  copper_rust: label("Copper Rust"),
  royal_purple: label("Royal Purple"),
  deep_violet: label("Deep Violet"),
  magic_purple: label("Magic Purple"),
  orchid_purple: label("Orchid Purple"),
  rose_red: label("Rose Red"),
  cerise: label("Cerise"),
  burgundy_rose: label("Burgundy Rose"),
  fuchsia_pink: label("Fuchsia Pink"),
  ferrari_red: label("Ferrari Red"),
  crimson_blood: label("Crimson Blood"),
  signal_red: label("Signal Red"),
  scarlet: label("Scarlet"),
  cobalt_blue: label("Cobalt Blue"),
  sapphire_blue: label("Sapphire Blue"),
  ocean_blue: label("Ocean Blue"),
  cerulean: label("Cerulean"),
  indigo_blue: label("Indigo Blue"),
  slate_forest: label("Slate Forest"),
  charcoal_green: label("Charcoal Green"),
  sage_gray: label("Sage Gray"),
  lichen_gray: label("Lichen Gray"),
  custom: "Custom",
};

const ZH: EntityColorLabels = {
  racing_green: label("赛车绿"),
  british_green: label("英式绿"),
  emerald_forest: label("翡翠森林"),
  jade_green: label("玉绿"),
  tiffany_cyan: label("蒂芙尼青"),
  persian_green: label("波斯绿"),
  deep_teal: label("深青绿"),
  midnight_teal: label("午夜青"),
  grass_green: label("草绿"),
  spring_green: label("春绿"),
  military_olive: label("军橄榄"),
  olive_drab: label("橄榄褐"),
  oscar_gold: label("奥斯卡金"),
  amber_gold: label("琥珀金"),
  burnt_orange: label("焦橙"),
  copper_rust: label("铜锈"),
  royal_purple: label("皇家紫"),
  deep_violet: label("深紫"),
  magic_purple: label("幻紫"),
  orchid_purple: label("兰花紫"),
  rose_red: label("玫瑰红"),
  cerise: label("樱桃红"),
  burgundy_rose: label("酒红玫瑰"),
  fuchsia_pink: label("品红"),
  ferrari_red: label("法拉利红"),
  crimson_blood: label("深血红"),
  signal_red: label("信号红"),
  scarlet: label("猩红"),
  cobalt_blue: label("钴蓝"),
  sapphire_blue: label("蓝宝石"),
  ocean_blue: label("海蓝"),
  cerulean: label("蔚蓝"),
  indigo_blue: label("靛蓝"),
  slate_forest: label("板岩林"),
  charcoal_green: label("炭绿"),
  sage_gray: label("鼠尾草灰"),
  lichen_gray: label("地衣灰"),
  custom: "自定义",
};

const ES: EntityColorLabels = {
  racing_green: label("Verde racing"),
  british_green: label("Verde británico"),
  emerald_forest: label("Bosque esmeralda"),
  jade_green: label("Verde jade"),
  tiffany_cyan: label("Cian Tiffany"),
  persian_green: label("Verde persa"),
  deep_teal: label("Verde azulado profundo"),
  midnight_teal: label("Verde azulado medianoche"),
  grass_green: label("Verde hierba"),
  spring_green: label("Verde primavera"),
  military_olive: label("Oliva militar"),
  olive_drab: label("Oliva apagado"),
  oscar_gold: label("Oro Oscar"),
  amber_gold: label("Oro ámbar"),
  burnt_orange: label("Naranja quemado"),
  copper_rust: label("Óxido cobre"),
  royal_purple: label("Púrpura real"),
  deep_violet: label("Violeta profundo"),
  magic_purple: label("Púrpura mágico"),
  orchid_purple: label("Púrpura orquídea"),
  rose_red: label("Rojo rosa"),
  cerise: label("Cereza"),
  burgundy_rose: label("Rosa burdeos"),
  fuchsia_pink: label("Rosa fucsia"),
  ferrari_red: label("Rojo Ferrari"),
  crimson_blood: label("Carmesí sangre"),
  signal_red: label("Rojo señal"),
  scarlet: label("Escarlata"),
  cobalt_blue: label("Azul cobalto"),
  sapphire_blue: label("Azul zafiro"),
  ocean_blue: label("Azul océano"),
  cerulean: label("Cerúleo"),
  indigo_blue: label("Azul índigo"),
  slate_forest: label("Bosque pizarra"),
  charcoal_green: label("Verde carbón"),
  sage_gray: label("Gris salvia"),
  lichen_gray: label("Gris liquen"),
  custom: "Personalizado",
};

const BY_LOCALE: Record<Locale, EntityColorLabels> = {
  en: EN,
  zh: ZH,
  es: ES,
};

export function getEntityColorLabels(locale: Locale): EntityColorLabels {
  return BY_LOCALE[locale] ?? EN;
}

export function resolveColorLabelName(
  labels: EntityColorLabels,
  i18nKey: string,
): string {
  const entry = labels[i18nKey as keyof EntityColorLabels];
  if (entry && typeof entry === "object" && "name" in entry) {
    return entry.name;
  }
  if (typeof entry === "string") return entry;
  return i18nKey.replaceAll("_", " ");
}

/** Ensures every theme swatch has a label even if messages omit `common.colors`. */
export function mergeEntityColorLabels(
  locale: Locale,
  fromDict?: Partial<EntityColorLabels>,
): EntityColorLabels {
  return { ...getEntityColorLabels(locale), ...fromDict };
}
