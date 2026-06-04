import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "send", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "subject", type: "string" }, { name: "body", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "id", type: "uint256" }, { name: "from", type: "address" }, { name: "to", type: "address" }, { name: "subject", type: "string" }, { name: "body", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getInbox", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#3b82f6";
const ZERO = "0x0000000000000000000000000000000000000000" as const;

export default function App() {
  const { isConnected, address } = useAccount();
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data: feed, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)], query: { refetchInterval: 10000 } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: inboxIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getInbox", args: [address!], query: { enabled: !!address } });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setSubject(""); setBody(""); setTo(""); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const letters = (feed as any[]) ?? [];

  return (
    <div className="min-h-screen bg-[#080b14]">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-100px] left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-[120px]" style={{ background: `${AC}12` }} />
      </div>
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💌</span>
          <span className="font-bold text-white text-lg">Open<span style={{ color: AC }}>Letter</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Robinhood Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>

      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">💌</div>
          <h1 className="text-4xl font-black text-white mb-3">Open <span style={{ color: AC }}>Letters</span></h1>
          <p className="text-slate-400 text-sm">Write public letters to any wallet — or to everyone. Permanent on Arc.</p>
          <div className="mt-4 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700">
            <span className="text-slate-400 text-sm">{total?.toString() ?? "0"} letters sent · {inboxIds ? (inboxIds as bigint[]).length : 0} in your inbox</span>
          </div>
        </div>

        {!isConnected ? (
          <div className="text-center py-8 text-slate-500">Connect wallet to write a letter</div>
        ) : (
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
            <h2 className="font-bold text-white mb-4">✍️ Write a Letter</h2>
            <div className="space-y-3 mb-4">
              <div>
                <input value={to} onChange={e => setTo(e.target.value)} placeholder="To: 0x... (leave blank for open letter to everyone)"
                  className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none font-mono" />
                {!to && <p className="text-xs text-slate-500 mt-1 ml-1">📢 This will be an open letter visible to everyone</p>}
              </div>
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
              <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Your letter..." rows={5}
                className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm outline-none resize-none" />
            </div>
            {done ? (
              <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>💌 Letter sent!</div>
            ) : (
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "send", args: [(!to || to.length !== 42 ? ZERO : to as `0x${string}`), subject, body] })}
                disabled={isLoading || !subject || !body}
                className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 transition-all" style={{ background: AC }}>
                {isLoading ? (isPending ? "Confirm..." : "Sending...") : "💌 Send Letter"}
              </button>
            )}
            {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
          </div>
        )}

        <h2 className="text-lg font-bold text-white mb-4">Recent Letters</h2>
        <div className="space-y-2">
          {letters.map((l: any, i: number) => (
            <div key={i} className="bg-slate-900/60 border border-white/8 rounded-2xl overflow-hidden">
              <button onClick={() => setExpanded(expanded === i ? null : i)} className="w-full px-4 py-3 flex items-start gap-3 text-left">
                <span className="text-lg mt-0.5">{l.to === ZERO ? "📢" : "💌"}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-white font-semibold text-sm truncate">{l.subject}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    From {shortAddr(l.from)} → {l.to === ZERO ? "Everyone" : shortAddr(l.to)} · {formatDistanceToNow(Number(l.timestamp))}
                  </p>
                </div>
              </button>
              {expanded === i && <div className="px-4 pb-4 border-t border-white/5 pt-3"><p className="text-slate-300 text-sm whitespace-pre-wrap">{l.body}</p></div>}
            </div>
          ))}
          {letters.length === 0 && <div className="text-center py-8 text-slate-500">No letters yet — write the first one!</div>}
        </div>

        <footer className="mt-10 text-center text-xs text-slate-600">
          <p>OpenLetter · <a href={`https://explorer.testnet.chain.robinhood.com/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p>
        </footer>
      </main>
    </div>
  );
}
