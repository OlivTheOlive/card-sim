const odds = require("./odds.json");
const { performance } = require("perf_hooks");

const [, , simTimeArg, rareCountArg] = process.argv;
const simTime = Number(simTimeArg);
const rareCount = Number(rareCountArg);

if (
  !Number.isInteger(simTime) ||
  simTime <= 0 ||
  !Number.isInteger(rareCount) ||
  rareCount <= 0
) {
  console.error(
    "Usage: node run.js <simTime> <rareCount>\n" +
      "Both arguments must be positive integers."
  );
  process.exit(1);
}
// generate random num and picks the first that return (not perfect but this was easy and rare will/should be the most common of the bunch)
function pickRarity(rarityOdds) {
  const rnd = Math.random();
  // console.log(rnd);
  let sum = 0;
  for (const [rarity, { probability }] of Object.entries(rarityOdds)) {
    sum += probability;
    if (rnd < sum) return rarity;
  }
  return Object.keys(rarityOdds).pop();
}

function pickRareOrHigher(rarityOdds) {
  const filtered = Object.fromEntries(
    Object.entries(rarityOdds).filter(([r]) =>
      ["rare", "ultra_rare", "secret_rare", "legendary"].includes(r)
    )
  );

  const total = Object.values(filtered).reduce(
    (acc, o) => acc + o.probability,
    0
  );
  for (const key in filtered) {
    filtered[key].probability /= total;
  }
  return pickRarity(filtered);
}

const simulateWithTiming = (simTime, rareCount) => {
  console.log(`Simulating ${simTime} trials to get ${rareCount} legendaries`);
  console.log(`Pack: ${odds.packName}, cards per pack: ${odds.totalCards}`);
  console.log("Guarantees:", odds.guarantees, "\n");

  const start = performance.now();
  let totalPacksUsed = 0;

  for (let run = 1; run <= simTime; run++) {
    let legendariesCollected = 0;
    let packsOpened = 0;

    while (legendariesCollected < rareCount) {
      packsOpened++;

      const slotRarities = [];

      // guaranteed common
      for (let i = 0; i < odds.guarantees.common; i++) {
        slotRarities.push("common");
      }

      // guaranteed uncommon
      for (let i = 0; i < odds.guarantees.uncommon; i++) {
        slotRarities.push("uncommon");
      }

      // guaranteed rare or higher
      slotRarities.push(pickRareOrHigher(odds.rarityOdds));

      // legendaries in this pack
      const legInPack = slotRarities.filter(
        (leg) => leg === "legendary"
      ).length;
      legendariesCollected += legInPack;
    }

    totalPacksUsed += packsOpened;
  }

  const avgPacks = totalPacksUsed / simTime;
  const elapsedSeconds = (performance.now() - start) / 1000;

  return { avgPacks, elapsedSeconds };
};

const { avgPacks, elapsedSeconds } = simulateWithTiming(simTime, rareCount);
console.log(`=== RESULTS ===`);
console.log(`Average packs needed: ${avgPacks.toFixed(2)}`);
console.log(`Elapsed time: ${elapsedSeconds.toFixed(2)}s`);
