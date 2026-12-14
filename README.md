# astracor-launchpad - Token Launchpad (MVP)

**What this is:** a testnet-first scaffold for creating an ERC-20 and a fixed-price USDC sale.

## Safety
- Do NOT deploy this to mainnet without a professional audit.
- This MVP uses a fixed USDC price and has a simple claim period.
- Buyers receive tokens only after the configured sale end time.

## Quickstart
```bash
npm install
cp .env.example .env
# edit .env for your Sepolia RPC + private key
npx hardhat compile
npx hardhat run scripts/deploy.ts --network sepolia
```

## Contracts
- `contracts/Astracor.sol` - owner-mint ERC20
- `contracts/LaunchpadSale.sol` - fixed-price USDC-to-token sale
- `contracts/LaunchpadFactory.sol` - deployer for sale contracts

## Deployment params
`deployment.json` contains parameters for `scripts/deploy.ts`.

## Factory workflow

Deploy the factory once:

```bash
npx hardhat run scripts/deployFactory.ts --network sepolia
```

Add the deployed address to a launch JSON, then create and fund a sale:

```bash
npx hardhat run cli/launchpad.ts --network sepolia -- create launches/usdc-launch.json
npx hardhat run cli/launchpad.ts --network sepolia -- fund launches/usdc-launch.json
```
