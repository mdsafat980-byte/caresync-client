import { jsPDF } from "jspdf";
import type { Appointment, Payment } from "./types";
import { formatDateKey, formatTime, labelize } from "./utils";

interface InvoiceInput {
  appointment: Appointment;
  payment?: Payment | null;
}

function money(amount: number): string {
  return `BDT ${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function safe(value: string | undefined | null, fallback = "-"): string {
  if (!value) return fallback;
  // jsPDF's built-in Helvetica supports WinAnsi; replace non-Latin characters gracefully.
  return value.replace(/[^\x20-\x7E\xA0-\xFF]/g, " ").replace(/\s+/g, " ").trim() || fallback;
}

/**
 * Generates and downloads a consultation invoice PDF containing appointment details,
 * doctor registration number, fee breakdown and payment confirmation.
 */
export function downloadInvoicePdf({ appointment, payment }: InvoiceInput) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const pay = payment || appointment.payment || null;
  const invoiceNo = `INV-${appointment.bookingRef}`;
  const issuedOn = new Date();

  const teal: [number, number, number] = [13, 148, 136];
  const dark: [number, number, number] = [11, 36, 34];
  const muted: [number, number, number] = [95, 115, 111];
  const line: [number, number, number] = [216, 231, 228];

  // ---------- Header band ----------
  doc.setFillColor(...teal);
  doc.rect(0, 0, pageWidth, 38, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CareSync", margin, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Next-Gen Telehealth & Specialist Care", margin, 24);
  doc.text("support@caresync.com  |  +880 9612-000-911  |  Gulshan 2, Dhaka", margin, 30);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("CONSULTATION INVOICE", pageWidth - margin, 16, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Invoice No: ${invoiceNo}`, pageWidth - margin, 23, { align: "right" });
  doc.text(`Issued: ${issuedOn.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`, pageWidth - margin, 29, { align: "right" });

  let y = 50;

  // ---------- Billed to / Specialist ----------
  const colWidth = contentWidth / 2 - 4;

  doc.setTextColor(...muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("BILLED TO", margin, y);
  doc.text("SPECIALIST", margin + colWidth + 8, y);

  doc.setTextColor(...dark);
  doc.setFontSize(11);
  doc.text(safe(appointment.patientName), margin, y + 6);
  doc.text(safe(appointment.doctorName), margin + colWidth + 8, y + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  const patientLines = [
    safe(appointment.patientEmail),
    appointment.patientPhone ? safe(appointment.patientPhone) : null,
    appointment.patientAge ? `Age: ${appointment.patientAge}${appointment.patientGender ? ` | Gender: ${labelize(appointment.patientGender)}` : ""}` : null,
  ].filter(Boolean) as string[];
  patientLines.forEach((l, i) => doc.text(l, margin, y + 12 + i * 5));

  const doctorLines = [
    safe(appointment.designation),
    `${safe(appointment.department)} | BMDC Reg. No: ${safe(appointment.bmdcRegNo || "On file")}`,
    safe(appointment.clinicName),
    safe(appointment.clinicAddress),
  ];
  doctorLines.forEach((l, i) => doc.text(l, margin + colWidth + 8, y + 12 + i * 5));

  y += 12 + Math.max(patientLines.length, doctorLines.length) * 5 + 6;

  // ---------- Appointment details ----------
  doc.setDrawColor(...line);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 46, 3, 3, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...dark);
  doc.text("APPOINTMENT DETAILS", margin + 5, y + 8);

  const detailRows: [string, string][] = [
    ["Booking Reference", safe(appointment.bookingRef)],
    ["Date", formatDateKey(appointment.dateKey, { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    ["Time", `${formatTime(appointment.startTime)} - ${formatTime(appointment.endTime)}`],
    ["Consultation Mode", appointment.mode === "online" ? "Online Video Consultation" : "In-Person Clinic Visit"],
    ["Department", safe(appointment.department)],
    ["Clinic / Chamber", safe(appointment.clinicName)],
    ["Appointment Status", labelize(appointment.status)],
    ["Payment Status", labelize(pay?.status && pay.status !== "unpaid" ? pay.status : appointment.paymentStatus)],
  ];

  doc.setFontSize(9);
  const col1X = margin + 5;
  const col1ValX = margin + 46;
  const col2X = margin + contentWidth / 2 + 4;
  const col2ValX = margin + contentWidth / 2 + 42;
  detailRows.forEach(([label, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const lx = col === 0 ? col1X : col2X;
    const vx = col === 0 ? col1ValX : col2ValX;
    const ry = y + 16 + row * 6.2;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.text(label, lx, ry);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...dark);
    const maxWidth = col === 0 ? col2X - col1ValX - 6 : margin + contentWidth - 5 - col2ValX;
    doc.text(safe(value, "-").slice(0, 42), vx, ry, { maxWidth });
  });

  y += 58;

  // ---------- Fee breakdown ----------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...dark);
  doc.text("FEE BREAKDOWN", margin, y);

  const fee = Number(appointment.fee || 0);
  const isPaid = pay?.status === "paid" || appointment.paymentStatus === "paid";
  const isRefunded = pay?.status === "refunded" || appointment.paymentStatus === "refunded";
  const amountLabel = isRefunded ? money(0) : money(fee);

  const boxY = y + 4;
  doc.setDrawColor(...line);
  doc.roundedRect(margin, boxY, contentWidth, 44, 3, 3, "S");

  // Column headers
  doc.setFillColor(240, 248, 246);
  doc.rect(margin, boxY, contentWidth, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text("DESCRIPTION", margin + 5, boxY + 6);
  doc.text("AMOUNT (BDT)", margin + contentWidth - 5, boxY + 6, { align: "right" });

  const feeRows: [string, string, boolean?][] = [
    ["Consultation fee", money(fee)],
    ["Platform booking fee", "BDT 0 (Free)"],
    ["VAT on platform service", "Included"],
  ];

  doc.setFontSize(9);
  feeRows.forEach(([label, value], i) => {
    const ry = boxY + 16 + i * 6;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...dark);
    doc.text(label, margin + 5, ry);
    doc.text(value, margin + contentWidth - 5, ry, { align: "right" });
  });

  // Total strip
  doc.setDrawColor(...line);
  doc.line(margin, boxY + 33, margin + contentWidth, boxY + 33);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...teal);
  doc.text(
    isRefunded ? "Total Refunded" : isPaid ? "Total Paid" : "Amount Due",
    margin + 5,
    boxY + 40
  );
  doc.text(amountLabel, margin + contentWidth - 5, boxY + 40, { align: "right" });

  y = boxY + 56;

  // ---------- Payment confirmation ----------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...dark);
  doc.text("PAYMENT CONFIRMATION", margin, y);

  doc.setDrawColor(...line);
  doc.roundedRect(margin, y + 4, contentWidth, 34, 3, 3, "S");

  const payStatus = pay?.status || appointment.paymentStatus || "unpaid";
  const payRows: [string, string][] = [
    ["Transaction ID", safe(pay?.transactionId, "Not generated")],
    ["Payment Gateway", pay?.gateway === "sslcommerz" ? "SSLCommerz Secure Gateway" : pay?.gateway === "demo" ? "CareSync Demo Checkout" : "Not applicable"],
    ["Gateway / Bank Reference", safe(pay?.gatewayTxnId || pay?.validationId, "-")],
    ["Card / Channel", safe(pay?.cardBrand, "-")],
    ["Paid On", pay?.paidAt ? new Date(pay.paidAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-"],
    ["Confirmation", payStatus === "paid" ? "Payment received and verified" : payStatus === "refunded" ? "Payment refunded to original channel" : payStatus === "unpaid" ? "Awaiting payment" : labelize(payStatus)],
  ];

  payRows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const lx = col === 0 ? margin + 5 : margin + contentWidth / 2 + 4;
    const ry = y + 11 + row * 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(label.toUpperCase(), lx, ry - 2.6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...dark);
    doc.text(safe(value, "-"), lx, ry + 1.2);
  });

  y += 46;

  // ---------- Prescription summary (if issued) ----------
  if (appointment.prescription?.diagnosis || (appointment.prescription?.medicines?.length || 0) > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...dark);
    doc.text("PRESCRIPTION SUMMARY", margin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    let py = y + 6;
    if (appointment.prescription?.diagnosis) {
      doc.text(`Diagnosis: ${safe(appointment.prescription.diagnosis)}`, margin, py);
      py += 5;
    }
    (appointment.prescription?.medicines || []).slice(0, 6).forEach((m) => {
      const lineText = `- ${safe(m.name)}${m.dosage ? `, ${safe(m.dosage)}` : ""}${m.frequency ? `, ${safe(m.frequency)}` : ""}${m.duration ? `, ${safe(m.duration)}` : ""}`;
      doc.text(lineText, margin, py, { maxWidth: contentWidth });
      py += 5;
    });
    y = py + 5;
  }

  // ---------- Footer ----------
  const footerY = Math.max(y + 4, 262);
  doc.setDrawColor(...line);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...muted);
  doc.text(
    "This is a computer-generated invoice issued by CareSync for a telehealth booking. Please retain it for your records and insurance claims.",
    margin,
    footerY + 5,
    { maxWidth: contentWidth }
  );
  doc.text(
    "Health disclaimer: CareSync does not provide emergency medical services. In an emergency, call 999 or visit the nearest emergency department.",
    margin,
    footerY + 10,
    { maxWidth: contentWidth }
  );
  doc.text("CareSync  |  support@caresync.com  |  +880 9612-000-911", margin, footerY + 16);

  const fileName = `CareSync-Invoice-${appointment.bookingRef}.pdf`;
  doc.save(fileName);
}
