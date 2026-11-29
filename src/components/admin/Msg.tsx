export type MsgState = { ok: boolean; text: string } | null;
export default function Msg({ msg }: { msg: MsgState }) {
  if (!msg) return null;
  return <p role="status" className={`rounded-xl p-3 font-semibold ${msg.ok ? "bg-grass/15 text-royal" : "bg-cherry/10 text-cherry"}`}>{msg.text}</p>;
}
