"use client";

import { RequireAuth } from "@/components/auth/require-auth";
import { PaymentResult } from "@/components/payment/payment-result";

export default function PaymentSuccessPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PaymentResult kind="success" />
    </RequireAuth>
  );
}
