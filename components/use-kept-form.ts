"use client";

import { type FormEvent, startTransition, useActionState, useEffect, useRef } from "react";

type Result = { error?: string; success?: string };
type Options = {
  onSuccess?: (message: string) => void;
  /** Empty the fields once the answer is a success. */
  clear?: boolean;
};

/**
 * For `onSubmit`, beside `action` on the same form. React empties a form after its action runs:
 * a select shows its first option again and a box its first tick, whatever the state says, and
 * the next save sends that. Sent from the submit event, the form stays as it is. `action` stays
 * on the form for a submit made before the page is ready.
 */
export function keepingFields(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
}

/** A server action behind a form that keeps what was typed, also when the answer is a problem. */
export function useKeptForm(serverAction: (state: Result, data: FormData) => Promise<Result>, options: Options = {}) {
  const [state, action, pending] = useActionState(serverAction, {});
  const ref = useRef<HTMLFormElement>(null);
  const latest = useRef(options);
  useEffect(() => { latest.current = options; });
  useEffect(() => {
    if (!state.success) return;
    if (latest.current.clear) ref.current?.reset();
    latest.current.onSuccess?.(state.success);
  }, [state]);

  function send(data: FormData) {
    startTransition(() => action(data));
  }
  return { state, pending, send, form: { ref, action, onSubmit: keepingFields(action) } };
}
