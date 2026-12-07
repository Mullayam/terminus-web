import React from 'react';
import { useContextModalClose } from '@/components/ui/context-modal';
import { useToast } from '@/hooks/use-toast';

interface DeleteFolderDialogProps {
  folderName: string;
  type: string;
  onDelete: () => void;
}

export function DeleteFolderDialog({ folderName, onDelete, type }: DeleteFolderDialogProps) {
  const closeModal = useContextModalClose();
  const { toast } = useToast();

  const handleDelete = () => {
    onDelete();
    toast({
      title: "Deleted",
      description: `${type === "d" ? "Folder" : "File"} "${folderName}" deleted`,
      duration: 2000,
    });
    closeModal?.();
  };

  return (
    <div className="p-2 animate-in fade-in duration-200 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0 text-rose-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <div className="space-y-1 min-w-0">
          <h2 className="text-base text-zinc-100 font-semibold tracking-tight">
            Delete {type === "d" ? "Folder" : "File"}?
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            This action permanently removes{" "}
            <span className="font-mono text-rose-300 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 break-all">
              {folderName}
            </span>
            . This cannot be undone.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
        <button
          onClick={() => closeModal?.()}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleDelete}
          className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg shadow-sm shadow-rose-950/50 transition-colors"
        >
          Delete permanently
        </button>
      </div>
    </div>
  );
}