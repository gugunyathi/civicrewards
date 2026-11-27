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
}: {
  councillorName: string;
  municipalityName: string;
  municipalityId: string;
  wardNumber: string;
  suburbs: string[];
  whatsappNumber: string | null;
  email: string | null;
  isDark: boolean;
}) {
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
      `Submitted via CivicRewards Resident Desk.`,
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

  const cardSurface = isDark
    ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
    : "bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  const inputClass = `w-full rounded-xl px-3 py-2 text-xs sm:text-sm border outline-none transition ${
    isDark
      ? "bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500"
      : "bg-white border-ink/15 text-ink placeholder:text-ink/40 focus:border-brand"
  }`;

  const labelClass = `block text-[11px] font-bold uppercase tracking-wider mb-1 ${
    isDark ? "text-slate-300" : "text-ink/75"
  }`;

  return (
    <div className="space-y-5">
      {/* Intro Process Steps */}
      <section className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`grid size-9 place-items-center rounded-xl shrink-0 ${
                isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-mint text-brand-deep"
              }`}
            >
              <FileCheck2 className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                Ward {wardNumber} Proof of Address Assistance
              </h3>
              <p
                className={`text-xs mt-1 leading-relaxed ${isDark ? "text-slate-300" : "text-ink/70"}`}
              >
                Prepare your signed Ward Residence Confirmation request for {councillorName}. Ideal
                for FICA banking, school enrolment, employers, or residents living with family or in
                informal leases without municipal bills in their name.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
          {[
            {
              step: "1. Complete Form",
              desc: "Enter your residential details & select the FICA document you will show.",
            },
            {
              step: "2. Dispatch or Print",
              desc: "Send directly to your councillor via WhatsApp/Email or print your confirmation draft.",
            },
            {
              step: "3. Verify & Stamp",
              desc: "Present your ID + supporting proof at the Ward Office / Councillor clinic for endorsement.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`rounded-xl border p-3 ${
                isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-cream/50"
              }`}
            >
              <p
                className={`font-display text-xs font-extrabold ${
                  isDark ? "text-emerald-400" : "text-brand-deep"
                }`}
              >
                {item.step}
              </p>
              <p
                className={`text-[11px] mt-0.5 leading-snug ${isDark ? "text-slate-400" : "text-ink/70"}`}
              >
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Builder + Live Official Draft */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Request Form */}
        <section className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${cardSurface}`}>
          <h4 className="font-display text-sm sm:text-base font-extrabold">
            Resident Verification Details
          </h4>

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
        <section className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div
            className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
              isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-[#f8fafc]"
            }`}
          >
            <div className="min-w-0">
              <p className="font-display text-xs sm:text-sm font-extrabold">
                Ward Residence Confirmation Draft
              </p>
              <p className="text-[11px] font-mono tabular-nums opacity-75">{referenceCode}</p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                isReady
                  ? isDark
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-[#dcfce7] text-[#166534]"
                  : isDark
                    ? "bg-slate-800 text-slate-300"
                    : "bg-amber-50 text-amber-800"
              }`}
            >
              {isReady ? "Ready to Send" : "Fill Required Fields"}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div
              className={`rounded-xl border p-4 text-xs space-y-2.5 leading-relaxed ${
                isDark ? "border-slate-800 bg-[#0d1117]" : "border-ink/10 bg-cream/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 border-current/10">
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-sm break-words">
                    {municipalityName}
                  </p>
                  <p className="text-[11px] opacity-75">
                    Office of {councillorName} — Ward {wardNumber}
                  </p>
                </div>
                <span className="text-[11px] font-semibold tabular-nums opacity-75 shrink-0">
                  {issueDate}
                </span>
              </div>

              <div className="space-y-1 break-words">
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

              <div className="pt-2 border-t border-current/10 text-[11px] opacity-80">
                <p className="font-bold mb-1">Ward Verification Checklist:</p>
                <ul className="space-y-1">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                    Original South African ID / Passport
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] px-3.5 py-2.5 font-display text-xs font-extrabold text-white transition text-center"
                >
                  <MessageSquare className="size-4 shrink-0" />
                  Send via WhatsApp
                </a>
              )}

              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] px-3.5 py-2.5 font-display text-xs font-extrabold text-white transition text-center"
                >
                  <Mail className="size-4 shrink-0" />
                  Email Councillor
                </a>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 font-display text-xs font-bold border transition cursor-pointer ${
                  isDark
                    ? "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                    : "bg-white border-ink/15 text-ink hover:bg-cream"
                }`}
              >
                {copied ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? "Copied Request" : "Copy Request Text"}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 font-display text-xs font-bold border transition cursor-pointer ${
                  isDark
                    ? "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                    : "bg-white border-ink/15 text-ink hover:bg-cream"
                }`}
              >
                <Printer className="size-4" />
                Print / Save PDF
              </button>
            </div>

            {!whatsappHref && !mailtoHref && (
              <div
                className={`rounded-xl border p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  isDark
                    ? "border-slate-800 bg-slate-900/70 text-slate-300"
                    : "border-ink/10 bg-cream/60 text-ink/75"
                }`}
              >
                <span>
                  This councillor hasn't linked direct WhatsApp/Email yet — print or copy your
                  request for the regional ward office.
                </span>
                <Link
                  to="/councillor/dashboard"
                  search={{ ward: wardNumber, municipality: municipalityId }}
                  className={`inline-flex items-center gap-1 font-display font-bold whitespace-nowrap ${
                    isDark ? "text-emerald-400" : "text-brand-deep"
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
