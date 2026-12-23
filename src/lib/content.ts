/** Static editorial content for the CareSync marketing pages (all realistic, no placeholder text). */

export const SPECIALTIES = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
  "ENT",
  "Gynecology",
];

export const CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Bogura", "Cumilla", "Narayanganj"];

export const TESTIMONIALS = [
  {
    name: "Rahim Uddin",
    role: "Patient · Hypertension care",
    city: "Dhaka",
    quote:
      "I used to take a full day off work for a hospital follow-up. Now I book my cardiologist slot during my lunch break and get a proper consultation on video.",
    rating: 5,
  },
  {
    name: "Nadia Haque",
    role: "Parent · Paediatrics",
    city: "Dhaka",
    quote:
      "My daughter had a high fever at midnight. I used the AI Health Assistant to understand the warning signs and booked a paediatrician first thing next morning.",
    rating: 5,
  },
  {
    name: "Kamrul Hasan",
    role: "Patient · Diabetes follow-up",
    city: "Chattogram",
    quote:
      "My prescription is digital and the invoice downloads in one tap. My employer's insurance claim has never been this straightforward.",
    rating: 5,
  },
  {
    name: "Tasnim Rahman",
    role: "Patient · Dermatology",
    city: "Sylhet",
    quote:
      "Finding a verified dermatologist outside Dhaka was hard. CareSync showed real ratings, consultation fees and clinic details before I paid anything.",
    rating: 4,
  },
  {
    name: "Farzana Akter",
    role: "Patient · ENT",
    city: "Rajshahi",
    quote:
      "The appointment reminders and status updates are a lifesaver. I paid through the secure gateway and received instant confirmation with my booking reference.",
    rating: 5,
  },
];

export const TEAM_MEMBERS = [
  {
    name: "Dr. Anisur Rahman",
    role: "Chief Clinical Advisor · Internal Medicine",
    detail: "MBBS, FCPS (Medicine) · 18 years of clinical practice. Leads CareSync's specialist verification and patient-safety standards.",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=500&q=80",
  },
  {
    name: "Prof. Salma Khatun",
    role: "Clinical Governance Lead · Paediatrics",
    detail: "MBBS, FCPS (Paediatrics) · 22 years in newborn and child health. Reviews clinical content and teleconsultation protocols.",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=500&q=80",
  },
  {
    name: "Dr. Mahbubur Rahman",
    role: "Telehealth Standards · Cardiology",
    detail: "MBBS, MD (Cardiology) · 15 years of experience. Advises on remote cardiac follow-up and emergency escalation pathways.",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=500&q=80",
  },
  {
    name: "Dr. Nafisa Anjum",
    role: "Patient Experience Advisor · Dermatology",
    detail: "MBBS, DDV · 10 years of practice. Shapes clear communication standards so patients understand every treatment plan.",
    image: "https://images.unsplash.com/photo-1651008376811-b90baee60c1f?auto=format&fit=crop&w=500&q=80",
  },
];

export const PARTNER_CENTRES = [
  "Square Hospital, Dhaka",
  "Evercare Hospital Dhaka",
  "Labaid Specialized Hospital",
  "Popular Diagnostic Centre",
  "Mount Adora Hospital, Sylhet",
  "Epic Health Care, Chattogram",
  "Green Life Hospital, Dhaka",
  "Chittagong Medical Centre",
];

export const CLINICAL_STANDARDS = [
  {
    title: "BMDC-verified specialists only",
    detail: "Every doctor submits their BMDC registration number, licence copy and board certificates. Profiles go live only after an admin approves the documents.",
    icon: "ShieldCheck",
  },
  {
    title: "Evidence-based care, never guesswork",
    detail: "Prescriptions, advice and follow-up guidance are issued by registered physicians. AI guidance is clearly separated and always non-diagnostic.",
    icon: "BookOpenCheck",
  },
  {
    title: "Emergency escalation first",
    detail: "Chest pain, breathing difficulty, stroke signs and other red-flag symptoms trigger an immediate instruction to call 999 or attend the nearest emergency department.",
    icon: "Siren",
  },
  {
    title: "Transparent, upfront pricing",
    detail: "The consultation fee, mode and clinic are shown before you reserve a slot. What you see at booking is exactly what appears on your invoice.",
    icon: "ReceiptText",
  },
  {
    title: "Secure payments & data privacy",
    detail: "Payments run through SSLCommerz's PCI-DSS compliant gateway. Medical details are only shared with the specialist you book.",
    icon: "LockKeyhole",
  },
  {
    title: "Verified reviews from real visits",
    detail: "Only patients with a completed consultation can rate a specialist, and ratings are recalculated from those verified reviews.",
    icon: "Star",
  },
];

export const PARTNER_CLINICS = [
  {
    name: "Square Hospital",
    city: "Dhaka",
    type: "Tertiary private hospital",
    address: "18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath, Dhaka 1205",
    specialties: "Cardiology, Neurology, Internal Medicine",
    note: "24/7 emergency department and interventional cardiac cath lab.",
  },
  {
    name: "Evercare Hospital Dhaka",
    city: "Dhaka",
    type: "Multi-specialty hospital",
    address: "Plot 81, Block E, Bashundhara R/A, Dhaka 1229",
    specialties: "Cardiology, Gynaecology, Orthopaedics",
    note: "JCI-accredited tertiary care with dedicated women's health centre.",
  },
  {
    name: "Labaid Specialized Hospital",
    city: "Dhaka",
    type: "Specialized diagnostic & care centre",
    address: "House 06, Road 04, Dhanmondi, Dhaka 1205",
    specialties: "General Medicine, Neurology, Gastroenterology",
    note: "Same-day lab and imaging reports, evening consultant clinics.",
  },
  {
    name: "Popular Diagnostic Centre",
    city: "Dhaka · Rajshahi",
    type: "Diagnostic network",
    address: "House 16, Road 2, Dhanmondi, Dhaka 1205",
    specialties: "Paediatrics, ENT, Pathology",
    note: "Widely accessible pathology and imaging for follow-up investigations.",
  },
  {
    name: "Mount Adora Hospital",
    city: "Sylhet",
    type: "Regional general hospital",
    address: "Akhalia, Sylhet 3100",
    specialties: "Paediatrics, Obstetrics, General Surgery",
    note: "Trusted child-health unit for families across Sylhet division.",
  },
  {
    name: "Epic Health Care",
    city: "Chattogram",
    type: "Consultant clinic",
    address: "12 CDA Avenue, Nasirabad, Chattogram 4100",
    specialties: "General Medicine, Diabetes, Cardiology",
    note: "Port-city access to internal medicine specialists and diabetes education.",
  },
  {
    name: "Green Life Hospital",
    city: "Dhaka",
    type: "Orthopaedic & surgical centre",
    address: "32, Green Road, Dhanmondi, Dhaka 1205",
    specialties: "Orthopaedics, Physiotherapy, Sports Medicine",
    note: "Dedicated joint replacement and arthroscopy unit.",
  },
  {
    name: "Skin & Laser Care Centre",
    city: "Dhaka",
    type: "Dermatology day clinic",
    address: "Road 11, Block C, Banani, Dhaka 1213",
    specialties: "Dermatology, Aesthetic Medicine",
    note: "Focused acne, pigmentation and hair-health programmes with photo follow-up.",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Find Doctor",
    subtitle: "Search verified specialists",
    detail:
      "Browse by department, city or symptom keywords. Compare BMDC-verified profiles, real patient ratings, consultation fees and clinic locations before choosing.",
    icon: "Search",
    points: ["Compound filters for department, city and fee range", "Only admin-approved specialists are listed", "Save preferred doctors for quick rebooking"],
  },
  {
    step: "02",
    title: "Pick Slot",
    subtitle: "Choose a convenient time",
    detail:
      "See each specialist's live availability for the next seven days. Every slot is unique — once you claim it, no one else can book the same doctor at the same time.",
    icon: "CalendarClock",
    points: ["Online video or in-person clinic visits", "Slot locks instantly when reserved", "Double-booking and overlaps are blocked"],
  },
  {
    step: "03",
    title: "Instant Payment",
    subtitle: "Secure, verified checkout",
    detail:
      "The payment method depends on the deployment: SSLCommerz when gateway credentials are configured, or CareSync's clearly labelled Demo Checkout otherwise. Successful payments are recorded with an invoice.",
    icon: "CreditCard",
    points: ["SSLCommerz when configured; demo checkout otherwise", "Instant confirmation and downloadable invoice", "Refund records for cancelled appointments"],
  },
  {
    step: "04",
    title: "Get Consultation",
    subtitle: "Visit, consult, recover",
    detail:
      "Meet your specialist online or at the clinic. After the visit, find your digital prescription, consultation notes and follow-up date right in your CareSync dashboard.",
    icon: "Video",
    points: ["Digital prescription with medicine instructions", "Downloadable consultation notes", "Rate your visit to help other patients"],
  },
];

export const FAQS = [
  {
    q: "How do I know a specialist on CareSync is genuine?",
    a: "Every specialist submits their BMDC registration number, licence copy and board certificates during registration. A CareSync admin checks these documents and approves the profile before it appears in search results. Approved specialists display a verified badge.",
  },
  {
    q: "What happens if two patients try to book the same slot?",
    a: "Our backend claims the slot atomically. The first request to complete reservation locks the slot; any competing request immediately receives a slot collision message and is asked to choose another available time. You will never be double-booked with another patient.",
  },
  {
    q: "Which payment methods can I use?",
    a: "When SSLCommerz is configured, you can pay with bKash, Nagad, Rocket, Visa, Mastercard or internet banking on SSLCommerz's checkout. If gateway credentials are absent, CareSync uses a clearly labelled Demo Checkout; demo outcomes are simulated and do not collect real payments.",
  },
  {
    q: "Can I cancel my appointment and get a refund?",
    a: "Yes. Pending and confirmed appointments can be cancelled from your patient dashboard. If you already paid, the payment is marked refunded and the amount is returned through the original payment channel within 5–7 business days (sandbox refunds are simulated instantly).",
  },
  {
    q: "Is the AI Health Assistant a doctor?",
    a: "No. The CareSync AI Assistant gives general health information and suggests which department you should consult. It does not diagnose illness or prescribe medicine. For emergencies, it will always tell you to call 999 or go to the nearest emergency department.",
  },
  {
    q: "How do online consultations work?",
    a: "Choose a slot marked Online. After payment, the appointment is confirmed in your dashboard and the specialist sees you in their patient queue. At the scheduled time the specialist reviews your symptoms, discusses findings, issues a digital prescription and completes the consultation.",
  },
];

export const SUPPORT_CHANNELS = [
  {
    title: "Patient Support Hotline",
    detail: "+880 9612-000-911",
    note: "Saturday–Thursday, 9:00 AM – 10:00 PM (BST)",
    icon: "PhoneCall",
  },
  {
    title: "Emergency Helpline",
    detail: "999",
    note: "National emergency service — ambulance, police & fire. Call immediately for red-flag symptoms.",
    icon: "Siren",
  },
  {
    title: "Email Support",
    detail: "support@caresync.com",
    note: "Replies within 24 hours, including billing and invoice requests.",
    icon: "Mail",
  },
  {
    title: "WhatsApp Desk",
    detail: "+880 1700-000-123",
    note: "Message us for booking changes or help downloading your prescription.",
    icon: "MessageCircle",
  },
];
