"use client";

import { useActionState } from "react";
import { importQuestions, type ImportState } from "../actions";

const initial: ImportState = { ok: false, message: "", errors: [], warnings: [] };

export function ImportForm() {
  const [state, action, pending] = useActionState(importQuestions, initial);
  return (
    <form action={action} className="space-y-3">
      <textarea
        name="json"
        rows={16}
        required
        placeholder='[ { "id": "T8-B06-0001", "lesson_id": "t8-b06", ... } ]'
        className="w-full rounded border p-3 font-mono text-xs"
      />
      <button disabled={pending} className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">
        {pending ? "Đang kiểm tra..." : "Kiểm tra và nhập"}
      </button>
      {state.message && (
        <p className={state.ok ? "text-green-700" : "text-red-700"}>{state.message}</p>
      )}
      {state.errors.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-red-700">
          {state.errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {state.warnings.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-amber-700">
          {state.warnings.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
    </form>
  );
}
