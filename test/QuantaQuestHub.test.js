const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Quanta Quest Hub", function () {
  let owner, alice, bob, registry, checkIn;

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();
    registry = await (await ethers.getContractFactory("QuestRegistry")).deploy();
    checkIn = await (await ethers.getContractFactory("DailyCheckIn")).deploy(
      await registry.getAddress()
    );
    await registry.setAwarder(await checkIn.getAddress(), true);
  });

  it("creates quests and pays points once per wallet", async function () {
    await registry.createQuest("First steps on QMS", "Add QMS Testnet", "onchain", 50);
    expect(await registry.questCount()).to.equal(1n);

    await registry.connect(alice).completeQuest(0);
    expect(await registry.pointsOf(alice.address)).to.equal(50n);
    await expect(registry.connect(alice).completeQuest(0)).to.be.revertedWith(
      "QuestRegistry: already completed"
    );
  });

  it("rejects awards from non-awarders", async function () {
    await expect(
      registry.connect(alice).award(alice.address, 100, "cheat")
    ).to.be.revertedWith("QuestRegistry: not awarder");
  });

  it("daily check-in builds a streak and shares the leaderboard", async function () {
    await checkIn.connect(alice).checkIn();
    expect(await checkIn.streakOf(alice.address)).to.equal(1n);
    // 10 base + 1 streak day * 2 bonus
    expect(await registry.pointsOf(alice.address)).to.equal(12n);
    await expect(checkIn.connect(alice).checkIn()).to.be.revertedWith(
      "DailyCheckIn: already checked in today"
    );

    // Next UTC day: streak grows, bonus grows.
    await ethers.provider.send("evm_increaseTime", [24 * 60 * 60]);
    await ethers.provider.send("evm_mine", []);
    await checkIn.connect(alice).checkIn();
    expect(await checkIn.streakOf(alice.address)).to.equal(2n);
    expect(await registry.pointsOf(alice.address)).to.equal(12n + 14n);

    // Missing a day resets the streak to 1.
    await ethers.provider.send("evm_increaseTime", [2 * 24 * 60 * 60]);
    await ethers.provider.send("evm_mine", []);
    await checkIn.connect(alice).checkIn();
    expect(await checkIn.streakOf(alice.address)).to.equal(1n);
  });

  it("ranks the leaderboard by points", async function () {
    await registry.createQuest("Quest A", "", "community", 30);
    await registry.createQuest("Quest B", "", "builder", 80);
    await registry.connect(alice).completeQuest(0);
    await registry.connect(bob).completeQuest(1);
    await checkIn.connect(alice).checkIn(); // alice: 30 + 12 = 42

    const [ranked, scores] = await registry.getLeaderboard(10);
    expect(ranked[0]).to.equal(bob.address);
    expect(scores[0]).to.equal(80n);
    expect(ranked[1]).to.equal(alice.address);
    expect(scores[1]).to.equal(42n);
  });
});
