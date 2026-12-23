"use client";

import { RequireAuth } from "@/components/auth/require-auth";
import { PaymentResult } from "@/components/payment/payment-result";

export default function PaymentFailPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PaymentResult kind="fail" />
    </RequireAuth>
  );
}
