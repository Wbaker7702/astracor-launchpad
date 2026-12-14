import assert from "node:assert/strict";
import test from "node:test";
import { network } from "hardhat";

test("factory creates a funded USDC sale and buyer can claim", async () => {
  const { ethers } = await network.connect();
  const [owner, treasury, buyer] = await ethers.getSigners();

  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("Mock USDC", "USDC", 6);
  await usdc.waitForDeployment();

  const Astracor = await ethers.getContractFactory("Astracor");
  const token = await Astracor.deploy(owner.address, "Astracor", "ASTR", 18);
  await token.waitForDeployment();

  const Factory = await ethers.getContractFactory("LaunchpadFactory");
  const factory = await Factory.deploy(
    owner.address,
    await usdc.getAddress(),
    6,
    treasury.address,
    200
  );
  await factory.waitForDeployment();

  const now = (await ethers.provider.getBlock("latest")).timestamp;
  const startTime = now + 10;
  const endTime = startTime + 100;
  const priceUSDCPerToken = 2_000_000n;
  const capTokensHuman = 100n;

  const tx = await factory.createSale(
    await token.getAddress(),
    18,
    priceUSDCPerToken,
    capTokensHuman,
    startTime,
    endTime
  );
  const receipt = await tx.wait();

  let saleAddress;
  for (const log of receipt.logs) {
    try {
      const event = factory.interface.parseLog(log);
      if (event?.name === "SaleCreated") {
        saleAddress = event.args.sale;
      }
    } catch {}
  }
  assert.ok(saleAddress, "SaleCreated event should provide the sale address");

  const sale = await ethers.getContractAt("LaunchpadSale", saleAddress);
  const tokenAmount = ethers.parseUnits("100", 18);
  await (await token.mint(owner.address, tokenAmount)).wait();
  await (await token.transfer(saleAddress, tokenAmount)).wait();

  await ethers.provider.send("evm_increaseTime", [10]);
  await ethers.provider.send("evm_mine");

  await (await usdc.mint(buyer.address, 2_000_000n)).wait();
  await (await usdc.connect(buyer).approve(saleAddress, 2_000_000n)).wait();
  await (await sale.connect(buyer).buy(2_000_000n)).wait();

  assert.equal((await sale.totalSoldBase()).toString(), ethers.parseUnits("1", 18).toString());
  assert.equal(await sale.purchasedBase(buyer.address), ethers.parseUnits("1", 18));
  assert.equal(await usdc.balanceOf(treasury.address), 40_000n);

  await ethers.provider.send("evm_increaseTime", [100]);
  await ethers.provider.send("evm_mine");

  await (await sale.connect(buyer).claim()).wait();
  assert.equal(await token.balanceOf(buyer.address), ethers.parseUnits("1", 18));
  await assert.rejects(
    sale.connect(buyer).claim(),
    (error) => error.message.includes("AlreadyClaimed")
  );
});
