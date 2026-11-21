"use client";

import { useFormState, useFormStatus } from "react-dom";
import { login } from "@/app/admin/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-[#e58b43] py-2 font-semibold text-white disabled:opacity-60"
    >
      {pending ? "Logging in…" : "Log in"}
    </button>
  );
}

export default function LoginPage() {
  const [state, action] = useFormState(login, null);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        action={action}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-[#eee5d6] bg-white p-6 shadow-sm"
      >
        <div>
          <h1 className="text-2xl font-bold">LearnSanskrit Admin</h1>
          <p className="text-sm text-[#777]">Admins only</p>
        </div>
        <label className="block">
          <span className="text-sm font-medium">Username</span>
          <input
            name="username"
            autoComplete="username"
            required
            className="mt-1 w-full rounded-lg border border-[#ddd] px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded-lg border border-[#ddd] px-3 py-2"
          />
        </label>
        {state?.error && (
          <p className="text-sm text-red-600" role="alert">
            {state.error}
          </p>
        )}
        <SubmitButton />
      </form>
    </main>
  );
}
