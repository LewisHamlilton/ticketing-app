"use server";
import { randomBytes, createHash } from "node:crypto";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { z } from "zod";
export type VoucherState = { error?: string; code?: string; amount?: string };
export async function issueDemoVoucher(
  _prev: VoucherState,
  form: FormData,
): Promise<VoucherState> {
  await requireAuth("/gift-vouchers");
  if (process.env.APP_MODE !== "demo")
    return { error: "Demo voucher issuing is disabled." };
  const amount = z.coerce
    .number()
    .int()
    .min(5)
    .max(200)
    .parse(form.get("amount"));
  const code = `CVDEMO-${randomBytes(5).toString("hex").toUpperCase()}`;
  const codeHash = createHash("sha256").update(code).digest("hex");
  await prisma.giftVoucher.create({
    data: {
      codeHash,
      lastFour: code.slice(-4),
      initialMinor: BigInt(amount * 100),
      remainingMinor: BigInt(amount * 100),
      currency: "SGD",
    },
  });
  return { code, amount: amount.toFixed(2) };
}
