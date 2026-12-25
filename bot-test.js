// Auto-test script for bot survival time. Start game via browser console, then run this.
(async () => {
  const game = window.__curveGame;
  
  // Configure: all players as bots with balanced personality (no strong trait influence)
  function setupTestGame(numPlayers) {
    const cfgs = Array.from({ length: numPlayers }, (_, i) => ({
      name: ['Red', 'Green', 'Pink', 'Blue', 'Orange', 'Cyan'][i] || `P${i}`,
      color: ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff', '#ff8c1a', '#00ffff'][i] || '#fff',
      leftKey: 'ArrowLeft', rightKey: 'ArrowRight', kind: 'bot', enabled: true,
      // Balanced traits that shouldn't dominate decision-making yet still have character
      personality: { aggression: 0.45 + Math.random() * 0.1, unpredictability: 0.35 + Math.random() * 0.3, creativity: 0.2 + Math.random() * 0.15, powerups: 0.6 + Math.random() * 0.1 }
    }));
    
    game.enabledPowerups = {}; // Disable all for testing baseline
    startMatch(cfgs, cfgs); // Skip UI flow — call directly if possible
  }

  let testResults = [];
  
  async function runGame(roundNumber, durationSec) {
    console.log(`\n=== Round ${roundNumber} ===\nTarget: survive at least ${Math.ceil(durationSec / 2)} seconds`);
    
    const startTime = performance.now();
    const survivorData = new Map(); // playerId -> lastSeenAlive
    
    let roundEndCheck = null;
    function checkRound() {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > durationSec && game.mode !== 'playing') return true;
      
      for (const p of game.players) {
        if (!p.alive) continue;
        survivorData.set(p.id, Math.max(survivorData.get(p.id) || 0, elapsed));
      }
      
      if (elapsed < durationSec) requestAnimationFrame(checkRound);
    }
    checkRound();
    
    return new Promise(resolve => {
      const interval = setInterval(() => {
        if (game.mode !== 'playing') {
          clearInterval(interval);
          
          const survivedLongest = Math.max(0, ...Array.from(survivorData.values()));
          console.log(`   Game ended after ${(performance.now() - startTime) / 1000}s`);
          console.log(`   Longest survivor: ${survivedLongest.toFixed(1)}s`);
          
          testResults.push({ roundNumber, durationSec, survivedLongest });
          resolve(true);
        }
      }, 50);
    });
  }
  
  // Setup and start first game
  console.log('Starting AI bot survival tests...');
  setupTestGame(4); // Test with 4 players
  
  // Run multiple rounds until target achieved or limit reached
  const MIN_DURATION = 60; // Minimum reasonable game length target
  const MAX_ROUNDS = 10;
  
  for (let i = 0; i < MAX_ROUNDS; i++) {
    await runGame(i + 1, MIN_DURATION);
    
    // Check success criteria: at least 2 bots survive past 50s across ALL rounds
    const goodRounds = testResults.filter(r => r.survivedLongest >= 60).length;
    
    if (i === MAX_ROUNDS - 1) {
      console.log('\n=== FINAL SUMMARY ===');
      testResults.forEach((r, idx) => console.log(`Round ${idx + 1}: ${r.survivedLongest.toFixed(1)}s`));
      const successRate = goodRounds / MAX_ROUNDS;
      console.log(`Success rate (${60}s+): ${(successRate * 100).toFixed(0)}% (${goodRounds}/${MAX_ROUNDS})`);
    } else if (goodRounds === i + 1 && (i + 1) > (MAX_ROUNDS / 2)) {
      console.log(`\nEarly success! ${i + 1} rounds hit target already.`);
      break;
    }
  }
  
})();