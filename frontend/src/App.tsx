import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "roll", type: "function", stateMutability: "payable", inputs: [{ name: "prediction", type: "uint8" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "getRoll", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "player", type: "address" }, { name: "prediction", type: "uint8" }, { name: "result", type: "uint8" }, { name: "won", type: "bool" }, { name: "amount", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "houseBalance", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalWon", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalLost", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalRolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fb7185";
const DICE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export default function App() {
  const { address } = useAccount();
  const [prediction, setPrediction] = useState(1);
  const [bet, setBet] = useState("0.001");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [lastRollId, setLastRollId] = useState<bigint | undefined>();
  const [rolling, setRolling] = useState(false);
  const [displayDice, setDisplayDice] = useState(1);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRolls" });
  const { data: house } = useReadContract({ address: ADDR, abi: ABI, functionName: "houseBalance" });
  const { data: myWon } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalWon", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myLost } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalLost", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: lastRoll } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRoll", args: lastRollId !== undefined ? [lastRollId] : undefined, query: { enabled: lastRollId !== undefined } });

  useEffect(() => {
    if (isSuccess) {
      refetch();
      setRolling(false);
      if (total !== undefined) setLastRollId(BigInt(Number(total)) - BigInt(1));
      setTxHash(undefined);
    }
  }, [isSuccess]);

  useEffect(() => {
    if (rolling) {
      const interval = setInterval(() => setDisplayDice(Math.floor(Math.random() * 6) + 1), 100);
      return () => clearInterval(interval);
    }
  }, [rolling]);

  const r = lastRoll as any;

  const doRoll = () => {
    setRolling(true);
    setLastRollId(undefined);
    writeContract({ address: ADDR, abi: ABI, functionName: "roll", args: [prediction as any], value: parseEther(bet) }, { onSuccess: h => setTxHash(h) });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 500, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🎲 DiceRoll</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} rolls • House: {formatUSDC(house as bigint ?? BigInt(0))} USDC</div>
          </div>
          <ConnectButton />
        </div>

        {address && (
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#4ade80" }}>+{formatUSDC(myWon as bigint ?? BigInt(0))}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Won</div>
            </div>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#ef4444" }}>-{formatUSDC(myLost as bigint ?? BigInt(0))}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Lost</div>
            </div>
          </div>
        )}

        <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, textAlign: "center", marginBottom: 16 }}>
          {/* Dice display */}
          <div style={{ fontSize: 100, marginBottom: 16, transition: "transform 0.1s", display: "inline-block" }}>
            {r && !rolling ? DICE_FACES[r.result] : rolling ? DICE_FACES[displayDice] : "🎲"}
          </div>

          {r && !rolling && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: r.won ? "#4ade80" : "#ef4444", marginBottom: 4 }}>
                {r.won ? `🎉 +${formatUSDC(r.amount * BigInt(5))} USDC!` : `💸 -${formatUSDC(r.amount)} USDC`}
              </div>
              <div style={{ fontSize: 13, color: "#94a3b8" }}>
                Predicted {r.prediction} • Rolled {r.result}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Predict the dice (1x → win 5x):</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16 }}>
              {[1,2,3,4,5,6].map(n => (
                <button key={n} onClick={() => setPrediction(n)} style={{ width: 44, height: 44, fontSize: 24, background: prediction === n ? ACCENT : "#0f172a", color: prediction === n ? "#fff" : "#64748b", border: `2px solid ${prediction === n ? ACCENT : "#334155"}`, borderRadius: 8, cursor: "pointer" }}>
                  {DICE_FACES[n]}
                </button>
              ))}
            </div>
            <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Bet (USDC)</div>
            <input value={bet} onChange={e => setBet(e.target.value)} type="number" step="0.001" style={{ width: 130, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 14, textAlign: "center" }} />
          </div>

          {!address ? (
            <div style={{ color: "#64748b" }}>Connect wallet to play</div>
          ) : (
            <button onClick={doRoll} disabled={isPending || rolling} style={{ padding: "14px 40px", background: ACCENT, color: "#fff", border: "none", borderRadius: 12, cursor: (isPending || rolling) ? "not-allowed" : "pointer", fontWeight: 700, fontSize: 18 }}>
              {rolling ? "Rolling..." : `🎲 Roll!`}
            </button>
          )}
        </div>

        <div style={{ background: "#1e293b", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#64748b", textAlign: "center" }}>
          1/6 chance • Win 5x your bet • Max bet = house balance / 5
        </div>
      </div>
    </div>
  );
}
