export type Testimonial = {
  id: number;
  quote: string;
  author: string;
  handle: string;
  location: string;
  avatar: string;
};

/** From laper.ai UserTestimonials — multilingual quotes as on production */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
    quote:
      "Switched our team to Script and our writing productivity jumped 80%. Real-time collab made remote writing actually work. The AI assistant is a game-changer for breaking through writer's block.",
    author: "Sarah Chen",
    handle: "@sarahwritesfilm",
    location: "🇺🇸 Los Angeles, USA",
    avatar:
      "https://pbs.twimg.com/profile_images/1869431171202826240/3aoBwvU-_normal.jpg",
  },
  {
    id: 2,
    quote:
      "La herramienta de guionismo más útil, punto. Autocompletado rápido e inteligente cuando lo necesitas, formato perfecto, atajos sensibles... todo simplemente funciona.",
    author: "Marcus Rodriguez",
    handle: "@screenwriter_marc",
    location: "🇪🇸 Madrid, España",
    avatar:
      "https://pbs.twimg.com/profile_images/1919136135978053632/ttJzyq58_normal.jpg",
  },
  {
    id: 3,
    quote:
      "最好的写作工具都有自主性滑块——你可以控制给予AI多少独立性。用Script,你可以Tab补全、Cmd+K定向编辑,或者让它全自动运行。你的选择。",
    author: "Emily Park",
    handle: "@emilyparks_prod",
    location: "🇰🇷 Seoul, South Korea",
    avatar:
      "https://pbs.twimg.com/profile_images/1945971285923672064/w8gZDL-D_normal.png",
  },
  {
    id: 4,
    quote:
      "Script est l'avenir de l'écriture de scénarios. L'IA comprend parfaitement la structure narrative et les arcs de personnages. C'est comme avoir un showrunner expérimenté à vos côtés.",
    author: "David Laurent",
    handle: "@davidlaurent_film",
    location: "🇫🇷 Paris, France",
    avatar:
      "https://pbs.twimg.com/profile_images/1938107642829774848/XZHZ4sbT_normal.jpg",
  },
  {
    id: 5,
    quote:
      "レガシーな脚本ソフトは大嫌いです。ScriptのAI駆動型ライティングが大好きです。これは狂気だ。",
    author: "佐藤健太",
    handle: "@kenta_writer",
    location: "🇯🇵 Tokyo, Japan",
    avatar:
      "https://pbs.twimg.com/profile_images/1754025659180187649/AAG78n19_normal.jpg",
  },
  {
    id: 6,
    quote:
      "Unser gesamtes Studio ist auf Script umgestiegen. Die Produktivitätssteigerung ist messbar - von Wochen auf Tage. Die Zukunft des Drehbuchschreibens ist da.",
    author: "Anna Müller",
    handle: "@annamueller_prod",
    location: "🇩🇪 Berlin, Deutschland",
    avatar:
      "https://pbs.twimg.com/profile_images/1963776751433359360/DNNB2f31_normal.jpg",
  },
];
