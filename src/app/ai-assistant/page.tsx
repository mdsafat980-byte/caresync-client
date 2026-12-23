"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarPlus,
  ChevronRight,
  CircleHelp,
  Info,
  RotateCcw,
  Send,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { Alert, Avatar, Badge, Button, Card, Stars, buttonClass, textareaClass } from "@/components/ui";
import { api, toQuery } from "@/lib/api";
import type { AiChatResponse, DoctorProfile } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  triage?: AiChatResponse;
}

interface AiStatus {
  provider: string;
  model: string | null;
  llmEnabled: boolean;
}

const STARTER_PROMPTS = [
  "I've had a throbbing headache and dizziness for two days. Which doctor should I see?",
  "My 3-year-old has had a fever and mild cough since last night.",
  "Itchy red rash on both arms after using a new soap.",
  "I feel chest tightness and shortness of breath when climbing stairs.",
];

const URGENCY_META: Record<AiChatResponse["urgency"], { label: string; hint: string; className: string }> = {
  routine: {
    label: "Routine",
    hint: "Book a regular appointment at a convenient time.",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  soon: {
    label: "See a doctor soon",
    hint: "Try to book a consultation within 24–48 hours.",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  urgent: {
    label: "Urgent",
    hint: "Seek same-day medical attention.",
    className: "border-orange-500/30 bg-orange-500/10 text-orange-800 dark:text-orange-300",
  },
  emergency: {
    label: "Emergency",
    hint: "Call 999 or go to the nearest emergency department now.",
    className: "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};

function toDoctorCard(specialist: AiChatResponse["specialists"][number]): DoctorProfile {
  return {
    ...specialist,
    _id: specialist.userId,
    verificationStatus: "approved",
    totalConsultations: 0,
  };
}

export default function AiAssistantPage() {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const idCounter = useRef(0);

  useEffect(() => {
    let active = true;
    api<{ data: AiStatus }>("/ai/status", { token: null })
      .then((res) => {
        if (active) setStatus(res.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const latestTriage = [...messages].reverse().find((m) => m.role === "assistant" && m.triage)?.triage || null;

  const nextId = (prefix: string) => {
    idCounter.current += 1;
    return `${prefix}-${Date.now()}-${idCounter.current}`;
  };

  const sendMessage = async (rawText?: string) => {
    const content = (rawText ?? input).trim();
    if (!content || sending) return;
    if (content.length > 2000) {
      toast.error("Please keep your message under 2000 characters.");
      return;
    }

    const userMessage: ChatMessage = { id: nextId("u"), role: "user", content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const history = nextMessages.slice(-12).map((m) => ({ role: m.role, content: m.content }));
      const res = await api<{ data: AiChatResponse }>("/ai/chat", {
        method: "POST",
        body: { messages: history },
        token: null,
      });
      setMessages((prev) => [...prev, { id: nextId("a"), role: "assistant", content: res.data.reply, triage: res.data }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "The AI assistant is unavailable right now.";
      toast.error(message);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("a"),
          role: "assistant",
          content:
            "Sorry — I couldn't reach the CareSync AI service just now. Please try again in a moment, or browse our verified specialists directly.",
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const resetChat = () => {
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  return (
    <div className="flex-1">
      {/* Header */}
      <section className="mesh-bg relative overflow-hidden border-b border-border/70">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">AI Health Assistant</span>
          </nav>
          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI Health Assistant
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Describe your symptoms, <span className="text-primary">find the right care</span>
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Share what you are experiencing in plain language. The assistant suggests a department, flags how soon you
                should be seen and shows verified specialists you can book — always with a clear reminder that this is
                guidance, not a diagnosis.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground">
                <span className={cn("h-2 w-2 rounded-full", status?.llmEnabled ? "bg-emerald-500" : "bg-sky-500")} />
                {status ? (status.llmEnabled ? `${status.provider} · ${status.model || "LLM"}` : "CareSync triage engine") : "Checking AI provider…"}
              </span>
              <Button variant="outline" size="sm" onClick={resetChat} disabled={messages.length === 0 || sending}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> New chat
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-8 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
          {/* ============================ CHAT ============================ */}
          <Card className="flex h-[640px] flex-col overflow-hidden">
            {/* Chat top bar */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-teal-500 text-white shadow-sm">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-foreground">CareSync AI</p>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {sending ? "Analysing your symptoms…" : "Online · replies in seconds"}
                  </p>
                </div>
              </div>
              <Badge tone="violet">Not a doctor</Badge>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-4 text-center">
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-linear-to-br from-violet-500/15 to-teal-500/15 text-violet-600 dark:text-violet-300">
                    <Stethoscope className="h-8 w-8" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-xl font-extrabold tracking-tight text-foreground">How are you feeling today?</h2>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                    Tell me your main symptom, how long it has been going on and anything that makes it better or worse.
                    You can also start with one of these examples:
                  </p>
                  <div className="mt-5 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="cursor-pointer rounded-2xl border border-border bg-background px-3.5 py-3 text-left text-[13px] font-medium leading-snug text-foreground/85 transition-all hover:-translate-y-0.5 hover:border-violet-400/50 hover:bg-violet-500/5 hover:text-foreground"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                  <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Do not share your national ID, card numbers or passwords.
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div key={message.id} className={cn("flex items-end gap-2.5", message.role === "user" ? "justify-end" : "justify-start")}>
                    {message.role === "assistant" ? (
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-teal-500 text-white">
                        <Bot className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : null}
                    <div
                      className={cn(
                        "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs sm:max-w-[78%]",
                        message.role === "user"
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md border border-border bg-background text-foreground"
                      )}
                    >
                      {message.content}
                      {message.triage && message.triage.urgency === "emergency" ? (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                          <Siren className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            Emergency warning: call <a href="tel:999" className="underline">999</a> or go to the nearest
                            emergency department now.
                          </span>
                        </div>
                      ) : null}
                    </div>
                    {message.role === "user" ? (
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary dark:text-accent">
                        <UserRound className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : null}
                  </div>
                ))
              )}

              {sending ? (
                <div className="flex items-end gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-teal-500 text-white">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-background px-4 py-3.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400" />
                    <span className="ml-1.5 text-xs font-medium text-muted-foreground">CareSync AI is thinking…</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Composer */}
            <form onSubmit={handleSubmit} className="border-t border-border bg-card px-4 py-3.5 sm:px-5">
              <div className="flex items-end gap-2.5">
                <label htmlFor="ai-input" className="sr-only">Describe your symptoms</label>
                <textarea
                  id="ai-input"
                  ref={inputRef}
                  rows={2}
                  maxLength={2000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Describe your symptoms… (Enter to send, Shift + Enter for a new line)"
                  className={cn(textareaClass, "max-h-32 min-h-[52px] flex-1 resize-none")}
                  disabled={sending}
                />
                <Button type="submit" size="icon" className="h-[52px] w-[52px] shrink-0 rounded-2xl" loading={sending} disabled={!input.trim()} aria-label="Send message">
                  {!sending ? <Send className="h-4.5 w-4.5" aria-hidden="true" /> : null}
                </Button>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                CareSync AI provides general health information only. It does not diagnose illness, prescribe medicine or
                replace a doctor. In an emergency, call 999.
              </p>
            </form>
          </Card>

          {/* ============================ TRIAGE PANEL ============================ */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            {latestTriage ? (
              <>
                <Card className="overflow-hidden">
                  <div className="border-b border-border bg-muted/40 px-5 py-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Triage summary</p>
                    <p className="mt-1 text-sm font-extrabold text-foreground">Based on your latest message</p>
                  </div>
                  <div className="space-y-4 p-5">
                    <div className={cn("rounded-2xl border px-4 py-3", URGENCY_META[latestTriage.urgency].className)}>
                      <p className="flex items-center gap-2 text-sm font-extrabold">
                        {latestTriage.urgency === "emergency" ? (
                          <Siren className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        )}
                        {URGENCY_META[latestTriage.urgency].label}
                      </p>
                      <p className="mt-0.5 text-xs font-medium opacity-90">{URGENCY_META[latestTriage.urgency].hint}</p>
                    </div>

                    <div className="rounded-2xl border border-border bg-background/60 p-4">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        <Stethoscope className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Recommended department
                      </p>
                      <p className="mt-1.5 text-lg font-extrabold tracking-tight text-foreground">{latestTriage.recommendedDepartment}</p>
                      <Link
                        href={`/specialists${toQuery({ department: latestTriage.recommendedDepartment })}`}
                        className={buttonClass("primary", "sm", "mt-3 w-full")}
                      >
                        <CalendarPlus className="h-4 w-4" aria-hidden="true" /> Book a {latestTriage.recommendedDepartment} specialist
                      </Link>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Suggested next step</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{latestTriage.suggestedNextStep}</p>
                    </div>

                    {latestTriage.urgency === "emergency" ? (
                      <Alert tone="danger" title="Seek emergency care now" icon={<Siren className="h-4.5 w-4.5" aria-hidden="true" />}>
                        Call <a href="tel:999" className="font-bold underline">999</a> (national emergency service) or go to the
                        nearest emergency department immediately. Do not wait for an online consultation.
                      </Alert>
                    ) : null}
                  </div>
                </Card>

                {latestTriage.specialists.length > 0 ? (
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        Recommended specialists
                      </p>
                      <Badge tone="teal">{latestTriage.recommendedDepartment}</Badge>
                    </div>
                    <div className="mt-4 space-y-3">
                      {latestTriage.specialists.map((specialist) => (
                        <Link
                          key={specialist.userId}
                          href={`/specialists/${specialist.userId}`}
                          className="group flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3 transition-all hover:border-primary/40 hover:bg-primary-soft/40"
                        >
                          <Avatar src={specialist.image} name={specialist.name} size="md" className="rounded-xl ring-0" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-foreground">{specialist.name}</p>
                            <p className="truncate text-[11px] font-medium text-muted-foreground">
                              {specialist.designation || specialist.department}
                              {specialist.experienceYears ? ` · ${specialist.experienceYears} yrs` : ""}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-[11px]">
                              <Stars value={Number(specialist.rating || 0)} size={11} />
                              <span className="font-bold text-foreground">{Number(specialist.rating || 0).toFixed(1)}</span>
                              <span className="text-muted-foreground">· {formatBDT(specialist.consultationFee)}</span>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                    <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                      Showing top-rated verified specialists in {latestTriage.recommendedDepartment}. Tap a profile to see
                      available slots.
                    </p>
                  </Card>
                ) : latestTriage.urgency !== "emergency" ? (
                  <Card className="p-5 text-sm text-muted-foreground">
                    No {latestTriage.recommendedDepartment} specialists are listed right now.{" "}
                    <Link href="/specialists" className="font-bold text-primary hover:underline dark:text-accent">
                      Browse all specialists
                    </Link>
                    .
                  </Card>
                ) : null}

                <p className="rounded-2xl border border-border bg-card px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">Source:</span>{" "}
                  {latestTriage.source === "gemini" ? "Google Gemini (structured triage)" : "CareSync built-in triage engine"} ·{" "}
                  <span className="font-bold text-foreground">Disclaimer:</span> {latestTriage.disclaimer}
                </p>
              </>
            ) : (
              <>
                <Card className="p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                    <CircleHelp className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> How the assistant helps
                  </p>
                  <ol className="mt-4 space-y-3.5">
                    {[
                      { step: "1", text: "You describe your symptoms, duration and any related details." },
                      { step: "2", text: "It suggests a CareSync department and how soon you should be seen." },
                      { step: "3", text: "You get a clear next step and can book a verified specialist in one tap." },
                    ].map((item) => (
                      <li key={item.step} className="flex items-start gap-3 text-[13px] leading-relaxed text-muted-foreground">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold text-primary dark:text-accent">
                          {item.step}
                        </span>
                        {item.text}
                      </li>
                    ))}
                  </ol>
                </Card>

                <Card className="p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                    <ShieldCheck className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> What it will never do
                  </p>
                  <ul className="mt-3.5 space-y-2.5 text-[13px] leading-relaxed text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                      Diagnose a condition or prescribe medicines and dosages.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                      Replace an in-person examination or emergency care.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                      Store your conversation on the server — chats stay in this browser tab.
                    </li>
                  </ul>
                </Card>
              </>
            )}

            <Alert tone="danger" title="In an emergency, don't wait" icon={<Siren className="h-4.5 w-4.5" aria-hidden="true" />}>
              For chest pain, difficulty breathing, stroke signs, heavy bleeding or unconsciousness, call{" "}
              <a href="tel:999" className="font-bold underline">999</a> or go to the nearest emergency department
              immediately.
            </Alert>

            <Link
              href="/specialists"
              className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-sm font-bold text-foreground transition-colors hover:border-primary/40"
            >
              Prefer to browse on your own? Find specialists
              <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
            </Link>
          </aside>
        </div>

        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          CareSync AI provides general health information and triage guidance only. It is not a diagnosis or prescription
          and does not replace professional medical advice.
        </p>
      </section>
    </div>
  );
}
