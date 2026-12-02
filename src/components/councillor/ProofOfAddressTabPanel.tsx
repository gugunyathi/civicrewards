import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Mail,
  MessageSquare,
  Printer,
  ShieldCheck,
} from "lucide-react";
import {
  DA_THEME,
  getPartyEditorialStyle,
  type PartyTheme,
} from "@/components/councillor/partyTheme";

const PURPOSES = [
  "Bank Account / FICA Verification",
  "School Enrolment / Admissions",
  "Employer / HR Onboarding",
  "Municipal Account / Indigent Grant",
  "Voter Roll / Government Service",
];

const SUPPORTING_DOCS = [
  "Signed Lease / Rental Agreement",
  "Municipal Rates / Water / Levy Statement",
  "Landlord / Property Owner Affidavit",
  "Body Corporate / Estate Manager Letter",
  "Signed Co-Resident Confirmation + ID Copy",
];

function formatWaHref(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/27${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

export function ProofOfAddressTabPanel({
  councillorName,
  municipalityName,
  municipalityId,
  wardNumber,
  suburbs,
  whatsappNumber,
  email,
  isDark,
  variant = "default",
  partyTheme = DA_THEME,
}: {
  councillorName: string;
  municipalityName: string;
  municipalityId: string;
  wardNumber: string;
  suburbs: string[];
  whatsappNumber: string | null;
  email: string | null;
  isDark: boolean;
  variant?: "default" | "ward115";
  partyTheme?: PartyTheme;
}) {
  const isW115 = variant === "ward115";
  const [fullName, setFullName] = useState("");
  const [idLastFour, setIdLastFour] = useState("");
  const [phone, setPhone] = useState("");
  const [suburb, setSuburb] = useState(suburbs[0] ?? "");
  const [streetAddress, setStreetAddress] = useState("");
  const [duration, setDuration] = useState("1–3 years");
  const [purpose, setPurpose] = useState(PURPOSES[0]!);
  const [supportingDoc, setSupportingDoc] = useState(SUPPORTING_DOCS[0]!);
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);

  const referenceCode = useMemo(() => {
    const seed = `${wardNumber}${fullName.trim()}${streetAddress.trim()}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 90000;
    }
    return `CR-POA-W${wardNumber}-${10000 + Math.abs(hash)}`;
  }, [wardNumber, fullName, streetAddress]);

  const issueDate = useMemo(
    () =>
      new Date().toLocaleDateString("en-ZA", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    [],
  );

  const resolvedSuburb = suburb.trim() || `Ward ${wardNumber}`;
  const isReady = Boolean(fullName.trim() && streetAddress.trim());

  const formattedMessage = useMemo(() => {
    const nameVal = fullName.trim() || "[Resident Full Name]";
    const addrVal = streetAddress.trim() || "[Street & Erf / Complex Address]";
    const idVal = idLastFour.trim()
      ? `SA ID / Passport ending ${idLastFour.trim()}`
      : "SA ID attached at office";
    const phoneVal = phone.trim() || "[Resident Contact Number]";
    return [
      `PROOF OF ADDRESS VERIFICATION REQUEST (${referenceCode})`,
      `Date: ${issueDate}`,
      `To: ${councillorName} — ${municipalityName}, Ward ${wardNumber}`,
      ``,
      `Resident Name: ${nameVal}`,
      `Identity Ref: ${idVal}`,
      `Contact Phone: ${phoneVal}`,
      `Residential Address: ${addrVal}, ${resolvedSuburb}`,
      `Period at Address: ${duration}`,
      `Purpose: ${purpose}`,
      `Supporting Document Available: ${supportingDoc}`,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
      ``,
      `Submitted via Ward ${wardNumber} Resident Desk.`,
    ]
      .filter(Boolean)
      .join("\n");
  }, [
    referenceCode,
    issueDate,
    councillorName,
    municipalityName,
    wardNumber,
    fullName,
    streetAddress,
    idLastFour,
    phone,
    resolvedSuburb,
    duration,
    purpose,
    supportingDoc,
    notes,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const whatsappHref = whatsappNumber
    ? `${formatWaHref(whatsappNumber)}?text=${encodeURIComponent(formattedMessage)}`
    : null;

  const mailtoHref = email
    ? `mailto:${email}?subject=${encodeURIComponent(
        `Ward ${wardNumber} Proof of Address Request — ${fullName.trim() || "Resident"} (${referenceCode})`,
      )}&body=${encodeURIComponent(formattedMessage)}`
    : null;

  const cardSurface = isW115
    ? isDark
      ? "rounded-[3px] border border-[var(--ward-sapphire)]/35 bg-[var(--ward-pager-bg)] text-[var(--ward-ivory)]"
      : "rounded-[3px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)]"
    : isDark
      ? "rounded-2xl border bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
      : "rounded-2xl border bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  const inputClass = isW115
    ? `w-full rounded-[2px] px-3 py-2.5 min-h-[44px] text-base sm:text-sm border outline-none transition ${
        isDark
          ? "bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/45 text-[var(--ward-ivory)] placeholder:text-[var(--ward-mist)]/45 focus:border-[var(--ward-sky)]"
          : "bg-[var(--ward-ivory)]/60 border-[var(--ward-border)] text-[var(--ward-navy)] placeholder:text-[var(--ward-secondary)]/55 focus:border-[var(--ward-royal)] focus:bg-white"
      }`
    : `w-full rounded-xl px-3 py-2.5 min-h-[44px] text-base sm:text-sm border outline-none transition ${
        isDark
          ? "bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500"
          : "bg-white border-ink/15 text-ink placeholder:text-ink/40 focus:border-brand"
      }`;

  const labelClass = isW115
    ? `block text-[10px] font-semibold uppercase tracking-[0.06em] mb-1.5 ${
        isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
      }`
    : `block text-[11px] font-bold uppercase tracking-wider mb-1 ${
        isDark ? "text-slate-300" : "text-ink/75"
      }`;

  const mutedText = isW115
    ? isDark
      ? "text-[var(--ward-mist)]"
      : "text-[var(--ward-secondary)]"
    : isDark
      ? "text-slate-300"
      : "text-ink/70";

  return (
    <div className="space-y-6" style={isW115 ? getPartyEditorialStyle(partyTheme) : undefined}>
      {/* Intro Process Steps */}
      <section className={`p-4 sm:p-6 ${cardSurface}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`grid size-9 place-items-center shrink-0 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 text-[var(--ward-sky)] border border-[var(--ward-sky)]/30"
                    : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-royal)] border border-[var(--ward-border)]"
                  : isDark
                    ? "rounded-xl bg-emerald-500/15 text-emerald-400"
                    : "rounded-xl bg-mint text-brand-deep"
              }`}
            >
              <FileCheck2 className="size-5" />
            </div>
            <div>
              <h3
                className={
                  isW115
                    ? "ward115-font-serif text-2xl sm:text-3xl leading-tight"
                    : "font-display text-base sm:text-lg font-extrabold leading-tight"
                }
              >
                Ward {wardNumber} Proof of Address Assistance
              </h3>
              <p className={`text-xs mt-1.5 leading-relaxed ${mutedText}`}>
                Prepare your signed Ward Residence Confirmation request for {councillorName}. Ideal
                for FICA banking, school enrolment, employers, or residents living with family or in
                informal leases without municipal bills in their name.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          {[
            {
              num: "01",
              step: "Complete Form",
              desc: "Enter your residential details & select the FICA document you will show.",
            },
            {
              num: "02",
              step: "Dispatch or Print",
              desc: "Send directly to your councillor via WhatsApp/Email or print your confirmation draft.",
            },
            {
              num: "03",
              step: "Verify & Stamp",
              desc: "Present your ID + supporting proof at the Ward Office / Councillor clinic for endorsement.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`border p-3.5 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/35 bg-[var(--ward-navy)]"
                    : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]/75"
                  : isDark
                    ? "rounded-xl border-slate-800 bg-[#0f1723]"
                    : "rounded-xl border-ink/10 bg-cream/50"
              }`}
            >
              <p
                className={`text-xs ${
                  isW115
                    ? isDark
                      ? "ward115-font-mono text-[var(--ward-sky)] font-semibold"
                      : "ward115-font-mono text-[var(--ward-royal)] font-semibold"
                    : isDark
                      ? "font-display text-emerald-400 font-extrabold"
                      : "font-display text-brand-deep font-extrabold"
                }`}
              >
                {item.num} · {item.step}
              </p>
              <p className={`text-[11px] mt-1 leading-snug ${mutedText}`}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Builder + Live Official Draft */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Request Form */}
        <section className={`p-4 sm:p-6 space-y-4 ${cardSurface}`}>
          <div
            className={`pb-3 border-b ${
              isW115
                ? isDark
                  ? "border-[var(--ward-sapphire)]/30"
                  : "border-[var(--ward-border)]"
                : "border-current/10"
            }`}
          >
            {isW115 && (
              <span
                className={`eyebrow ${
                  isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-secondary)]"
                }`}
              >
                Resident Details
              </span>
            )}
            <h4
              className={
                isW115
                  ? "ward115-font-serif text-2xl mt-1 leading-none"
                  : "font-display text-sm sm:text-base font-extrabold"
              }
            >
              Resident Verification Details
            </h4>
          </div>

          <div>
            <label htmlFor="poa-name" className={labelClass}>
              Full Name (per SA ID / Passport) *
            </label>
            <input
              id="poa-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Thabo Mokoena"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="poa-id" className={labelClass}>
                SA ID Last 4 Digits (Privacy Safe)
              </label>
              <input
                id="poa-id"
                type="text"
                maxLength={6}
                value={idLastFour}
                onChange={(e) => setIdLastFour(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))}
                placeholder="e.g. 0842"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="poa-phone" className={labelClass}>
                Mobile / WhatsApp Number
              </label>
              <input
                id="poa-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 082 555 0199"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="poa-suburb" className={labelClass}>
                Suburb / Estate in Ward {wardNumber}
              </label>
              {suburbs.length > 0 ? (
                <select
                  id="poa-suburb"
                  value={suburb}
                  onChange={(e) => setSuburb(e.target.value)}
                  className={inputClass}
                >
                  {suburbs.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="">Other area in Ward {wardNumber}</option>
                </select>
              ) : (
                <input
                  id="poa-suburb"
                  type="text"
                  value={suburb}
                  onChange={(e) => setSuburb(e.target.value)}
                  placeholder={`Suburb in Ward ${wardNumber}`}
                  className={inputClass}
                />
              )}
            </div>

            <div>
              <label htmlFor="poa-duration" className={labelClass}>
                Time at Address
              </label>
              <select
                id="poa-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className={inputClass}
              >
                <option value="Under 3 months">Under 3 months</option>
                <option value="3–12 months">3–12 months</option>
                <option value="1–3 years">1–3 years</option>
                <option value="3+ years">3+ years</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="poa-address" className={labelClass}>
              Street Number, Road &amp; Unit / Stand *
            </label>
            <input
              id="poa-address"
              type="text"
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="e.g. Unit 14, Willow Estate, 28 Cedar Road"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="poa-purpose" className={labelClass}>
                Purpose Required For
              </label>
              <select
                id="poa-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className={inputClass}
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="poa-doc" className={labelClass}>
                Proof You Will Present
              </label>
              <select
                id="poa-doc"
                value={supportingDoc}
                onChange={(e) => setSupportingDoc(e.target.value)}
                className={inputClass}
              >
                {SUPPORTING_DOCS.map((doc) => (
                  <option key={doc} value={doc}>
                    {doc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="poa-notes" className={labelClass}>
              Additional Note (Optional)
            </label>
            <textarea
              id="poa-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Requesting stamped confirmation letter for new FNB account."
              className={inputClass}
            />
          </div>
        </section>

        {/* Live Official Draft + Actions */}
        <section className={`overflow-hidden ${cardSurface}`}>
          <div
            className={`px-4 sm:px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
              isW115
                ? isDark
                  ? "border-[var(--ward-sapphire)]/30 bg-[var(--ward-navy)]"
                  : "border-[var(--ward-border)] bg-[var(--ward-ivory)]"
                : isDark
                  ? "border-slate-800 bg-[#0f1723]"
                  : "border-ink/10 bg-[#f8fafc]"
            }`}
          >
            <div className="min-w-0">
              <p
                className={
                  isW115
                    ? "ward115-font-serif text-xl leading-tight"
                    : "font-display text-xs sm:text-sm font-extrabold"
                }
              >
                Ward Residence Confirmation Draft
              </p>
              <p
                className={`text-[11px] font-mono tabular-nums ${
                  isW115
                    ? isDark
                      ? "text-[var(--ward-sky)]"
                      : "text-[var(--ward-royal)]"
                    : "opacity-75"
                }`}
              >
                {referenceCode}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
                isW115
                  ? isReady
                    ? isDark
                      ? "rounded-[2px] bg-[var(--ward-sky)] text-[var(--ward-navy)] border-[var(--ward-sky)]"
                      : "rounded-[2px] bg-[var(--ward-royal)] text-white border-[var(--ward-royal)]"
                    : isDark
                      ? "rounded-[2px] bg-[var(--ward-pager-bg)] text-[var(--ward-mist)] border-[var(--ward-sapphire)]/40"
                      : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-secondary)] border-[var(--ward-border)]"
                  : isReady
                    ? isDark
                      ? "rounded-full bg-emerald-500/20 text-emerald-300 border-transparent"
                      : "rounded-full bg-[#dcfce7] text-[#166534] border-transparent"
                    : isDark
                      ? "rounded-full bg-slate-800 text-slate-300 border-transparent"
                      : "rounded-full bg-amber-50 text-amber-800 border-transparent"
              }`}
            >
              {isReady ? "Ready to Send" : "Fill Required Fields"}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div
              className={`border p-4 text-xs space-y-3 leading-relaxed ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/35 bg-[var(--ward-navy)]"
                    : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]/75"
                  : isDark
                    ? "rounded-xl border-slate-800 bg-[#0d1117]"
                    : "rounded-xl border-ink/10 bg-cream/40"
              }`}
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${
                  isW115
                    ? isDark
                      ? "border-[var(--ward-sapphire)]/30"
                      : "border-[var(--ward-border)]"
                    : "border-current/10"
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={
                      isW115
                        ? "ward115-font-serif text-lg leading-snug break-words"
                        : "font-display font-extrabold text-sm break-words"
                    }
                  >
                    {municipalityName}
                  </p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Office of {councillorName} — Ward {wardNumber}
                  </p>
                </div>
                <span className={`text-[11px] font-mono tabular-nums shrink-0 ${mutedText}`}>
                  {issueDate}
                </span>
              </div>

              <div className="space-y-1.5 break-words">
                <p>
                  <strong>Applicant:</strong> {fullName.trim() || "— (Enter full name)"}
                  {idLastFour.trim() ? ` (ID ending ${idLastFour.trim()})` : ""}
                </p>
                <p>
                  <strong>Address:</strong>{" "}
                  {streetAddress.trim()
                    ? `${streetAddress.trim()}, ${resolvedSuburb}`
                    : `— (Enter street address)`}
                </p>
                <p>
                  <strong>Residency Duration:</strong> {duration}
                </p>
                <p>
                  <strong>Purpose:</strong> {purpose}
                </p>
                <p>
                  <strong>Supporting Proof:</strong> {supportingDoc}
                </p>
                {phone.trim() && (
                  <p>
                    <strong>Callback Number:</strong> {phone.trim()}
                  </p>
                )}
              </div>

              <div
                className={`pt-2.5 border-t text-[11px] ${
                  isW115
                    ? isDark
                      ? "border-[var(--ward-sapphire)]/30 text-[var(--ward-mist)]"
                      : "border-[var(--ward-border)] text-[var(--ward-secondary)]"
                    : "border-current/10 opacity-80"
                }`}
              >
                <p className="font-bold mb-1.5">Ward Verification Checklist:</p>
                <ul className="space-y-1">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2
                      className={`size-3.5 shrink-0 ${
                        isW115
                          ? isDark
                            ? "text-[var(--ward-sky)]"
                            : "text-[var(--ward-royal)]"
                          : "text-emerald-500"
                      }`}
                    />
                    Original South African ID / Passport
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2
                      className={`size-3.5 shrink-0 ${
                        isW115
                          ? isDark
                            ? "text-[var(--ward-sky)]"
                            : "text-[var(--ward-royal)]"
                          : "text-emerald-500"
                      }`}
                    />
                    {supportingDoc}
                  </li>
                </ul>
              </div>
            </div>

            {/* Dispatch Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white transition text-center active:scale-[0.98] ${
                    isW115
                      ? "rounded-[2px] bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)]"
                      : "rounded-xl bg-[#16a34a] hover:bg-[#15803d] font-display font-extrabold"
                  }`}
                >
                  <MessageSquare className="size-4 shrink-0" />
                  Send via WhatsApp
                </a>
              )}

              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white transition text-center active:scale-[0.98] ${
                    isW115
                      ? "rounded-[2px] bg-[var(--ward-navy)] hover:bg-[var(--ward-sapphire)]"
                      : "rounded-xl bg-[#0284c7] hover:bg-[#0369a1] font-display font-extrabold"
                  }`}
                >
                  <Mail className="size-4 shrink-0" />
                  Email Councillor
                </a>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold border transition cursor-pointer active:scale-[0.98] ${
                  isW115
                    ? isDark
                      ? "rounded-[2px] bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/45 text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25"
                      : "rounded-[2px] bg-white border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)]"
                    : isDark
                      ? "rounded-xl bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 font-display font-bold"
                      : "rounded-xl bg-white border-ink/15 text-ink hover:bg-cream font-display font-bold"
                }`}
              >
                {copied ? (
                  <Check
                    className={`size-4 ${isW115 ? "text-[var(--ward-royal)]" : "text-emerald-500"}`}
                  />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? "Copied Request" : "Copy Request Text"}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold border transition cursor-pointer active:scale-[0.98] ${
                  isW115
                    ? isDark
                      ? "rounded-[2px] bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/45 text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25"
                      : "rounded-[2px] bg-white border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)]"
                    : isDark
                      ? "rounded-xl bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 font-display font-bold"
                      : "rounded-xl bg-white border-ink/15 text-ink hover:bg-cream font-display font-bold"
                }`}
              >
                <Printer className="size-4" />
                Print / Save PDF
              </button>
            </div>

            {!whatsappHref && !mailtoHref && (
              <div
                className={`border p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  isW115
                    ? isDark
                      ? "rounded-[2px] border-[var(--ward-sapphire)]/35 bg-[var(--ward-navy)] text-[var(--ward-mist)]"
                      : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)] text-[var(--ward-secondary)]"
                    : isDark
                      ? "rounded-xl border-slate-800 bg-slate-900/70 text-slate-300"
                      : "rounded-xl border-ink/10 bg-cream/60 text-ink/75"
                }`}
              >
                <span>
                  This councillor hasn't linked direct WhatsApp/Email yet — print or copy your
                  request for the regional ward office.
                </span>
                <Link
                  to="/councillor/dashboard"
                  search={{ ward: wardNumber, municipality: municipalityId }}
                  className={`inline-flex items-center gap-1 font-bold whitespace-nowrap ${
                    isW115
                      ? isDark
                        ? "text-[var(--ward-sky)]"
                        : "text-[var(--ward-royal)]"
                      : isDark
                        ? "text-emerald-400"
                        : "text-brand-deep"
                  }`}
                >
                  <ShieldCheck className="size-3.5" />
                  Councillor Sign In
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
