import React, { memo } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

/**
 * Computes CSS custom properties for drawers & menus from an active xterm theme
 * palette, working cleanly across both dark themes (Dracula, Custom, Nord) and
 * light themes (Light, Solarized Light).
 */
export function buildDrawerThemeVars(colors?: Partial<Record<string, string>>): React.CSSProperties {
  if (!colors) return {};
  const bg = colors.background || "#0b0c10";
  const fg = colors.foreground || "#f4f4f5";
  const accent = colors.green || colors.cyan || "#10b981";
  const cyan = colors.cyan || colors.blue || "#38bdf8";

  return {
    "--drawer-bg": bg,
    "--drawer-fg": fg,
    "--drawer-muted": `${fg}88`,
    "--drawer-border": `${fg}1a`,
    "--drawer-surface": `${fg}0b`,
    "--drawer-surface-hover": `${fg}15`,
    "--drawer-code-bg": `${fg}0f`,
    "--drawer-accent": accent,
    "--drawer-accent-soft": `${accent}20`,
    "--drawer-accent-border": `${accent}55`,
    "--drawer-cyan": cyan,
    "--sb-thumb": `${fg}30`,
    "--sb-thumb-hover": `${fg}50`,
    "--sb-track": `${fg}08`,
  } as React.CSSProperties;
}

export interface SaasDrawerContainerProps {
  open: boolean;
  side?: "left" | "right";
  widthClass?: string;
  className?: string;
  style?: React.CSSProperties;
  /** When true, unmounts inner body while closed so tabs consume zero render cycles. */
  unmountOnClose?: boolean;
  "aria-label"?: string;
  children: React.ReactNode;
}

/**
 * Non-blocking slide-over drawer container designed to overlay a workspace pane
 * cleanly without triggering parent or sibling (e.g. xterm) re-renders.
 * Uses `pointer-events-none` + `invisible` when closed so mouse selection and
 * right-click events in underlying terminals are never intercepted.
 */
export const SaasDrawerContainer = memo(function SaasDrawerContainer({
  open,
  side = "right",
  widthClass = "w-96 max-w-full",
  className,
  style,
  unmountOnClose = false,
  "aria-label": ariaLabel,
  children,
}: SaasDrawerContainerProps) {
  const closedTransform = side === "left" ? "-translate-x-full" : "translate-x-full";
  const sideEdge = side === "left" ? "left-0 border-r" : "right-0 border-l";

  return (
    <aside
      aria-label={ariaLabel}
      aria-hidden={!open}
      className={cn(
        "absolute inset-y-0 z-30 flex flex-col border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)] backdrop-blur-xl shadow-[-16px_0_40px_-12px_rgba(0,0,0,0.75)] transition-[transform,opacity,visibility] duration-200 ease-out will-change-transform themed-scrollbar",
        sideEdge,
        widthClass,
        open
          ? "translate-x-0 opacity-100 visible pointer-events-auto"
          : `${closedTransform} opacity-0 invisible pointer-events-none`,
        className,
      )}
      style={style}
    >
      {!unmountOnClose || open ? children : null}
    </aside>
  );
});

export interface SaasDrawerHeaderProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

export const SaasDrawerHeader = memo(function SaasDrawerHeader({
  icon,
  title,
  subtitle,
  badge,
  actions,
  onClose,
  className,
}: SaasDrawerHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] shrink-0",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))]">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--drawer-fg,#f4f4f5)] truncate">
              {title}
            </h3>
            {badge}
          </div>
          {subtitle && (
            <p className="text-[11px] text-[var(--drawer-muted,#a1a1aa)] truncate">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {actions}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Close drawer"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--drawer-muted,#a1a1aa)] hover:text-[var(--drawer-fg,#f4f4f5)] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.06))] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
});

export interface SaasDrawerSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rightActions?: React.ReactNode;
  className?: string;
}

export const SaasDrawerSearch = memo(function SaasDrawerSearch({
  value,
  onChange,
  placeholder = "Search...",
  rightActions,
  className,
}: SaasDrawerSearchProps) {
  return (
    <div
      className={cn(
        "px-3.5 py-2 border-b border-[var(--drawer-border,rgba(255,255,255,0.07))] shrink-0",
        className,
      )}
    >
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--drawer-muted,#a1a1aa)]" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "h-8 w-full rounded-lg border border-[var(--drawer-border,rgba(255,255,255,0.09))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] pl-8 text-xs text-[var(--drawer-fg,#f4f4f5)] placeholder:text-[var(--drawer-muted,#a1a1aa)] focus-visible:ring-1 focus-visible:ring-[var(--drawer-accent,#10b981)]",
            rightActions ? "pr-16" : "pr-3",
          )}
        />
        {rightActions && (
          <div className="absolute right-1.5 flex items-center gap-0.5">{rightActions}</div>
        )}
      </div>
    </div>
  );
});

export interface SaasDrawerSectionProps {
  title: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SaasDrawerSection = memo(function SaasDrawerSection({
  title,
  icon,
  count,
  right,
  children,
  className,
}: SaasDrawerSectionProps) {
  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--drawer-muted,#a1a1aa)]">
          {icon}
          <span>{title}</span>
          {typeof count === "number" && (
            <span className="rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] px-1.5 py-px font-mono text-[10px] tabular-nums text-[var(--drawer-fg,#f4f4f5)]">
              {count}
            </span>
          )}
        </div>
        {right}
      </div>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
});

export interface SaasDrawerCardProps {
  active?: boolean;
  accent?: "emerald" | "sky" | "amber" | "rose";
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}

export const SaasDrawerCard = memo(function SaasDrawerCard({
  active = false,
  accent = "emerald",
  onClick,
  className,
  children,
}: SaasDrawerCardProps) {
  const activeClass =
    accent === "sky"
      ? "border-sky-500/45 bg-sky-500/[0.09]"
      : accent === "amber"
        ? "border-amber-500/45 bg-amber-500/[0.09]"
        : accent === "rose"
          ? "border-rose-500/45 bg-rose-500/[0.09]"
          : "border-[var(--drawer-accent-border,rgba(16,185,129,0.45))] bg-[var(--drawer-accent-soft,rgba(16,185,129,0.09))]";

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border p-2.5 transition-colors",
        active
          ? activeClass
          : "border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.025))] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.05))]",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </div>
  );
});

export interface SaasDrawerToggleRowProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  checked: boolean;
  onToggle: (nextChecked?: boolean) => void;
  disabled?: boolean;
}

export const SaasDrawerToggleRow = memo(function SaasDrawerToggleRow({
  icon,
  title,
  description,
  checked,
  onToggle,
  disabled = false,
}: SaasDrawerToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.025))] px-3 py-2.5 transition-colors hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.05))]">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && (
          <span
            className="shrink-0"
            style={{ color: checked ? "var(--drawer-accent, #10b981)" : "var(--drawer-muted, #a1a1aa)" }}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--drawer-fg,#f4f4f5)] truncate">{title}</p>
          {description && (
            <p className="text-[11px] text-[var(--drawer-muted,#a1a1aa)] truncate">{description}</p>
          )}
        </div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={(next) => onToggle(next)}
        disabled={disabled}
        aria-label={title}
        className="h-5 w-9 shrink-0 border-0 data-[state=unchecked]:bg-zinc-600/70 [&>span]:h-4 [&>span]:w-4 [&>span]:bg-white [&>span]:data-[state=checked]:translate-x-4 [&>span]:data-[state=unchecked]:translate-x-0"
        style={
          checked
            ? { backgroundColor: "var(--drawer-accent, #10b981)" }
            : undefined
        }
      />
    </div>
  );
});

export interface SaasDrawerEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SaasDrawerEmptyState = memo(function SaasDrawerEmptyState({
  icon,
  title,
  description,
  action,
  className,
}: SaasDrawerEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--drawer-border,rgba(255,255,255,0.1))] bg-[var(--drawer-surface,rgba(255,255,255,0.02))] px-4 py-7 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] text-[var(--drawer-muted,#a1a1aa)]">
          {icon}
        </div>
      )}
      <p className="text-xs font-medium text-[var(--drawer-fg,#f4f4f5)]">{title}</p>
      {description && (
        <p className="mt-1 max-w-[230px] text-[11px] text-[var(--drawer-muted,#a1a1aa)]">
          {description}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
});
