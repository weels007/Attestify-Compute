import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { defineChain } from "viem";

export const studionetChain = defineChain({
  id: 61999,
  name: "GenLayer Studionet",
  nativeCurrency: { name: "GEN", symbol: "GEN", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://studio.genlayer.com/api"] },
  },
  blockExplorers: {
    default: { name: "GenLayer Explorer", url: "https://explorer-studio.genlayer.com" },
  },
});

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim();
const hasValidProjectId = !!projectId && projectId !== "YOUR_WALLETCONNECT_PROJECT_ID";

export const wagmiConfig = hasValidProjectId
  ? getDefaultConfig({
      appName: "Attestify Compute",
      projectId: projectId!,
      chains: [studionetChain],
      ssr: false,
    })
  : createConfig({
      connectors: [injected()],
      chains: [studionetChain],
      transports: {
        [studionetChain.id]: http("https://studio.genlayer.com/api"),
      },
      ssr: false,
    });

export const walletConnectConfigured = hasValidProjectId;
