# Deployment Guide

## Mandatory Wallet Constraint

For this workspace, **all contract deployments must use wallets from**:

```text
D:\weels\wallet
```

**Rules:**
- Use only keystore/password pairs inside `D:\weels\wallet`.
- Do **not** touch, copy, import, or use any wallet outside that folder.
- Do **not** expose keystore contents, passwords, or private keys in logs, commits, or chat.

Available wallet names are determined by `*-keystore.json` files in that folder. Select an appropriate wallet from that folder only.

## Recommended Deployment Method (Script)

Use the deployment script already present in the wallet folder. It decrypts the local keystore in-place, deploys through the GenLayer Python SDK, and avoids interactive CLI password prompts.

### Dry Run

```bash
python D:\weels\wallet\deploy.py --contract D:\Genlayer-project\weels\Proof-of-Compute-Marketplaces\contracts\attestify_compute.py --network studionet --wallet <wallet-name-from-wallet-folder> --dry-run
```

### Deploy

```bash
python D:\weels\wallet\deploy.py --contract D:\Genlayer-project\weels\Proof-of-Compute-Marketplaces\contracts\attestify_compute.py --network studionet --wallet <wallet-name-from-wallet-folder>
```

Replace `<wallet-name-from-wallet-folder>` with a wallet name that exists in `D:\weels\wallet`.

## Pre-Deployment Checks

1. **Lint the contract** (if `genvm-lint` is installed):
   ```bash
   genvm-lint check contracts/attestify_compute.py
   ```
2. **Confirm runner dependency** is pinned in the contract header. Do not use `py-genlayer:test`, `py-genlayer:latest`, or unversioned runners.
3. **Review wallet balance/funding** for the selected network. StudioNet may be gasless; testnets may require faucet funding.
4. **Run dry-run** before sending a real deployment transaction.

## Post-Deployment Checks

After deployment, capture the transaction hash and contract address from `deploy.py` output.

Check the receipt and execution result:

```bash
genlayer receipt <txHash> --stdout --stderr
```

Important: `ACCEPTED`/`FINALIZED` does not guarantee successful contract execution. Always inspect execution output before assuming deployment succeeded.

Inspect deployed contract:

```bash
genlayer schema <contract-address>
genlayer code <contract-address>
```

## Network Notes

- **Studionet**: convenient for testing; gasless; rate-limited.
- **Testnet Bradbury**: closer to public testnet behavior; may require funded wallet.
- **Localnet/Studio**: useful for rapid iteration and debugging.

Use `genlayer network set <network>` for normal CLI workflows. Avoid `--rpc` for built-in networks unless you have a specific reason.

## Security Notes

- Never commit keystores, `.password` files, private keys, or secrets.
- Never copy wallet files outside `D:\weels\wallet`.
- Treat evidence URLs and fetched web content as untrusted input.
- Validate deployed address and receipt before announcing or integrating a deployment.
