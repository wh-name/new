"use client";

import { MessageSquarePlus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: Props) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-surface-300 bg-surface-100">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <span className="text-sm font-semibold text-white/80">对话记录</span>
        <button
          onClick={onNew}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-white/50 transition-colors hover:bg-surface-300 hover:text-white"
        >
          <MessageSquarePlus size={14} />
          新建
        </button>
      </div>

      {/* Conversation list */}
      <ul className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        {conversations.length === 0 && (
          <li className="px-2 py-8 text-center text-xs text-white/30">
            暂无对话
          </li>
        )}
        {conversations.map((c) => (
          <li key={c.id} className="group relative">
            <button
              onClick={() => onSelect(c.id)}
              className={cn(
                "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                c.id === activeId
                  ? "bg-surface-300 text-white"
                  : "text-white/60 hover:bg-surface-200 hover:text-white"
              )}
            >
              <p className="truncate font-medium">{c.title || "新对话"}</p>
              <p className="mt-0.5 truncate text-xs opacity-50">{c.model}</p>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(c.id);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/30 opacity-0 transition-all hover:text-red-400 group-hover:opacity-100"
            >
              <Trash2 size={13} />
            </button>
          </li>
        ))}
      </ul>

      {/* Footer */}
      <div className="border-t border-surface-300 px-4 py-3">
        <p className="text-xs text-white/30">数据存储于本地浏览器</p>
      </div>
    </aside>
  );
}
