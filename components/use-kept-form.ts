"use client";

import { type FormEvent, startTransition, useActionState, useEffect, useRef } from "react";

type Result = { error?: string; success?: string };
type Options = {
  onSuccess?: (message: string) => void;
  /** Empty the fields once the answer is a success. */
  clear?: boolean;
};

/**
 * A server action behind a form that keeps what was typed. React empties a form after its
 * action runs, even when the answer is a problem, so the data is sent from the submit event.
 * `action` stays on the form so that a submit made before the page is ready is never sent
 * as a GET with the fields in the address.
 */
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
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(new FormData(event.currentTarget));
  }
  return { state, pending, send, form: { ref, action, onSubmit } };
}
