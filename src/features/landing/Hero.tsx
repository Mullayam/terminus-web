import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { GitHubLogoIcon } from "@radix-ui/react-icons";
import { ArrowRight, Terminal, Users, Shield, Sparkles, FolderTree, Code2 } from "lucide-react";

const heroScreenshots = [
  {
    src: "/1.png",
    alt: "SSH terminal command palette with AI-powered command suggestions",
    callouts: [
      { label: "Command Palette", position: "top-8 right-4", anim: "animate-float" },
      { label: "Ask AI Commands", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/2.png",
    alt: "Terminal settings with 17+ themes and font customization",
    callouts: [
      { label: "17+ Themes", position: "top-8 right-4", anim: "animate-float" },
      { label: "Font Controls", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/3.png",
    frameType: "modal",
    alt: "Collaborative terminal session sharing with role-based access",
    callouts: [
      { label: "Share Session", position: "top-8 left-4", anim: "animate-float" },
      { label: "Role Permissions", position: "bottom-16 right-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/4.png",
    alt: "SFTP file manager with compress, extract and full context menu",
    callouts: [
      { label: "Compress & Extract", position: "top-8 right-4", anim: "animate-float" },
      { label: "Full Context Menu", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/5.png",
    alt: "Code editor context menu with Prettier, ESLint and built-in AI chat",
    callouts: [
      { label: "Prettier & ESLint", position: "top-8 right-4", anim: "animate-float" },
      { label: "Built-in AI Chat", position: "bottom-16 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/6.png",
    alt: "AI ghost-text code completion powered by multiple LLM providers",
    callouts: [
      { label: "Ghost-Text AI", position: "top-8 right-4", anim: "animate-float" },
      { label: "Multiple LLMs", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/7.png",
    alt: "Docker container manager, resource monitor and live widget center",
    callouts: [
      { label: "Docker Control", position: "top-8 left-4", anim: "animate-float" },
      { label: "Resource Monitor", position: "bottom-16 right-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/8.png",
    frameType: "embedded",
    alt: "Code editor with embedded terminal panel",
    callouts: [
      { label: "Embedded Terminal", position: "top-8 right-4", anim: "animate-float" },
      { label: "Resizable", position: "bottom-16 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/10.png",
    alt: "Split terminal panes running multiple sessions at once",
    callouts: [
      { label: "Split Panes", position: "top-8 right-4", anim: "animate-float" },
      { label: "Multi-Session", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/11.png",
    alt: "VS Code-style remote workspace with saved SFTP connections",
    callouts: [
      { label: "Remote Workspace", position: "top-8 left-4", anim: "animate-float" },
      { label: "Saved Connections", position: "bottom-16 right-4", anim: "animate-float-delayed" },
    ],
  },
  {
    src: "/12.png",
    frameType: "sidebar",
    alt: "Terminal behavior settings with autocomplete and command block toggles",
    callouts: [
      { label: "Behavior Toggles", position: "top-8 right-4", anim: "animate-float" },
      { label: "Command Blocks", position: "bottom-20 left-4", anim: "animate-float-delayed" },
    ],
  },
];

const stats = [
  { label: "Terminal Themes", value: "17+" },
  { label: "Editor Themes", value: "25+" },
  { label: "Editor Plugins", value: "17" },
  { label: "Open Source", value: "100%" },
];

export const Hero = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % heroScreenshots.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative overflow-hidden">
      {/* Background gradient mesh */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#D247BF]/10 rounded-full blur-3xl" />
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-[#61DAFB]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-[#27C93F]/8 rounded-full blur-3xl" />
      </div>

      <div className="container py-24 md:py-36 space-y-16">
        {/* Top Section */}
        <div className="text-center max-w-4xl mx-auto space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/50 px-4 py-1.5 text-sm text-muted-foreground backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            Now with AI Command Explanations & a Live Resource Monitor
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1]">
            The{" "}
            <span className="inline bg-gradient-to-r from-[#F596D3] to-[#D247BF] text-transparent bg-clip-text">
              DevOps Workspace
            </span>{" "}
            That Lives in Your{" "}
            <span className="inline bg-gradient-to-r from-[#61DAFB] via-[#1fc0f1] to-[#03a3d7] text-transparent bg-clip-text">
              Browser
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            SSH terminal, SFTP file manager, code editor, AI assistance, and
            real-time collaboration — all in one place. No installs required.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link to="/ssh/connect">
              <Button size="lg" className="text-base px-8 gap-2 group">
                Get Started Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Button>
            </Link>
            <a
              rel="noreferrer noopener"
              href="https://github.com/Mullayam/terminus-web-api/"
              target="_blank"
              className={`text-base px-8 ${buttonVariants({ variant: "outline", size: "lg" })}`}
            >
              <GitHubLogoIcon className="mr-2 w-5 h-5" />
              Star on GitHub
            </a>
          </div>

          {/* Trust signals */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-sm text-muted-foreground pt-2">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-4 h-4" /> Full xterm.js
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> AI Powered
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4" /> Multi-user collab
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> E2E Encrypted
            </span>
          </div>
        </div>

        {/* Product Screenshot */}
        <div className="max-w-5xl mx-auto">
          <div className="group relative">
            {/* Ambient glow */}
            <div className="absolute -inset-4 rounded-2xl bg-gradient-to-r from-[#D247BF]/20 via-[#61DAFB]/15 to-[#27C93F]/20 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-700" />

            {/* Browser frame */}
            <div className="relative rounded-xl border border-border/50 bg-[#0A0A0A] overflow-hidden shadow-2xl shadow-primary/5">
              {/* Title bar */}
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30 bg-[#111111]">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                  <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                  <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                </div>
                <div className="flex-1 mx-8">
                  <div className="mx-auto max-w-xs h-6 rounded-md bg-[#1a1a1a] border border-border/20 flex items-center justify-center gap-2">
                    <Shield className="w-3 h-3 text-green-500/60" />
                    <span className="text-xs text-muted-foreground/50 font-mono">
                      terminus.enjoys.in
                    </span>
                  </div>
                </div>
              </div>

              {/* Screenshots with crossfade & intelligent product framing */}
              <div className="relative aspect-[16/9] bg-[#0A0A0A] overflow-hidden">
                {heroScreenshots.map((shot, i) => {
                  const isCurrent = i === activeIndex;
                  const frameType = (shot as any).frameType || "full";
                  return (
                    <div
                      key={shot.src}
                      className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                        isCurrent ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                      }`}
                    >
                      {frameType === "modal" ? (
                        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                          <img
                            src="/10.png"
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm scale-105"
                          />
                          <div className="absolute inset-0 bg-black/40" />
                          <div className="relative z-10 max-w-[320px] sm:max-w-[380px] rounded-2xl overflow-hidden border border-pink-500/40 shadow-2xl ring-1 ring-white/10">
                            <img
                              src={shot.src}
                              alt={shot.alt}
                              className="w-full h-auto object-contain"
                            />
                          </div>
                        </div>
                      ) : frameType === "sidebar" ? (
                        <div className="relative w-full h-full flex overflow-hidden">
                          <div className="flex-1 relative overflow-hidden hidden sm:block">
                            <img
                              src="/1.png"
                              alt=""
                              className="w-full h-full object-cover object-left opacity-35 blur-[1px]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0A0A0A]" />
                          </div>
                          <div className="w-full sm:w-[340px] md:w-[380px] shrink-0 h-full overflow-hidden border-l border-border/50 bg-[#0A0A0A] shadow-2xl relative z-10">
                            <img
                              src={shot.src}
                              alt={shot.alt}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        </div>
                      ) : frameType === "embedded" ? (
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
                                src={shot.src}
                                alt={shot.alt}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <img
                          src={shot.src}
                          alt={shot.alt}
                          className="w-full h-full object-cover object-top"
                        />
                      )}
                      <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-[#0A0A0A]/60 to-transparent pointer-events-none" />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Floating callout badges */}
            {heroScreenshots[activeIndex].callouts.map((callout, idx) => (
              <div
                key={`${activeIndex}-${idx}`}
                className={`absolute ${callout.position} ${callout.anim} z-20 hidden sm:flex`}
              >
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card/90 border border-border/50 shadow-xl backdrop-blur-md text-xs font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  {callout.label}
                </div>
              </div>
            ))}

            {/* Corner feature icons */}
            <div className="absolute -bottom-3 -right-3 z-20 hidden lg:flex gap-2">
              {[
                { icon: <Terminal className="w-4 h-4" />, bg: "bg-green-500" },
                { icon: <Code2 className="w-4 h-4" />, bg: "bg-violet-500" },
                { icon: <FolderTree className="w-4 h-4" />, bg: "bg-blue-500" },
                { icon: <Users className="w-4 h-4" />, bg: "bg-pink-500" },
                { icon: <Sparkles className="w-4 h-4" />, bg: "bg-amber-500" },
              ].map((item, i) => (
                <div
                  key={i}
                  className={`w-9 h-9 rounded-xl ${item.bg} text-white flex items-center justify-center shadow-lg`}
                >
                  {item.icon}
                </div>
              ))}
            </div>

            {/* Dots indicator */}
            <div className="flex justify-center gap-2 mt-4">
              {heroScreenshots.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIndex(i)}
                  aria-label={`Show screenshot ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="max-w-3xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm p-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center space-y-1">
                <div className="text-3xl font-bold bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Shadow effect */}
      <div className="shadow"></div>
    </section>
  );
};
