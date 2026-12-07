import React from "react";

interface ContextMenuProps {
    options: { label: string; onClick: () => void }[];
    position: { x: number; y: number };
    onClose: () => void;
}

export function ContextMenu({
    options = [],
    position = { x: 0, y: 0 },
    onClose = () => { },
}: ContextMenuProps) {
    return (
        <ul
            className="absolute bg-[#0b0c10]/95 backdrop-blur-xl border border-white/[0.08] text-zinc-200 p-1.5 rounded-xl shadow-[0_18px_50px_rgba(0,0,0,0.65)] z-50 min-w-[12rem]"
            style={{
                top: `${position.y}px`,
                left: `${position.x}px`,
            }}
            onClick={onClose}
        >
            {options.map((option, index) => (
                <li
                    key={index}
                    onClick={option.onClick}
                    className="px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                    {option.label}
                </li>
            ))}
        </ul>
    );
}
