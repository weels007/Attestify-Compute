import { useCallback, useState } from "react";
import { useAccount } from "wagmi";
import { writeContractMethod, type WriteMethod, type WriteResult } from "./genlayer";

export function useGenLayerWrite() {
  const { address, connector, isConnected } = useAccount();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WriteResult | null>(null);

  const write = useCallback(
    async (functionName: WriteMethod, args: any[], value?: bigint) => {
      setError(null);
      setResult(null);
      if (!isConnected || !address) {
        const msg = "Connect an EVM wallet first.";
        setError(msg);
        throw new Error(msg);
      }
      setPending(true);
      try {
        const provider = (await connector?.getProvider?.()) ?? (window as any).ethereum;
        if (!provider) throw new Error("No EVM wallet provider found.");
        const res = await writeContractMethod({
          account: address as `0x${string}`,
          provider,
          functionName,
          args,
          value,
        });
        setResult(res);
        if (!res.success) {
          const msg = `Transaction finalized but not successful: ${res.statusName ?? ""} ${res.executionResultName ?? ""}`.trim();
          setError(msg);
        }
        return res;
      } catch (e: any) {
        const msg = e?.shortMessage || e?.message || String(e);
        setError(msg);
        throw e;
      } finally {
        setPending(false);
      }
    },
    [address, connector, isConnected]
  );

  return { write, pending, error, result, isConnected, address };
}
