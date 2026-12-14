import { memo, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Box,
  Boxes,
  Container as ContainerIcon,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Save,
  SquareTerminal,
  Trash2,
} from "lucide-react";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { useWidgetStore } from "@/store/widgetStore";
import { useDockerStore } from "@/store/dockerStore";
import { useComposeStore } from "@/store/composeStore";
import { useKubernetesStore } from "@/store/kubernetesStore";
import { usePanelStore } from "@/store/panelStore";
import { PANELS } from "./panels";
import { useTabStore } from "@/store/rightSidebarTabStore";
import type { WidgetDef, WidgetRender, WidgetAlert } from "@/lib/widgets/types";
import { REFRESH_OPTIONS, RENDER_OPTIONS, WIDGET_ACCENTS, WIDGET_TEMPLATE } from "@/lib/widgets/types";
import { cn } from "@/lib/utils";
import {
  SaasDrawerCard,
  SaasDrawerEmptyState,
  SaasDrawerHeader,
  SaasDrawerSection,
} from "@/components/common/SaasDrawer";

interface FormState {
  name: string;
  description: string;
  command: string;
  refreshMs: number;
  render: WidgetRender;
  delimiter: string;
  columns: string;
  maxRows: number;
  accent: string;
  stream: boolean;
  valuePattern: string;
  gaugeMax: number;
  unit: string;
  alertEnabled: boolean;
  alertOp: WidgetAlert["op"];
  alertValue: number;
  alertPattern: string;
  alertNotify: boolean;
  alertSound: boolean;
}

function defToForm(d: WidgetDef): FormState {
  return {
    name: d.name,
    description: d.description ?? "",
    command: d.command,
    refreshMs: d.refreshMs,
    render: d.render,
    delimiter: d.delimiter ?? "",
    columns: (d.columns ?? []).join(", "),
    maxRows: d.maxRows ?? 20,
    accent: d.accent ?? "cyan",
    stream: !!d.stream,
    valuePattern: d.valuePattern ?? "",
    gaugeMax: d.gaugeMax ?? 100,
    unit: d.unit ?? "",
    alertEnabled: !!d.alert,
    alertOp: d.alert?.op ?? ">",
    alertValue: d.alert?.value ?? 0,
    alertPattern: d.alert?.pattern ?? "",
    alertNotify: d.alert?.notify ?? false,
    alertSound: d.alert?.sound ?? false,
  };
}

const EMPTY_FORM: FormState = {
  name: WIDGET_TEMPLATE.name,
  description: WIDGET_TEMPLATE.description ?? "",
  command: WIDGET_TEMPLATE.command,
  refreshMs: WIDGET_TEMPLATE.refreshMs,
  render: WIDGET_TEMPLATE.render,
  delimiter: WIDGET_TEMPLATE.delimiter ?? "",
  columns: (WIDGET_TEMPLATE.columns ?? []).join(", "),
  maxRows: WIDGET_TEMPLATE.maxRows ?? 20,
  accent: WIDGET_TEMPLATE.accent ?? "cyan",
  stream: false,
  valuePattern: "",
  gaugeMax: 100,
  unit: "",
  alertEnabled: false,
  alertOp: ">",
  alertValue: 0,
  alertPattern: "",
  alertNotify: false,
  alertSound: false,
};

const BuiltInPanelRow = memo(function BuiltInPanelRow({
  label,
  description,
  icon,
  accentColor,
  isOpen,
  onToggle,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  accentColor: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <SaasDrawerCard
      active={isOpen}
      accent="emerald"
      onClick={onToggle}
      className="flex items-center gap-2.5 p-2.5"
    >
      <span className="shrink-0" style={{ color: accentColor }}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[var(--drawer-fg,#f4f4f5)] truncate">{label}</p>
        <p className="truncate text-[11px] text-[var(--drawer-muted,#a1a1aa)]">{description}</p>
      </div>
      <span
        className={cn(
          "rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider shrink-0",
          isOpen
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
            : "border-white/[0.08] bg-white/[0.03] text-zinc-500",
        )}
      >
        {isOpen ? "ON" : "OFF"}
      </span>
    </SaasDrawerCard>
  );
});

const WidgetCenter = memo(function WidgetCenter() {
  const { colors } = useSessionTheme();
  const defs = useWidgetStore((s) => s.defs);
  const openIds = useWidgetStore((s) => s.openIds);
  const load = useWidgetStore((s) => s.load);
  const addWidget = useWidgetStore((s) => s.addWidget);
  const updateWidget = useWidgetStore((s) => s.updateWidget);
  const removeWidget = useWidgetStore((s) => s.removeWidget);
  const toggleOpen = useWidgetStore((s) => s.toggleOpen);
  const dashboard = useWidgetStore((s) => s.dashboard);
  const toggleDashboard = useWidgetStore((s) => s.toggleDashboard);

  const widgetsEnabled = useTabStore((s) => s.settings.widgets);
  const updateSettings = useTabStore((s) => s.updateSettings);
  const isDockerOpen = useDockerStore((s) => s.isOpen);
  const toggleDocker = useDockerStore((s) => s.toggle);
  const isComposeOpen = useComposeStore((s) => s.isOpen);
  const toggleCompose = useComposeStore((s) => s.toggle);
  const isK8sOpen = useKubernetesStore((s) => s.isOpen);
  const toggleK8s = useKubernetesStore((s) => s.toggle);
  const openPanels = usePanelStore((s) => s.open);
  const togglePanel = usePanelStore((s) => s.toggle);

  const [mode, setMode] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  useEffect(() => {
    load();
  }, [load]);

  const inputCls =
    "w-full rounded-lg border border-[var(--drawer-border,rgba(255,255,255,0.1))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] px-2.5 py-1.5 text-xs text-[var(--drawer-fg,#f4f4f5)] placeholder:text-[var(--drawer-muted,#a1a1aa)] outline-none";
  const selectCls = `${inputCls} bg-[var(--drawer-bg,#111217)]`;
  const labelCls = "block text-[11px] font-medium text-[var(--drawer-muted,#a1a1aa)] mb-1";

  const startAdd = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMode("form");
  }, []);

  const startEdit = useCallback((d: WidgetDef) => {
    setEditingId(d.id);
    setForm(defToForm(d));
    setMode("form");
  }, []);

  const save = async () => {
    const alert: WidgetAlert | undefined = form.alertEnabled
      ? {
          op: form.alertOp,
          value: form.alertOp === "match" ? undefined : form.alertValue,
          pattern: form.alertOp === "match" ? form.alertPattern.trim() : undefined,
          notify: form.alertNotify,
          sound: form.alertSound,
        }
      : undefined;
    const payload = {
      name: form.name.trim() || "Untitled",
      description: form.description.trim(),
      command: form.command.trim(),
      refreshMs: form.refreshMs,
      render: form.render,
      delimiter: form.delimiter,
      columns: form.columns
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      maxRows: form.maxRows,
      accent: form.accent,
      stream: form.stream,
      valuePattern: form.valuePattern.trim(),
      gaugeMax: form.gaugeMax,
      unit: form.unit.trim(),
      alert,
      builtin: false,
    };
    if (editingId) {
      await updateWidget(editingId, payload);
    } else {
      await addWidget(payload);
    }
    setMode("list");
  };

  const del = async (d: WidgetDef) => {
    if (!window.confirm(`Delete widget “${d.name}”?`)) return;
    await removeWidget(d.id);
  };

  if (mode === "form") {
    const canSave = form.name.trim().length > 0 && form.command.trim().length > 0;
    return (
      <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
        <SaasDrawerHeader
          icon={
            <button
              type="button"
              onClick={() => setMode("list")}
              className="flex items-center justify-center text-zinc-300 hover:text-white"
              title="Back"
            >
              <ArrowLeft size={14} />
            </button>
          }
          title={editingId ? "Edit Widget" : "New Widget"}
          subtitle="Live command watcher card"
        />

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 themed-scrollbar">
          <div>
            <label className={labelCls}>Name</label>
            <input
              className={inputCls}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Nginx status"
            />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <input
              className={inputCls}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional"
            />
          </div>

          <div>
            <label className={labelCls}>Command</label>
            <textarea
              className={`${inputCls} min-h-[68px] font-mono resize-y`}
              value={form.command}
              onChange={(e) => setForm((f) => ({ ...f, command: e.target.value }))}
              placeholder="systemctl status nginx --no-pager"
            />
            <p className="text-[10px] text-zinc-500 mt-1">
              Runs silently over SSH. Keep output bounded (e.g. pipe to <code>head</code>).
            </p>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className={labelCls}>Refresh</label>
              <select
                className={selectCls}
                value={form.refreshMs}
                onChange={(e) => setForm((f) => ({ ...f, refreshMs: Number(e.target.value) }))}
              >
                {REFRESH_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className={labelCls}>Render</label>
              <select
                className={selectCls}
                value={form.render}
                onChange={(e) => setForm((f) => ({ ...f, render: e.target.value as WidgetRender }))}
              >
                {RENDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={form.stream}
              onChange={(e) => setForm((f) => ({ ...f, stream: e.target.checked }))}
            />
            <span>Log / tail mode (auto-scroll to newest)</span>
          </label>
          {form.stream && (
            <p className="text-[10px] text-zinc-500 -mt-1">
              Polls bounded snapshots each refresh and strips <code>-f</code>/<code>--follow</code>.
            </p>
          )}

          {form.render === "table" && (
            <div className="space-y-2.5 border-l-2 border-white/[0.1] pl-2.5">
              <div>
                <label className={labelCls}>Column headers (comma-separated)</label>
                <input
                  className={inputCls}
                  value={form.columns}
                  onChange={(e) => setForm((f) => ({ ...f, columns: e.target.value }))}
                  placeholder="PID, CPU%, Command"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className={labelCls}>Delimiter</label>
                  <input
                    className={inputCls}
                    value={form.delimiter}
                    onChange={(e) => setForm((f) => ({ ...f, delimiter: e.target.value }))}
                    placeholder="blank = whitespace"
                  />
                </div>
                <div className="flex-1">
                  <label className={labelCls}>Max rows</label>
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={form.maxRows}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, maxRows: Number(e.target.value) || 20 }))
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {(form.render === "sparkline" || form.render === "gauge") && (
            <div className="space-y-2.5 border-l-2 border-white/[0.1] pl-2.5">
              <div>
                <label className={labelCls}>Value regex (optional)</label>
                <input
                  className={inputCls}
                  value={form.valuePattern}
                  onChange={(e) => setForm((f) => ({ ...f, valuePattern: e.target.value }))}
                  placeholder="e.g. (\\d+(?:\\.\\d+)?)%"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className={labelCls}>Unit</label>
                  <input
                    className={inputCls}
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="%, MB, req/s"
                  />
                </div>
                {form.render === "gauge" && (
                  <div className="flex-1">
                    <label className={labelCls}>Gauge max</label>
                    <input
                      type="number"
                      min={1}
                      className={inputCls}
                      value={form.gaugeMax}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, gaugeMax: Number(e.target.value) || 100 }))
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2.5 border-l-2 border-white/[0.1] pl-2.5">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-zinc-200">
              <input
                type="checkbox"
                checked={form.alertEnabled}
                onChange={(e) => setForm((f) => ({ ...f, alertEnabled: e.target.checked }))}
              />
              Threshold alert
            </label>
            {form.alertEnabled && (
              <>
                <div className="flex gap-2">
                  <div className="w-24">
                    <label className={labelCls}>Condition</label>
                    <select
                      className={selectCls}
                      value={form.alertOp}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, alertOp: e.target.value as WidgetAlert["op"] }))
                      }
                    >
                      <option value=">">value &gt;</option>
                      <option value="<">value &lt;</option>
                      <option value=">=">value ≥</option>
                      <option value="<=">value ≤</option>
                      <option value="==">value =</option>
                      <option value="match">matches</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className={labelCls}>
                      {form.alertOp === "match" ? "Regex" : "Value"}
                    </label>
                    {form.alertOp === "match" ? (
                      <input
                        className={inputCls}
                        value={form.alertPattern}
                        onChange={(e) => setForm((f) => ({ ...f, alertPattern: e.target.value }))}
                        placeholder="error|fail|denied"
                      />
                    ) : (
                      <input
                        type="number"
                        className={inputCls}
                        value={form.alertValue}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, alertValue: Number(e.target.value) || 0 }))
                        }
                        placeholder="90"
                      />
                    )}
                  </div>
                </div>
                <div className="flex gap-4 text-[11px] text-zinc-400">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.alertNotify}
                      onChange={(e) => setForm((f) => ({ ...f, alertNotify: e.target.checked }))}
                    />
                    Desktop notification
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.alertSound}
                      onChange={(e) => setForm((f) => ({ ...f, alertSound: e.target.checked }))}
                    />
                    Sound
                  </label>
                </div>
              </>
            )}
          </div>

          <div>
            <label className={labelCls}>Accent</label>
            <div className="flex gap-2">
              {WIDGET_ACCENTS.map((a) => {
                const c = (colors as Record<string, string>)[a] ?? colors.cyan;
                const active = form.accent === a;
                return (
                  <button
                    type="button"
                    key={a}
                    onClick={() => setForm((f) => ({ ...f, accent: a }))}
                    title={a}
                    className={cn(
                      "w-5 h-5 rounded-full border-2 transition-transform",
                      active ? "border-white scale-110" : "border-transparent",
                    )}
                    style={{ background: c }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={save}
              disabled={!canSave}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 font-semibold text-xs py-2 transition-colors"
            >
              <Save size={13} /> {editingId ? "Update" : "Create"}
            </button>
            <button
              type="button"
              onClick={() => setMode("list")}
              className="rounded-lg border border-white/[0.09] px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/[0.05] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<Boxes className="h-3.5 w-3.5 text-amber-400" />}
        title="Widget Center"
        subtitle="Live infrastructure panels"
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleDashboard}
              title={dashboard ? "Exit dashboard" : "Dashboard grid"}
              className={cn(
                "flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
                dashboard
                  ? "border-sky-500/40 bg-sky-500/15 text-sky-400"
                  : "border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] text-[var(--drawer-fg,#f4f4f5)] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.07))]",
              )}
            >
              <LayoutGrid size={12} /> Grid
            </button>
            <button
              type="button"
              onClick={startAdd}
              className="flex h-7 items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/25 transition-colors"
            >
              <Plus size={12} /> Add
            </button>
          </div>
        }
      />

      {!widgetsEnabled && (
        <div className="mx-3.5 mt-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => updateSettings({ widgets: true })}
            className="text-[11px] text-amber-300 underline hover:opacity-85"
          >
            Widgets are hidden in Settings — click to show them
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 themed-scrollbar">
        <SaasDrawerSection title="Infrastructure Modules" count={3 + PANELS.length}>
          <BuiltInPanelRow
            label="Docker"
            description="Containers, stats, start/stop/restart"
            icon={<ContainerIcon size={15} />}
            accentColor="#38bdf8"
            isOpen={isDockerOpen}
            onToggle={toggleDocker}
          />
          <BuiltInPanelRow
            label="Kubernetes"
            description="Pods, logs, describe, scale, exec"
            icon={<Box size={15} />}
            accentColor="#c084fc"
            isOpen={isK8sOpen}
            onToggle={toggleK8s}
          />
          <BuiltInPanelRow
            label="Compose"
            description="Scan compose files, up/down/build/logs"
            icon={<Layers size={15} />}
            accentColor="#34d399"
            isOpen={isComposeOpen}
            onToggle={toggleCompose}
          />
          {PANELS.map((p) => (
            <BuiltInPanelRow
              key={p.id}
              label={p.label}
              description={p.description}
              icon={<p.icon size={15} />}
              accentColor={colors[p.accent]}
              isOpen={!!openPanels[p.id]}
              onToggle={() => togglePanel(p.id)}
            />
          ))}
        </SaasDrawerSection>

        <SaasDrawerSection title="Custom Command Widgets" count={defs.length}>
          {defs.length === 0 ? (
            <SaasDrawerEmptyState
              icon={<Boxes className="h-4 w-4" />}
              title="No custom widgets yet"
              description="Click Add to track a shell metric, log tail, or threshold alert."
            />
          ) : (
            defs.map((d) => {
              const isOpen = openIds.includes(d.id);
              const accent = (colors as Record<string, string>)[d.accent ?? "cyan"] ?? colors.cyan;
              return (
                <SaasDrawerCard
                  key={d.id}
                  active={isOpen}
                  accent="sky"
                  className="flex items-center gap-2.5 p-2.5"
                >
                  <span className="shrink-0" style={{ color: accent }}>
                    <Boxes size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-medium text-zinc-100 truncate">{d.name}</p>
                      {d.builtin && (
                        <span className="rounded border border-white/[0.1] px-1 text-[9px] text-zinc-400">
                          prebuilt
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-zinc-500">
                      {d.description || d.command}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleOpen(d.id)}
                    title={isOpen ? "Close panel" : "Open panel"}
                    className="p-1 rounded hover:bg-white/[0.06] transition-colors"
                    style={{ color: isOpen ? accent : "#9ca3af" }}
                  >
                    {isOpen ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(d)}
                    title="Edit"
                    className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => del(d)}
                    title="Delete"
                    className="p-1 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </SaasDrawerCard>
              );
            })
          )}
        </SaasDrawerSection>

        <SaasDrawerSection title="Sub-Shell">
          <BuiltInPanelRow
            label="Sub-Shell"
            description="Mini xterm over exec stream — run commands while main shell is busy"
            icon={<SquareTerminal size={15} />}
            accentColor={colors.green}
            isOpen={!!openPanels.subshell}
            onToggle={() => togglePanel("subshell")}
          />
        </SaasDrawerSection>
      </div>
    </div>
  );
});

export default WidgetCenter;
