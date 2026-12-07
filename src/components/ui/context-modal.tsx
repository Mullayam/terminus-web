import * as React from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuShortcut,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ContextMenuLabel } from "@radix-ui/react-context-menu";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { DialogTitle } from "@/components/ui/dialog";
import { useDialogState } from "@/store";

// ── Context for closing the modal from inside rendered content ──
const ContextModalCloseContext = React.createContext<(() => void) | null>(null);

/**
 * Hook for child components to close the parent ContextModal dialog.
 * Call `closeModal()` after a successful action (rename, delete, etc.)
 */
export function useContextModalClose() {
  return React.useContext(ContextModalCloseContext);
}

interface ContextMenuItemType {
  label: string;
  action?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  shortcut?: string;
  content?: React.ReactNode;
  separator?: boolean;
}

interface ContextModalProps {
  children?: React.ReactNode;
  trigger: React.ReactNode;
  title: string;
  contextItems: ContextMenuItemType[];
}

export function ContextModal({
  children,
  trigger,
  title,
  contextItems,
}: ContextModalProps) {
  const { openDialog, setOpenDialog } = useDialogState();
  const [open, setOpen] = React.useState(false);
  const [selectedContent, setSelectedContent] =
    React.useState<React.ReactNode>(null);

  const closeModal = React.useCallback(() => setOpen(false), []);

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{trigger}</ContextMenuTrigger>
        <ContextMenuContent className="w-60 p-1.5 bg-[#0b0c10]/95 backdrop-blur-xl border border-white/[0.08] rounded-xl shadow-[0_18px_50px_rgba(0,0,0,0.7)] ring-1 ring-white/[0.04]">
          {/* Header */}
          <ContextMenuLabel className="px-2.5 py-1.5 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 shrink-0" />
            <span className="text-[11px] font-mono font-medium text-zinc-300 truncate max-w-[185px]">
              {title}
            </span>
          </ContextMenuLabel>

          <ContextMenuSeparator className="bg-white/[0.06] my-1" />

          {contextItems.map((item, index) => {
            const isDanger = /delete|remove/i.test(item.label);
            return (
              <React.Fragment key={index}>
                <ContextMenuItem
                  disabled={item?.disabled}
                  className={`
                    group relative cursor-pointer rounded-lg mx-0.5 px-2.5 py-1.5
                    text-[13px] transition-all duration-150
                    ${isDanger
                      ? "text-rose-400 focus:bg-rose-500/15 focus:text-rose-300"
                      : "text-zinc-300 focus:bg-white/[0.08] focus:text-white"
                    }
                    data-[disabled]:opacity-35 data-[disabled]:pointer-events-none
                    flex items-center gap-2.5
                  `}
                  onClick={() => {
                    item.action?.();
                    if (item.content || children) {
                      setSelectedContent(item.content || children);
                      setOpen(true);
                    }
                  }}
                >
                  {item?.icon && (
                    <span
                      className={`w-4 h-4 flex items-center justify-center shrink-0 transition-colors ${
                        isDanger
                          ? "text-rose-400/80 group-focus:text-rose-300"
                          : "text-zinc-500 group-focus:text-emerald-400"
                      }`}
                    >
                      {item.icon}
                    </span>
                  )}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item?.shortcut && (
                    <ContextMenuShortcut className="text-[10px] font-mono text-zinc-500 bg-white/[0.04] border border-white/[0.06] rounded px-1.5 py-0.5 ml-auto tracking-wide">
                      {item.shortcut}
                    </ContextMenuShortcut>
                  )}
                </ContextMenuItem>
                {item.separator && (
                  <ContextMenuSeparator className="bg-white/[0.06] my-1" />
                )}
              </React.Fragment>
            );
          })}
        </ContextMenuContent>
      </ContextMenu>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="sm:max-w-[700px] max-h-[85vh] overflow-hidden bg-[#0b0c10]/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.04] text-zinc-100"
          aria-describedby={title}
        >
          <VisuallyHidden.Root>
            <DialogTitle>{title}</DialogTitle>
          </VisuallyHidden.Root>
          <ContextModalCloseContext.Provider value={closeModal}>
            {selectedContent}
          </ContextModalCloseContext.Provider>
        </DialogContent>
      </Dialog>
    </>
  );
}
