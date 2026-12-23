export type Role = "user" | "operator" | "admin";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: Role;
  image: string;
  phone?: string;
  bio?: string;
  address?: string;
  city?: string;
  isSuspended?: boolean;
  createdAt?: string;
}

export interface DoctorProfile {
  _id: string;
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  image?: string;
  department: string;
  designation?: string;
  clinicName?: string;
  clinicAddress?: string;
  city?: string;
  experienceYears?: number;
  consultationFee: number;
  about?: string;
  qualifications?: string[];
  languages?: string[];
  services?: string[];
  bmdcRegNo?: string;
  licenseNumber?: string;
  licenseDocumentUrl?: string;
  certificateUrl?: string;
  verificationStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  isVerified: boolean;
  verifiedAt?: string | null;
  rating: number;
  reviewCount: number;
  totalConsultations: number;
  userSuspended?: boolean;
  createdAt?: string;
  // Detail endpoint extras
  availableSlots?: Slot[];
  similarDoctors?: DoctorProfile[];
  reviews?: DoctorReview[];
  completedConsultations?: number;
  savedAt?: string;
  account?: { _id: string; name: string; email: string; phone?: string; isSuspended?: boolean; role?: string } | null;
}

export interface DoctorReview {
  id?: string;
  _id?: string;
  patientName: string;
  rating: number;
  comment?: string;
  reviewComment?: string;
  date?: string;
  reviewedAt?: string;
  department?: string;
}

export interface Department {
  _id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  icon: string;
  image: string;
  accent: string;
  commonConditions: string[];
  order: number;
  isActive: boolean;
  doctorCount?: number;
  minFee?: number | null;
  avgRating?: number;
  totalConsultations?: number;
}

export interface Slot {
  _id: string;
  doctorId: string;
  doctorName: string;
  department?: string;
  clinicName?: string;
  clinicAddress?: string;
  date: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: "in-person" | "online";
  status: "available" | "booked" | "blocked";
  appointmentId?: string | null;
  appointment?: {
    _id: string;
    bookingRef: string;
    patientName: string;
    patientEmail?: string;
    status: string;
    paymentStatus: string;
  } | null;
}

export type AppointmentStatus = "pending" | "confirmed" | "in-progress" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface Medicine {
  name: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
}

export interface Prescription {
  diagnosis?: string;
  medicines?: Medicine[];
  advice?: string;
  followUpDate?: string;
  issuedAt?: string | null;
}

export interface Appointment {
  _id: string;
  bookingRef: string;
  patientId: string;
  patientName: string;
  patientEmail?: string;
  patientPhone?: string;
  patientAge?: number | null;
  patientGender?: string;
  doctorId: string;
  doctorName: string;
  doctorImage?: string;
  department?: string;
  designation?: string;
  bmdcRegNo?: string;
  clinicName?: string;
  clinicAddress?: string;
  slotId: string;
  date: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  mode: "in-person" | "online";
  fee: number;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  symptoms?: string;
  prescription?: Prescription;
  consultationNotes?: string;
  notesFileUrl?: string;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string | null;
  rating?: number;
  reviewComment?: string;
  reviewedAt?: string | null;
  createdAt?: string;
  payment?: Payment | null;
  patient?: { _id: string; name: string; email?: string; phone?: string; city?: string; image?: string } | null;
  patientHistory?: {
    _id: string;
    dateKey: string;
    doctorName: string;
    department?: string;
    symptoms?: string;
    prescription?: { diagnosis?: string };
  }[];
}

export interface Payment {
  _id: string;
  appointmentId: string;
  bookingRef: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  amount: number;
  currency: string;
  gateway: "sslcommerz" | "demo";
  transactionId: string;
  gatewayTxnId?: string;
  validationId?: string;
  cardBrand?: string;
  status: "paid" | "unpaid" | "failed" | "cancelled" | "refunded";
  paidAt?: string | null;
  createdAt?: string;
  appointment?: {
    dateKey?: string;
    startTime?: string;
    endTime?: string;
    mode?: string;
    clinicName?: string;
    clinicAddress?: string;
    department?: string;
    status?: string;
    prescription?: { diagnosis?: string };
  } | null;
}

export interface AdminOverview {
  users: { totalUsers: number; patients: number; operators: number; admins: number; suspended: number };
  appointments: {
    totalAppointments: number;
    activeAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    avgRating: number;
  };
  revenue: { totalRevenue: number; paidTransactions: number };
  monthlyRevenue: { year: number; month: number; label: string; revenue: number; transactions: number }[];
  topSpecialties: { department: string; appointments: number; revenue: number; avgRating: number }[];
  topDoctors: { doctorId: string; doctorName: string; department: string; appointments: number; revenue: number; avgRating: number }[];
  verification: { totalSpecialists: number; pending: number; approved: number; rejected: number };
  departmentsCount: number;
  recentAppointments: Partial<Appointment>[];
}

export interface OperatorAnalytics {
  summary: {
    doctorId: string;
    totalAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    activeAppointments: number;
    paidAppointments: number;
    totalRevenue: number;
    avgRating: number;
    ratingCount: number;
  };
  monthly: { year: number; month: number; label: string; appointments: number; completed: number; revenue: number; avgRating: number }[];
  weekly: { date: string; appointments: number; revenue: number }[];
  statusBreakdown: { status: AppointmentStatus; count: number }[];
  recentReviews: { patientName: string; rating: number; reviewComment: string; reviewedAt: string; department?: string }[];
}

export interface PublicStats {
  verifiedSpecialists: number;
  consultations: number;
  satisfaction: number;
  departments: number;
  averageRating: number;
  reviewsCount: number;
}

export interface Ticket {
  _id: string;
  ticketRef: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "open" | "in-review" | "resolved";
  createdAt: string;
}

export interface AiChatResponse {
  reply: string;
  recommendedDepartment: string;
  urgency: "routine" | "soon" | "urgent" | "emergency";
  suggestedNextStep: string;
  specialists: Pick<
    DoctorProfile,
    | "userId"
    | "name"
    | "image"
    | "department"
    | "designation"
    | "qualifications"
    | "experienceYears"
    | "consultationFee"
    | "city"
    | "clinicName"
    | "rating"
    | "reviewCount"
    | "isVerified"
  >[];
  source: string;
  disclaimer: string;
}
