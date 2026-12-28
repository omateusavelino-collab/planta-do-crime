import { CAMPAIGN_CASES } from "../www/js/campaign.js";
import { generatePuzzle, getDailyPuzzle } from "../www/js/generator.js";
import { solvePuzzle } from "../www/js/engine.js";

let failures = 0;

console.log("=== VERIFICANDO CAMPANHA (12 CASOS) ===");
for (const puzzle of CAMPAIGN_CASES) {
  const t0 = performance.now();
  const { solutions, killerId } = solvePuzzle(puzzle, { maxSolutions: 2 });
  const ms = (performance.now() - t0).toFixed(1);
  const killer = puzzle.characters.find((c) => c.id === killerId);
  const ok = solutions.length === 1 && Boolean(killer);
  if (!ok) {
    failures++;
    console.error(
      `[FALHA] #${puzzle.number} ${puzzle.title} (${puzzle.size}x${puzzle.size}): ${solutions.length} solucoes (${ms}ms)`
    );
  } else {
    console.log(
      `[OK] #${puzzle.number} ${puzzle.title} (${puzzle.size}x${puzzle.size}) | 1 solucao | assassino: ${killer.name} | ${ms}ms`
    );
  }
}

console.log("\n=== VERIFICANDO GERADOR PROCEDURAL (6x6) ===");
for (let i = 1; i <= 5; i++) {
  const t0 = performance.now();
  const p = generatePuzzle({ size: 6, seed: `test-6-${i}` });
  const { solutions, killerId } = solvePuzzle(p, { maxSolutions: 2 });
  const ms = (performance.now() - t0).toFixed(1);
  const ok = solutions.length === 1 && Boolean(killerId);
  if (!ok) failures++;
  console.log(`${ok ? "[OK]" : "[FALHA]"} 6x6 seed=${i} | ${solutions.length} solucao | ${ms}ms`);
}

console.log("\n=== VERIFICANDO GERADOR PROCEDURAL (8x8) ===");
for (let i = 1; i <= 3; i++) {
  const t0 = performance.now();
  const p = generatePuzzle({ size: 8, seed: `test-8-${i}` });
  const { solutions, killerId } = solvePuzzle(p, { maxSolutions: 2 });
  const ms = (performance.now() - t0).toFixed(1);
  const ok = solutions.length === 1 && Boolean(killerId);
  if (!ok) failures++;
  console.log(`${ok ? "[OK]" : "[FALHA]"} 8x8 seed=${i} | ${solutions.length} solucao | ${ms}ms`);
}

console.log("\n=== VERIFICANDO CASO DIARIO ===");
const daily = getDailyPuzzle();
const dailyRes = solvePuzzle(daily, { maxSolutions: 2 });
const dailyOk = dailyRes.solutions.length === 1 && Boolean(dailyRes.killerId);
if (!dailyOk) failures++;
console.log(`${dailyOk ? "[OK]" : "[FALHA]"} ${daily.title} (${daily.size}x${daily.size}) | ${dailyRes.solutions.length} solucao`);

if (failures > 0) {
  console.error(`\nTOTAL DE FALHAS: ${failures}`);
  process.exit(1);
}
console.log("\nTodos os enigmas estao validos com solucao unica!");
