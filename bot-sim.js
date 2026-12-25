// Headless bot-match simulator. Drives window.__curveGame's fixedUpdate directly,
// bypassing requestAnimationFrame timing, so many rounds can be simulated quickly.
// Usage from the console: await runBotMatches({ games: 100 })

const ARENA = { w: 1024, h: 1024 };

function rand(min, max) { return min + Math.random() * (max - min); }

// Same trait generator the lobby uses, so stats reflect real in-game personalities.
function randomPersonality() {
  return {
    aggression: Math.random(),
    unpredictability: Math.random(),
    creativity: Math.random(),
    powerups: Math.random()
  };
}

function makeBotConfigs(n) {
  const colors = ['#FF2A2A', '#00E640', '#FF66CC', '#3399FF', '#FF9900', '#66FFFF'];
  return Array.from({ length: n }, (_, i) => ({
    name: 'Bot' + (i + 1),
    color: colors[i % colors.length],
    kind: 'bot',
    enabled: true,
    personality: randomPersonality()
  }));
}

// Simulate one full round; resolves with per-player stats.
function simulateRound(game, { maxSeconds = 300 } = {}) {
  const configs = makeBotConfigs(4);
  game.startMatch(configs, {}); // empty map => powerups use their defaults (resetRound runs inside)

  // Start play: unfreeze without touching trails again (mimics pressing Space)
  game.startAt = -Infinity;
  game.world.refreshImmunity(game.now);

  const dtMs = 1000 / 120;
  const dt = dtMs / 1000;

  // Record death cause per player: wall vs own trail vs enemy trail.
  const records = new Map();
  const origKill = game.kill.bind(game);
  game.kill = function (player) {
    if (!player.alive) return origKill(player);
    let cause = 'unknown';
    const hit = game.world.lastHit;
    if (!hit || game.now - hit.t > dtMs * 2) {
      cause = 'wall';
    } else {
      cause = hit.ownerId === player.id ? 'self' : 'enemy';
    }
    records.set(player.id, {
      name: player.name,
      color: player.color,
      personality: Object.assign({}, player.personality),
      survivalSeconds: game.simElapsed || 0,
      cause
    });
    return origKill(player);
  };

  game.simElapsed = 0;
  let ticks = 0;
  const maxTicks = Math.round(maxSeconds / dt);
  while (game.players.filter(p => p.alive).length > 1 && ticks < maxTicks) {
    game.now += dtMs;
    game.simElapsed += dt;
    game.fixedUpdate(dt);
    game.world.lastHit = null;
    ticks++;
  }

  // Restore kill and record survivors (if any) with their full lifetime.
  game.kill = origKill;
  const survivors = game.players.filter(p => p.alive);
  for (const p of survivors) {
    records.set(p.id, {
      name: p.name, color: p.color,
      personality: Object.assign({}, p.personality),
      survivalSeconds: game.simElapsed, cause: 'survived'
    });
  }

  // Return to a neutral state so the next round starts clean.
  game.mode = 'lobby';
  game.ui.hideGame?.();

  return {
    durationSeconds: game.simElapsed,
    survivors: survivors.length,
    players: [...records.values()].sort((a, b) => b.survivalSeconds - a.survivalSeconds)
  };
}

export async function runBotMatches({ games = 100, yieldEvery = 5 } = {}) {
  const game = window.__curveGame;
  if (!game) throw new Error('window.__curveGame not available');

  const results = [];
  for (let i = 0; i < games; i++) {
    results.push(simulateRound(game));
    if (i % yieldEvery === 0) await new Promise(r => setTimeout(r, 0)); // keep UI responsive
  }

  window.botMatchResults = results;
  summarize(results);
  return results;
}

function summarize(results) {
  const all = results.flatMap(r => r.players);
  const byCause = {};
  for (const p of all) byCause[p.cause] = (byCause[p.cause] || 0) + 1;

  const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const meetsCriterion = results.filter(r => r.players.filter(p => p.survivalSeconds >= 50).length >= 2);

  console.log('=== BOT MATCH SUMMARY ===');
  console.log('Games:', results.length);
  console.log('Avg round length:', avg(results.map(r => r.durationSeconds)).toFixed(1) + 's');
  console.log('Avg bot lifespan:', avg(all.map(p => p.survivalSeconds)).toFixed(1) + 's');
  console.log('Median lifespan:', all.map(p => p.survivalSeconds).sort((a, b) => a - b)[Math.floor(all.length / 2)].toFixed(1) + 's');
  console.log('Death causes:', byCause);
  console.log('Games with >=2 bots past 50s:', meetsCriterion.length + '/' + results.length);

  let streak = 0, bestStreak = 0;
  for (const r of results) {
    if (r.players.filter(p => p.survivalSeconds >= 50).length >= 2) { streak++; bestStreak = Math.max(bestStreak, streak); }
    else streak = 0;
  }
  console.log('Best consecutive streak:', bestStreak);
  return { byCause, avgLifespan: avg(all.map(p => p.survivalSeconds)), meetsCriterion: meetsCriterion.length };
}

window.runBotMatches = runBotMatches;
console.log('Sim loaded. Run: await runBotMatches({ games: 100 })');