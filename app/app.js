"use strict";
/* Quanta Quest Hub demo.
   Network details verified from https://docs.qms.finance/onboarding/
   - QMS Testnet, chain ID 19480 (0x4c18), RPC https://rpc.testnet.qms.finance
   - Explorer https://testnet.qmsscan.io, symbol QMS
   Two modes:
   - Demo mode (no contract addresses in config.js): points/streak simulated
     locally and clearly labelled; chain status + wallet balance are real.
   - Onchain mode: reads/writes QuestRegistry + DailyCheckIn via ethers. */

const QMS = {
  chainId: 19480,
  chainIdHex: "0x4c18",
  chainName: "QMS Testnet",
  rpcUrl: "https://rpc.testnet.qms.finance",
  explorerUrl: "https://testnet.qmsscan.io",
  symbol: "QMS",
};

const REGISTRY_ABI = [
  "function questCount() view returns (uint256)",
  "function getQuests(uint256 offset, uint256 limit) view returns (tuple(string title,string description,string category,uint256 points,address creator,bool active,uint256 completions)[])",
  "function completeQuest(uint256 questId)",
  "function hasCompleted(uint256 questId, address user) view returns (bool)",
  "function pointsOf(address user) view returns (uint256)",
  "function getLeaderboard(uint256 limit) view returns (address[] ranked, uint256[] scores)",
];
const CHECKIN_ABI = [
  "function checkIn() returns (uint256 streak, uint256 pointsEarned)",
  "function canCheckIn(address user) view returns (bool)",
  "function streakOf(address user) view returns (uint256)",
  "function previewPoints(address user) view returns (uint256)",
];

const SAMPLE_QUESTS = [
  { title: "First steps on QMS", description: "Add QMS Testnet (chain 19480) to your wallet and claim faucet QMS.", category: "onchain", points: 50, completions: 1284 },
  { title: "Daily GM streak", description: "Check in 3 days in a row on Quanta Quest Hub.", category: "community", points: 100, completions: 862 },
  { title: "Explore QMSScan", description: "Open a finalized block on the QMS explorer and share what finality means.", category: "community", points: 40, completions: 517 },
  { title: "Try a QMS dApp", description: "Make one transaction in any QMS Testnet 2 ecosystem app.", category: "onchain", points: 120, completions: 439 },
  { title: "Builder feedback", description: "Ship feedback or a bug report for a Cohort II project in Discord.", category: "builder", points: 200, completions: 96 },
];
const DEMO_LEADERBOARD = [
  ["0x7f3a…9c21", 1840], ["0x41bd…02e8", 1625], ["0x9e07…d4a6", 1490],
  ["0x2c58…77f1", 1215], ["0xb613…3a90", 980],
];

const cfg = window.QQH_CONFIG || {};
const ONCHAIN = Boolean(cfg.questRegistry && cfg.dailyCheckIn);
const $ = (id) => document.getElementById(id);
const short = (a) => (a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

let account = null;
let quests = SAMPLE_QUESTS.map((q, i) => ({ ...q, id: i, done: false }));
let filter = "all";

// ---- demo state (localStorage) ----
const demoKey = "qqh-demo-v1";
let demo = JSON.parse(localStorage.getItem(demoKey) || "null") || {
  points: 0, streak: 0, lastDay: null, doneQuests: [], history: [],
};
const saveDemo = () => localStorage.setItem(demoKey, JSON.stringify(demo));
const todayNum = () => Math.floor(Date.now() / 86400000);
const previewDemoPoints = () => {
  const nextStreak = demo.lastDay === todayNum() - 1 ? demo.streak + 1 : 1;
  return 10 + Math.min(nextStreak, 7) * 2;
};

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 4200);
}

// ---- live chain status (real data, no wallet needed) ----
async function rpc(method, params = []) {
  const res = await fetch(QMS.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "RPC error");
  return json.result;
}

async function refreshChain() {
  try {
    const [chainHex, blockHex] = await Promise.all([rpc("eth_chainId"), rpc("eth_blockNumber")]);
    const chainId = parseInt(chainHex, 16);
    const block = parseInt(blockHex, 16);
    $("chainDot").classList.add("live");
    $("chainStatus").textContent = `QMS Testnet 2 · chain ${chainId} · block ${block.toLocaleString()}`;
    $("statBlock").textContent = block.toLocaleString();
  } catch (e) {
    $("chainStatus").textContent = "QMS Testnet 2 · RPC unreachable";
  }
}

// ---- rendering ----
function renderMode() {
  const banner = $("modeBanner");
  if (ONCHAIN) {
    banner.className = "banner onchain";
    banner.innerHTML = `Onchain mode — contracts live on QMS Testnet 2:
      <a href="${QMS.explorerUrl}/address/${cfg.questRegistry}" target="_blank" rel="noopener">QuestRegistry ${short(cfg.questRegistry)}</a> ·
      <a href="${QMS.explorerUrl}/address/${cfg.dailyCheckIn}" target="_blank" rel="noopener">DailyCheckIn ${short(cfg.dailyCheckIn)}</a>`;
    $("statMode").textContent = "Onchain";
    $("statModeLabel").textContent = "Contracts deployed on Testnet 2";
    $("lbHint").textContent = "Live from QuestRegistry.getLeaderboard().";
  } else {
    banner.className = "banner";
    banner.innerHTML = `<strong>Demo mode.</strong> Chain status and wallet balance are real; points, streaks and the leaderboard are simulated locally until the contracts are deployed.
      Deploy with your own testnet wallet: <code>PRIVATE_KEY=… npm run deploy:qms</code> (see README).`;
  }
}

function renderProfile(points, streak, rank) {
  $("myPoints").textContent = points.toLocaleString();
  $("myStreak").textContent = streak;
  $("myRank").textContent = rank ? `#${rank}` : "—";
  const days = ["S", "M", "T", "W", "T", "F", "S"];
  const now = new Date();
  $("weekDots").innerHTML = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86400000);
    const dayNum = Math.floor(d.getTime() / 86400000);
    const done = ONCHAIN ? i === 6 && streak > 0 : demo.history.includes(dayNum);
    return `<span class="${done ? "done" : ""} ${i === 6 ? "today" : ""}">${days[d.getUTCDay()]}</span>`;
  }).join("");
}

function renderLeaderboard(rows) {
  $("leaderboardList").innerHTML = rows
    .map(([who, pts], i) => {
      const me = account && who.toLowerCase() === account.toLowerCase();
      return `<li class="${me ? "me" : ""}"><span class="rank">${i + 1}</span>
        <span class="who">${who.length > 14 ? short(who) : who}${me ? " (you)" : ""}</span>
        <span class="pts">${Number(pts).toLocaleString()} pts</span></li>`;
    })
    .join("");
}

function renderQuests() {
  $("statQuests").textContent = quests.length;
  $("questGrid").innerHTML = quests
    .filter((q) => filter === "all" || q.category === filter)
    .map(
      (q) => `<article class="quest">
        <div class="meta"><span class="tag ${q.category}">${q.category}</span><span class="reward">+${q.points} pts</span></div>
        <h3>${q.title}</h3><p>${q.description}</p>
        <div class="foot"><span>${Number(q.completions).toLocaleString()} completions</span>
        <button class="btn ${q.done ? "btn-ghost" : "btn-primary"}" data-quest="${q.id}" ${q.done ? "disabled" : ""}>
          ${q.done ? "Completed ✓" : "Complete quest"}</button></div>
      </article>`
    )
    .join("");
  document.querySelectorAll("[data-quest]").forEach((b) =>
    b.addEventListener("click", () => completeQuest(Number(b.dataset.quest)))
  );
}

function renderDemo() {
  quests.forEach((q) => (q.done = demo.doneQuests.includes(q.id)));
  const rows = [...DEMO_LEADERBOARD, ["You (demo)", demo.points]].sort((a, b) => b[1] - a[1]);
  const rank = rows.findIndex(([who]) => who === "You (demo)") + 1;
  renderProfile(demo.points, demo.streak, demo.points > 0 ? rank : null);
  renderLeaderboard(rows.slice(0, 6));
  const can = demo.lastDay !== todayNum();
  $("checkInBtn").disabled = !can;
  $("checkInBtn").textContent = can
    ? `Daily check-in · +${previewDemoPoints()} pts`
    : "Checked in today ✓ — come back tomorrow";
  renderQuests();
}

// ---- wallet ----
async function connectWallet() {
  if (!window.ethereum) {
    toast("No EVM wallet found. Install MetaMask, Rabby or OKX Wallet, then reconnect.");
    return;
  }
  try {
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    account = accounts[0];
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: QMS.chainIdHex }],
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: QMS.chainIdHex,
            chainName: QMS.chainName,
            nativeCurrency: { name: "QMS", symbol: QMS.symbol, decimals: 18 },
            rpcUrls: [QMS.rpcUrl],
            blockExplorerUrls: [QMS.explorerUrl],
          }],
        });
      } else throw switchError;
    }
    $("walletAddr").textContent = account;
    $("connectBtn").textContent = short(account);
    const balanceHex = await rpc("eth_getBalance", [account, "latest"]);
    $("myBalance").textContent = (Number(BigInt(balanceHex)) / 1e18).toFixed(3);
    toast("Wallet connected to QMS Testnet.");
    if (ONCHAIN) await refreshOnchain();
  } catch (e) {
    toast(`Connect failed: ${e.message || e}`);
  }
}

// ---- onchain mode ----
function contracts(signerOrProvider) {
  return {
    registry: new ethers.Contract(cfg.questRegistry, REGISTRY_ABI, signerOrProvider),
    checkIn: new ethers.Contract(cfg.dailyCheckIn, CHECKIN_ABI, signerOrProvider),
  };
}

async function refreshOnchain() {
  const provider = new ethers.JsonRpcProvider(QMS.rpcUrl, QMS.chainId);
  const { registry, checkIn } = contracts(provider);
  const count = Number(await registry.questCount());
  const raw = await registry.getQuests(0, count);
  quests = await Promise.all(
    raw.map(async (q, i) => ({
      id: i, title: q.title, description: q.description, category: q.category,
      points: Number(q.points), completions: Number(q.completions),
      done: account ? await registry.hasCompleted(i, account) : false,
    }))
  );
  const [ranked, scores] = await registry.getLeaderboard(10);
  renderLeaderboard(ranked.map((a, i) => [a, Number(scores[i])]));
  if (account) {
    const [points, streak, can, preview] = await Promise.all([
      registry.pointsOf(account), checkIn.streakOf(account),
      checkIn.canCheckIn(account), checkIn.previewPoints(account),
    ]);
    const rank = ranked.findIndex((a) => a.toLowerCase() === account.toLowerCase());
    renderProfile(Number(points), Number(streak), rank >= 0 ? rank + 1 : null);
    $("checkInBtn").disabled = !can;
    $("checkInBtn").textContent = can
      ? `Daily check-in · +${Number(preview)} pts`
      : "Checked in today ✓ — come back tomorrow";
  }
  renderQuests();
}

async function signerContracts() {
  if (!account) { await connectWallet(); if (!account) return null; }
  const provider = new ethers.BrowserProvider(window.ethereum);
  return contracts(await provider.getSigner());
}

// ---- actions ----
async function doCheckIn() {
  if (!ONCHAIN) {
    if (demo.lastDay === todayNum()) return;
    const earned = previewDemoPoints();
    demo.streak = demo.lastDay === todayNum() - 1 ? demo.streak + 1 : 1;
    demo.lastDay = todayNum();
    demo.history.push(todayNum());
    demo.points += earned;
    saveDemo();
    renderDemo();
    toast(`Demo check-in complete: +${earned} pts, streak ${demo.streak} day(s). Deploy contracts to make it onchain.`);
    return;
  }
  try {
    const c = await signerContracts();
    if (!c) return;
    $("checkInBtn").disabled = true;
    $("checkInBtn").textContent = "Confirm in wallet…";
    const tx = await c.checkIn.checkIn();
    toast(`Check-in sent: ${tx.hash.slice(0, 12)}… waiting for confirmation`);
    await tx.wait();
    toast("Check-in confirmed on QMS Testnet 2 ✓");
    await refreshOnchain();
  } catch (e) {
    toast(`Check-in failed: ${e.shortMessage || e.message || e}`);
    await refreshOnchain().catch(() => {});
  }
}

async function completeQuest(id) {
  const quest = quests.find((q) => q.id === id);
  if (!ONCHAIN) {
    if (demo.doneQuests.includes(id)) return;
    demo.doneQuests.push(id);
    demo.points += quest.points;
    quest.completions += 1;
    saveDemo();
    renderDemo();
    toast(`Demo quest complete: +${quest.points} pts.`);
    return;
  }
  try {
    const c = await signerContracts();
    if (!c) return;
    const tx = await c.registry.completeQuest(id);
    toast(`Quest transaction sent: ${tx.hash.slice(0, 12)}…`);
    await tx.wait();
    toast(`Quest complete: +${quest.points} pts ✓`);
    await refreshOnchain();
  } catch (e) {
    toast(`Quest failed: ${e.shortMessage || e.message || e}`);
  }
}

// ---- init ----
$("connectBtn").addEventListener("click", connectWallet);
$("checkInBtn").addEventListener("click", doCheckIn);
$("filters").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-filter]");
  if (!btn) return;
  filter = btn.dataset.filter;
  document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
  renderQuests();
});

renderMode();
refreshChain();
setInterval(refreshChain, 15000);
if (ONCHAIN) {
  refreshOnchain().catch((e) => toast(`Could not load onchain data: ${e.message || e}`));
} else {
  renderDemo();
}
