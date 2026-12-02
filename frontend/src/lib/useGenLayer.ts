import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "wagmi";
import {
  writeContractMethod,
  type TxPhase,
  type WriteMethod,
  type WriteResult,
} from "./genlayer";

export type WriteState = TxPhase | "idle";

export function useGenLayerWrite() {
  const { address, connector, isConnected } = useAccount();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WriteResult | null>(null);
  const [phase, setPhase] = useState<WriteState>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef<number | null>(null);

  // Ticks only while a write is in flight, so "waiting for consensus" shows real elapsed time.
  useEffect(() => {
    if (!pending) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - (startedAt.current ?? Date.now()));
    }, 500);
    return () => window.clearInterval(id);
  }, [pending]);

  const write = useCallback(
    async (functionName: WriteMethod, args: any[], value?: bigint) => {
      setError(null);
      setResult(null);
      if (!isConnected || !address) {
        const msg = "Connect an EVM wallet first.";
        setError(msg);
        throw new Error(msg);
      }
      startedAt.current = Date.now();
      setElapsedMs(0);
      setPending(true);
      setPhase("preparing");
      try {
        const provider = (await connector?.getProvider?.()) ?? (window as any).ethereum;
        if (!provider) throw new Error("No EVM wallet provider found.");
        const res = await writeContractMethod(
          {
            account: address as `0x${string}`,
            provider,
            functionName,
            args,
            value,
          },
          { onPhase: setPhase }
        );
        setResult(res);
        if (!res.success) {
          const msg = `Transaction finalized but not successful: ${res.statusName ?? ""} ${
            res.executionResultName ?? ""
          }`.trim();
          setError(msg);
        }
        return res;
      } catch (e: any) {
        const msg = e?.shortMessage || e?.message || String(e);
        setError(msg);
        throw e;
      } finally {
        setPending(false);
        setPhase("idle");
      }
    },
    [address, connector, isConnected]
  );

  return { write, pending, error, result, isConnected, address, phase, elapsedMs };
}
