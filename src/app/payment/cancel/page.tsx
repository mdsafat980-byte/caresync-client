"use client";

import { RequireAuth } from "@/components/auth/require-auth";
import { PaymentResult } from "@/components/payment/payment-result";

export default function PaymentCancelPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PaymentResult kind="cancel" />
    </RequireAuth>
  );
}
