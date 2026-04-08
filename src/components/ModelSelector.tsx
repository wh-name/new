"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Cpu } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import type { OllamaModel } from "@/types";

interface Props {
  selected: string;
  onChange: (model: string) => void;
}

export function ModelSelector({ selected, onChange }: Props) {
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    fetch("/api/models")
      .then((r) => r.json())
      .then((data) => {
        const list: OllamaModel[] = data.models ?? [];
        setModels(list);
        setStatus(list.length > 0 ? "ok" : "error");
        if (list.length > 0 && !selected) {
          onChange(list[0].name);
        }
      })
      .catch(() => setStatus("error"));
  }, [onChange, selected]);

  const current = models.find((m) => m.name === selected);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2 rounded-lg border border-surface-300 bg-surface-200",
          "px-3 py-2 text-sm text-white transition-colors hover:border-accent",
          status === "error" && "border-red-500/50 text-red-400"
        )}
      >
        <Cpu size={14} className="shrink-0" />
        <span className="max-w-[160px] truncate">
          {status === "loading"
            ? "加载中…"
            : status === "error"
            ? "无法连接 Ollama"
            : current?.name ?? "选择模型"}
        </span>
        <ChevronDown
          size={14}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>

      {open && models.length > 0 && (
        <div className="absolute left-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-lg border border-surface-300 bg-surface-200 shadow-xl">
          {models.map((m) => (
            <button
              key={m.name}
              onClick={() => {
                onChange(m.name);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-surface-300",
                m.name === selected && "bg-accent/20 text-accent"
              )}
            >
              <span className="truncate font-medium">{m.name}</span>
              <span className="ml-2 shrink-0 text-xs text-white/40">
                {m.details?.parameter_size ?? formatBytes(m.size)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
