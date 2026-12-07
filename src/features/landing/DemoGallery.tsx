import {
  Terminal,
  Code2,
  FolderTree,
  Palette,
  Sparkles,
  Shield,
  Upload,
  Settings,
  Zap,
  Command,
  Share2,
  MessageSquare,
  Bot,
  Boxes,
  Activity,
  Gauge,
  SquareTerminal,
  Columns2,
  PanelsTopLeft,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Callout {
  label: string;
  icon: React.ReactNode;
  position: string;
  animation: string;
}

interface DemoItem {
  step: number;
  title: string;
  subtitle: string;
  subtitleIcon: LucideIcon;
  description: string;
  image: string;
  accent: string;
  glow: string;
  callouts: Callout[];
}

const demos: DemoItem[] = [
  {
    step: 1,
    title: "Command & Discover",
    subtitle: "Command Palette",
    subtitleIcon: Command,
    description:
      "Open the command palette to search 174+ suggestions, ask the AI for a command in plain English, fire off git quick-actions, and fuzzy-search your shell history — all without leaving the keyboard.",
    image: "/1.png",
    accent: "from-green-500 to-emerald-600",
    glow: "bg-green-500/15",
    callouts: [
      { label: "Command Palette", icon: <Command className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Ask AI", icon: <Sparkles className="w-3 h-3" />, position: "bottom-20 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 2,
    title: "Customize Everything",
    subtitle: "Settings & Themes",
    subtitleIcon: Settings,
    description:
      "17+ terminal themes with live preview, per-session font size & weight controls, behavior toggles for autocomplete, AI suggestions, and diagnostics. Make every session uniquely yours.",
    image: "/2.png",
    accent: "from-orange-500 to-amber-600",
    glow: "bg-orange-500/15",
    callouts: [
      { label: "17+ Themes", icon: <Palette className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Font Controls", icon: <Settings className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 3,
    title: "Collaborate in Real Time",
    subtitle: "Shared Terminal",
    subtitleIcon: Share2,
    description:
      "Create a shared session in one click and send a single link. Role-based permissions, live keystroke sync, typing indicators, and one-click kick or ban controls — multiplayer DevOps.",
    image: "/3.png",
    accent: "from-pink-500 to-rose-600",
    glow: "bg-pink-500/15",
    callouts: [
      { label: "One-Click Session", icon: <Share2 className="w-3 h-3" />, position: "top-6 left-4", animation: "animate-float" },
      { label: "Role Permissions", icon: <Shield className="w-3 h-3" />, position: "bottom-16 right-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 4,
    title: "Manage Files Visually",
    subtitle: "SFTP Client",
    subtitleIcon: FolderTree,
    description:
      "Browse, upload, download, rename, chmod, and delete through a visual file-tree. Compress to ZIP/TAR.GZ, extract archives, duplicate, copy content, and check permissions — plus drag-and-drop uploads and media preview.",
    image: "/4.png",
    accent: "from-blue-500 to-cyan-600",
    glow: "bg-blue-500/15",
    callouts: [
      { label: "Drag & Drop", icon: <Upload className="w-3 h-3" />, position: "top-8 right-4", animation: "animate-float" },
      { label: "Compress & Extract", icon: <FolderTree className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 5,
    title: "Edit With AI Beside You",
    subtitle: "Editor + AI Chat",
    subtitleIcon: MessageSquare,
    description:
      "Monaco-powered editor with a rich right-click menu — format with Prettier, lint with ESLint, fetch snippets, change all occurrences, and open the command palette — plus a built-in AI Chat panel that explains code and drafts changes.",
    image: "/5.png",
    accent: "from-violet-500 to-purple-600",
    glow: "bg-violet-500/15",
    callouts: [
      { label: "Prettier & ESLint", icon: <Code2 className="w-3 h-3" />, position: "top-6 left-4", animation: "animate-float" },
      { label: "Built-in AI Chat", icon: <Bot className="w-3 h-3" />, position: "bottom-16 right-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 6,
    title: "Complete Code With AI",
    subtitle: "AI Completion",
    subtitleIcon: Bot,
    description:
      "Inline AI completions appear as ghost text as you type — accept a word or the whole line with a keystroke. Powered by a collection of LLM providers you can switch on the fly, with an AI Chat sidebar for deeper help.",
    image: "/6.png",
    accent: "from-fuchsia-500 to-pink-600",
    glow: "bg-fuchsia-500/15",
    callouts: [
      { label: "Ghost-Text AI", icon: <Sparkles className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Multiple LLMs", icon: <Bot className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 7,
    title: "Monitor & Manage Ops",
    subtitle: "Docker & Widgets",
    subtitleIcon: Boxes,
    description:
      "Control Docker containers with start, stop, restart, and remove, watch a live resource monitor for CPU, memory, disk, and network, and pin prebuilt widgets like top processes, listening ports, and running services.",
    image: "/7.png",
    accent: "from-sky-500 to-blue-600",
    glow: "bg-sky-500/15",
    callouts: [
      { label: "Docker Control", icon: <Boxes className="w-3 h-3" />, position: "top-8 right-4", animation: "animate-float" },
      { label: "Resource Monitor", icon: <Activity className="w-3 h-3" />, position: "top-10 left-4", animation: "animate-float-delayed" },
      { label: "Live Widgets", icon: <Gauge className="w-3 h-3" />, position: "bottom-16 left-8", animation: "animate-float" },
    ],
  },
  {
    step: 8,
    title: "Editor + Terminal",
    subtitle: "Embedded Terminal",
    subtitleIcon: SquareTerminal,
    description:
      "Split your workspace with an embedded terminal panel below the editor. Run commands, see output, and edit code — all without switching tabs. Resize, minimize, or go full-screen.",
    image: "/8.png",
    accent: "from-emerald-500 to-green-600",
    glow: "bg-emerald-500/15",
    callouts: [
      { label: "Embedded Terminal", icon: <Terminal className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Resizable Panels", icon: <Zap className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 9,
    title: "Split & Multiplex",
    subtitle: "Split Panes",
    subtitleIcon: Columns2,
    description:
      "Split the terminal into stacked or side-by-side panes and drive multiple servers at once. Tabbed sessions, per-pane command blocks, and instant switching keep parallel work organized.",
    image: "/10.png",
    accent: "from-teal-500 to-cyan-600",
    glow: "bg-teal-500/15",
    callouts: [
      { label: "Split Panes", icon: <Columns2 className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Command Blocks", icon: <Zap className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 10,
    title: "One Home for Every Server",
    subtitle: "Remote Workspace",
    subtitleIcon: PanelsTopLeft,
    description:
      "A VS Code-style workspace with a welcome dashboard, saved SFTP connections in the sidebar, and one-click reconnect. Manage every host from a single remote code editor.",
    image: "/11.png",
    accent: "from-indigo-500 to-violet-600",
    glow: "bg-indigo-500/15",
    callouts: [
      { label: "Remote Workspace", icon: <PanelsTopLeft className="w-3 h-3" />, position: "top-8 right-4", animation: "animate-float" },
      { label: "Saved Connections", icon: <FolderTree className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
  {
    step: 11,
    title: "Tune Every Behavior",
    subtitle: "Behavior Controls",
    subtitleIcon: SlidersHorizontal,
    description:
      "Toggle ghost-text autocomplete, the AI suggestion box, the Ctrl+K command palette, explain-before-run, command blocks, diagnostics, and notifications — plus fine-grained font weight controls for the perfect setup.",
    image: "/12.png",
    accent: "from-amber-500 to-yellow-600",
    glow: "bg-amber-500/15",
    callouts: [
      { label: "Behavior Toggles", icon: <SlidersHorizontal className="w-3 h-3" />, position: "top-6 right-4", animation: "animate-float" },
      { label: "Explain Command", icon: <Sparkles className="w-3 h-3" />, position: "bottom-16 left-4", animation: "animate-float-delayed" },
    ],
  },
];

export const DemoGallery = () => {
  return (
    <section id="demo" className="container py-24 sm:py-32">
      <div className="text-center mb-20 space-y-4">
        <Badge variant="outline" className="text-xs px-3 py-1 border-primary/30 text-primary tracking-wider uppercase">
          Product Tour
        </Badge>
        <h2 className="text-3xl md:text-5xl font-bold">
          See It{" "}
          <span className="bg-gradient-to-b from-primary/60 to-primary text-transparent bg-clip-text">
            In Action
          </span>
        </h2>
        <p className="md:w-3/4 mx-auto text-xl text-muted-foreground">
          A quick walkthrough of how Terminus Web works — from connection to collaboration.
        </p>
      </div>

      <div className="space-y-32">
        {demos.map(({ step, title, subtitle, subtitleIcon: SubIcon, description, image, accent, glow, callouts }, index) => (
          <div
            key={title}
            className={`flex flex-col ${index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"} items-center gap-12 lg:gap-16`}
          >
            {/* Screenshot with callouts */}
            <div className="flex-1 w-full">
              <div className="group relative">
                <div className={`absolute -inset-4 rounded-3xl ${glow} blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700`} />
                <div className={`absolute -top-5 -left-5 z-20 w-12 h-12 rounded-2xl bg-gradient-to-br ${accent} text-white flex items-center justify-center text-lg font-bold shadow-xl`}>
                  {step}
                </div>

                <div className="relative rounded-2xl border border-border/40 bg-[#0A0A0A] overflow-hidden shadow-2xl shadow-black/30">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border/30 bg-gradient-to-r from-[#111111] to-[#0d0d0d]">
                    <div className="flex gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                      <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                      <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                    </div>
                    <div className="flex-1 mx-6">
                      <div className="mx-auto max-w-sm h-6 rounded-lg bg-[#1a1a1a] border border-border/20 flex items-center justify-center gap-1.5">
                        <Shield className="w-3 h-3 text-green-500/50" />
                        <span className="text-[11px] text-muted-foreground/40 font-mono">terminus.enjoys.in</span>
                      </div>
                    </div>
                  </div>

                  <div className="relative aspect-[16/10] overflow-hidden bg-[#0A0A0A]">
                    {image === "/3.png" ? (
                      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                        <img
                          src="/10.png"
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm scale-105"
                        />
                        <div className="absolute inset-0 bg-black/40" />
                        <div className="relative z-10 max-w-[300px] sm:max-w-[340px] rounded-2xl overflow-hidden border border-pink-500/40 shadow-2xl ring-1 ring-white/10">
                          <img
                            src={image}
                            alt={title}
                            className="w-full h-auto object-contain"
                          />
                        </div>
                      </div>
                    ) : image === "/12.png" ? (
                      <div className="relative w-full h-full flex overflow-hidden">
                        <div className="flex-1 relative overflow-hidden hidden sm:block">
                          <img
                            src="/1.png"
                            alt=""
                            className="w-full h-full object-cover object-left opacity-35 blur-[1px]"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0A0A0A]" />
                        </div>
                        <div className="w-full sm:w-[300px] md:w-[340px] shrink-0 h-full overflow-hidden border-l border-border/50 bg-[#0A0A0A] shadow-2xl relative z-10">
                          <img
                            src={image}
                            alt={title}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      </div>
                    ) : image === "/8.png" ? (
                      <div className="relative w-full h-full flex flex-col overflow-hidden">
                        <div className="h-[62%] relative overflow-hidden border-b border-border/60">
                          <img
                            src="/5.png"
                            alt=""
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="h-[38%] relative bg-[#0C0C10] flex flex-col">
                          <div className="h-5 px-3 bg-[#16161E] border-b border-border/30 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                            <span className="flex items-center gap-1.5 text-primary">
                              <Terminal className="w-3 h-3" /> TERMINAL
                            </span>
                            <span>bash — 80x24</span>
                          </div>
                          <div className="flex-1 overflow-hidden relative">
                            <img
                              src={image}
                              alt={title}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={image}
                        alt={title}
                        className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#0A0A0A]/50 to-transparent pointer-events-none" />
                  </div>
                </div>

                {callouts.map((callout, idx) => (
                  <div key={idx} className={`absolute ${callout.position} ${callout.animation} z-20 hidden md:flex`}>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card/95 border border-border/50 shadow-xl backdrop-blur-md text-[11px] font-semibold">
                      <span className="text-primary">{callout.icon}</span>
                      {callout.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Text content */}
            <div className="flex-1 space-y-5 text-center lg:text-left">
              <div className="flex items-center gap-3 justify-center lg:justify-start">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full bg-gradient-to-r ${accent} text-white`}>
                  <SubIcon className="w-3 h-3" />
                  {subtitle}
                </span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">{title}</h3>
              <p className="text-lg text-muted-foreground leading-relaxed">{description}</p>

              <div className="flex flex-wrap gap-2 justify-center lg:justify-start md:hidden">
                {callouts.map((c, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full bg-muted/60 border border-border/30 text-muted-foreground">
                    <span className="text-primary">{c.icon}</span>
                    {c.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
