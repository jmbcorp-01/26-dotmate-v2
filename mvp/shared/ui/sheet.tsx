import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "./cn";

// 모바일 하단 시트 / 데스크톱 가운데 모달
export function Sheet({ open, onOpenChange, title, children, className }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; children: React.ReactNode; className?: string }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="ui-overlay fixed inset-0 z-50 bg-black/45" />
        <D.Content
          aria-describedby={undefined}
          className={cn(
            "ui-sheet fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-[calc(var(--radius)+8px)] bg-card p-5 pb-8 shadow-2xl outline-none sm:inset-x-auto sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:w-[min(480px,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[calc(var(--radius)+4px)]",
            className,
          )}
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden" />
          <div className="mb-4 flex items-center justify-between">
            <D.Title className="text-lg font-bold">{title}</D.Title>
            <D.Close className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted cursor-pointer" aria-label="닫기">
              <X className="size-4" />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
