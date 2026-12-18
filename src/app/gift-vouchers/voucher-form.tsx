"use client";
import { useActionState } from "react";
import { issueDemoVoucher, type VoucherState } from "./actions";
const initial: VoucherState = {};
export function VoucherForm() {
  const [state, action, pending] = useActionState(issueDemoVoucher, initial);
  return (
    <form
      action={action}
      className="mt-6 max-w-md space-y-4 rounded-2xl border border-white/10 p-5"
    >
      <label className="block text-sm">
        Voucher amount (SGD)
        <select
          name="amount"
          className="mt-2 block w-full rounded-lg bg-white/5 p-3"
        >
          {[10, 25, 50, 100, 200].map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={pending}
        className="rounded-full bg-[#ed3b43] px-5 py-3 text-sm"
      >
        {pending ? "Creating…" : "Create demo voucher"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-300">
          {state.error}
        </p>
      )}
      {state.code && (
        <div className="rounded-xl border border-amber-200/20 bg-amber-100/5 p-4">
          <p className="text-xs text-amber-100">
            DEMO ONLY · no payment charged. Store this code now; it is shown
            once.
          </p>
          <code className="mt-2 block text-lg select-all">{state.code}</code>
          <p className="mt-1 text-xs">Demo value: SGD {state.amount}</p>
        </div>
      )}
    </form>
  );
}
