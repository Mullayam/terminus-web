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
    <div className="p-4 animate-in fade-in duration-200 space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-base text-zinc-100 font-semibold">
          Delete {type === "d" ? "Folder" : "File"}?
        </h2>
        <p className="text-xs text-zinc-400">
          Are you sure you want to permanently remove <span className="font-mono text-zinc-200">{folderName}</span>?
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={() => closeModal?.()}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleDelete}
          className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  );
}