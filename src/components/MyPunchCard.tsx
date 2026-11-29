"use client";
import { useEffect, useState } from "react";
import { normalizeIlPhone, isValidIlMobile } from "@/lib/phone";
import { browserClient } from "@/lib/supabase/browser";
import PunchCardView, { type CardView } from "./PunchCardView";

const DEMO: CardView = { id: "demo", code: "DEMO12", type_name: "כרטיסייה 10 כניסות", total: 10, remaining: 7, expires_at: "2027-05-31" };

export default function MyPunchCard({ demo }: { demo: boolean }) {
  const [step, setStep] = useState<"loading" | "phone" | "code" | "cards">(demo ? "cards" : "loading");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<CardView[]>(demo ? [DEMO] : []);

  async function loadCards() {
    const { data, error } = await browserClient()
      .from("punch_cards")
      .select("id, code, type_name, total, remaining, expires_at")
      .order("created_at", { ascending: false });
    if (error) setError("לא הצלחנו לטעון את הכרטיסייה");
    setCards(data ?? []);
    setStep("cards");
  }

  useEffect(() => {
    if (demo) return;
    browserClient().auth.getSession().then(({ data }) => (data.session ? loadCards() : setStep("phone")));
  }, [demo]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isValidIlMobile(phone)) return setError("נא להזין מספר נייד תקין");
    setBusy(true);
    const { error } = await browserClient().auth.signInWithOtp({ phone: "+" + normalizeIlPhone(phone) });
    setBusy(false);
    if (error) return setError("לא הצלחנו לשלוח קוד. נסו שוב בעוד דקה.");
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await browserClient().auth.verifyOtp({ phone: "+" + normalizeIlPhone(phone), token: code.trim(), type: "sms" });
    setBusy(false);
    if (error) return setError("הקוד שגוי או שפג תוקפו");
    loadCards();
  }

  async function logout() {
    await browserClient().auth.signOut();
    setCards([]);
    setCode("");
    setStep("phone");
  }

  const box = "rounded-[var(--radius-blob)] bg-white p-6 shadow-lg";
  if (step === "loading") return <div className={box}>טוען...</div>;

  if (step === "phone")
    return (
      <form onSubmit={sendCode} className={`${box} space-y-4`}>
        <label className="label" htmlFor="pc-phone">מספר הנייד שנרשם בקופה</label>
        <input id="pc-phone" type="tel" inputMode="tel" dir="ltr" className="field text-right" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
        {error && <p role="alert" className="font-semibold text-cherry">{error}</p>}
        <button disabled={busy} className="btn w-full bg-grass text-white">{busy ? "שולח..." : "שלחו לי קוד ב־SMS"}</button>
      </form>
    );

  if (step === "code")
    return (
      <form onSubmit={verify} className={`${box} space-y-4`}>
        <label className="label" htmlFor="pc-code">הקוד שקיבלתם ב־SMS</label>
        <input id="pc-code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" className="field text-center text-2xl tracking-[0.4em]" value={code} onChange={(e) => setCode(e.target.value)} />
        {error && <p role="alert" className="font-semibold text-cherry">{error}</p>}
        <button disabled={busy} className="btn w-full bg-grass text-white">{busy ? "בודק..." : "כניסה"}</button>
        <button type="button" className="w-full text-sm underline" onClick={() => setStep("phone")}>החלפת מספר</button>
      </form>
    );

  return (
    <div className="space-y-5">
      {demo && <p className="rounded-2xl bg-sun/40 p-3 text-center text-sm font-semibold">תצוגה לדוגמה – אחרי חיבור מסד הנתונים הלקוחות ייכנסו עם קוד SMS</p>}
      {cards.length === 0 && <div className={box}>לא נמצאה כרטיסייה למספר הזה. אפשר לרכוש בקופה.</div>}
      {cards.map((c) => <PunchCardView key={c.id} card={c} />)}
      {error && <p role="alert" className="text-center font-semibold text-cherry">{error}</p>}
      {!demo && <button onClick={logout} className="mx-auto block text-sm underline">יציאה</button>}
    </div>
  );
}
