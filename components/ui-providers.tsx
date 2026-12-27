"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * The first sentence is the question and the rest says what will happen.
 * The button repeats the action's own name, so that nobody has to guess what "Continue" does.
 */
export type Question = { text: string; yes: string; danger?: boolean };

const ConfirmationContext = createContext<((question: Question) => Promise<boolean>) | null>(null);

export function UIProviders({ children }: { children: React.ReactNode }) {
  const [question, setQuestion] = useState<Question>();
  const [open, setOpen] = useState(false);
  const focusTarget = useRef<HTMLElement | null>(null);
  const resolve = useRef<((confirmed: boolean) => void) | null>(null);

  function finish(confirmed: boolean) {
    resolve.current?.(confirmed);
    resolve.current = null;
    setOpen(false);
  }
  useEffect(() => () => { resolve.current?.(false); }, []);

  function confirm(next: Question) {
    focusTarget.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Only one question at a time. A second one answers the first with no.
    resolve.current?.(false);
    return new Promise<boolean>(answer => {
      resolve.current = answer;
      // Asked from inside a form action, React would hold the box back until the action ends,
      // and the action waits for the box. A timer steps out of that.
      setTimeout(() => {
        setQuestion(next);
        setOpen(true);
      });
    });
  }
  const [title, ...rest] = question?.text.split(/(?<=\?)\s+/) ?? [""];

  return (
    <TooltipProvider>
      <ConfirmationContext.Provider value={confirm}>
        {children}
        <Toaster />
        <AlertDialog open={open} onOpenChange={next => { if (!next) finish(false); }}>
          <AlertDialogContent onCloseAutoFocus={event => { event.preventDefault(); if (focusTarget.current?.isConnected) focusTarget.current.focus(); }}>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription className={rest.length ? undefined : "sr-only"}>{rest.join(" ") || title}</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => finish(false)}>Cancel</AlertDialogCancel>
              <AlertDialogAction variant={question?.danger ? "destructive" : "default"} onClick={() => finish(true)}>{question?.yes}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </ConfirmationContext.Provider>
    </TooltipProvider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmationContext);
  if (!confirm) throw new Error("useConfirm must be used inside UIProviders");
  return confirm;
}
