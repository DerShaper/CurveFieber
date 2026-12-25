// ===== HEADLESS BOT TEST HARNESS (Browser Console Injection) =====
// Paste this entire script into DevTools Console on your CurveFever page

(function() {
  console.log('🧪 Initializing Bot Statistics Harness...');
  
  const config = {
    gameCount: 100,           // Run N games
    numBots: 4,               // Bots per game  
    targetSurvivalSeconds: 50, // Success criterion
    skipRendering: true,      // Faster execution
    fastForwardSpeed: 2.0     // Speed multiplier (higher = faster but less accurate)
  };
  
  let testResults = [];
  let overallStats = {};
  
  function collectGameStats(gameIndex, numBots) {
    const g = window.__curveGame;
    
    return new Promise((resolve) => {
      // Reset and start fresh match with bots only (disable powerups)
      g.enabledPowerups = {};
      
      const botConfigs = Array.from({ length: numBots }, (_, i) => ({
        name: `Bot${i + 1}`,
        color: ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff'][i],
        kind: 'bot', enabled: true,
        personality: { aggression: .5, unpredictability: .5, creativity: .3, powerups: .5 }
      }));
      
      g.startMatch(botConfigs);
      
      // Hook into game's kill() method to track death causes
      let originalKill = g.kill.bind(g);
      let gameStats = { index: gameIndex + 1, players: [] };
      
      g.kill = function(player, causeHint) {
        if (!player.alive && !gameStats.players.find(p => p.id === player.id)) {
          let cause = 'unknown';
          
          // Determine death cause from context clues
          const margin = 35;
          if (player.x <= margin || player.x >= g.width - margin || 
              player.y <= margin || player.y >= g.height - margin) {
            cause = 'wall';
          } else {
            // Check self-collision vs enemy trail via collision world debug info
            cause = player.lastDeathReason === 'self' ? 'own-trail' : 'enemy-trail';
          }
          
          gameStats.players.push({
            name: player.name,
            traits: player.personality || { aggression: .5, unpredictability: .5 },
            survivalTime: (g.time - g.gameStartTime) / 1000,
            deathCause: cause
          });
        }
        
        return originalKill(player);
      };
      
      // Monitor until all dead or timeout
      g.gameStartTime = performance.now();
      
      function checkStatus() {
        const aliveCount = g.players.filter(p => p.alive).length;
        const elapsedSec = (performance.now() - g.gameStartTime) / 1000;
        
        if (aliveCount === 0 || elapsedSec > 180) { // Max 3 minutes real-time eq.
          // Cleanup hook
          g.kill = originalKill;
          
          // Fill incomplete player records
          g.players.forEach(p => {
            if (!gameStats.players.find(rec => rec.name === p.name)) {
              gameStats.players.push({
                name: p.name,
                traits: p.personality || {},
                survivalTime: elapsedSec,
                deathCause: 'timeout'
              });
            }
          });
          
          resolve(gameStats);
        } else {
          // Fast-forward physics without rendering
          const dt = 1000 / (60 * config.fastForwardSpeed); // Scale timestep for speedup
          
          // Manually advance game state in tight loop
          g.accumulator += dt;
          while (g.accumulator >= g.fixedStepMs) {
            g.fixedUpdate(g.fixedStepMs * 1e-3);
            g.accumulator -= g.fixedStepMs;
          }
          
          setTimeout(checkStatus, 10); // Don't block UI completely
        }
      }
      
      checkStatus();
    });
  }
  
  // Main test loop
  async function runAllTests() {
    console.log(`🚀 Starting ${config.gameCount} games with ${config.numBots} bots each...\n`);
    
    for (let i = 0; i < config.gameCount; i++) {
      console.log(`\n[Game ${i + 1}/${config.gameCount}] Starting...`);
      
      const stats = await collectGameStats(i, config.numBots);
      testResults.push(stats);
      
      // Quick summary for this game
      const surviving = stats.players.filter(p => p.survivalTime >= config.targetSurvivalSeconds);
      console.log(`  Survivors past ${config.targetSurvivalSeconds}s: ${surviving.length}`);
      console.log(`  Death causes:`, stats.players.map(p => `${p.name}:${p.deathCause}`).join(', '));
      
      // Check our success criterion immediately
      if (i > 0 && testResults[i-1].players.filter(p => p.survivalTime >= config.targetSurvivalSeconds).length >= 2) {
        console.log(`✓ Found ${config.targetSurvivalSeconds}+ second survivor streak!`);
        
        // Check last 10 games for consecutive success pattern
        const recent = testResults.slice(-10);
        const consecutiveMeetings = recent.every(r => 
          r.players.filter(p => p.survivalTime >= config.targetSurvivalSeconds).length >= 2
        );
        
        if (consecutiveMeetings) {
          console.log(`\n✅ SUCCESS: 10 consecutive games meet criteria! Stopping test run.`);
          break;
        }
      }
      
      // Small delay between games to avoid overwhelming browser
      await new Promise(r => setTimeout(r, 100));
    }
    
    // Compute aggregate statistics
    const allPlayers = testResults.flatMap(r => r.players);
    overallStats = {
      totalGames: testResults.length,
      totalPlayerRounds: allPlayers.length,
      
      survivalPercentages: [50, 75, 100].map(t => ({
        thresholdSeconds: t,
        pctSurvived: (allPlayers.filter(p => p.survivalTime >= t).length / allPlayers.length * 100).toFixed(1) + '%'
      })),
      
      deathCauseBreakdown: ['wall', 'enemy-trail', 'own-trail'].reduce((acc, cause) => {
        acc[cause] = (allPlayers.filter(p => p.deathCause === cause).length / allPlayers.length * 100).toFixed(1) + '%';
        return acc;
      }), {}),
      
      averageSurvival: (allPlayers.reduce((sum, p) => sum + p.survivalTime, 0) / allPlayers.length).toFixed(1) + 's'
    };
    
    // Output results table
    console.log('\n\n' + '='.repeat(90));
    console.log(`📊 TEST RESULTS SUMMARY (${overallStats.totalGames} games completed)`);
    console.log('='.repeat(90) + '\n');
    
    console.log(`Survival Rates:`);
    overallStats.survivalPercentages.forEach(r => 
      console.log(`  ${r.thresholdSeconds}s+: ${r.pctSurvived}`));
    
    console.log('\nDeath Cause Distribution:');
    Object.entries(overallStats.deathCauseBreakdown).forEach(([cause, pct]) =>
      console.log(`  ${cause}: ${pct}`));
    
    console.log('\nPer-Game Results:');
    testResults.forEach((game, idx) => {
      const surviving = game.players.filter(p => p.survivalTime >= config.targetSurvivalSeconds);
      const avgDeathTime = (game.players.reduce((sum, p) => sum + p.survivalTime, 0) / game.players.length).toFixed(1);
      
      console.log(`\n[${idx+1}] Avg Survival: ${avgDeathTime}s | Survivors@${config.targetSurvivalSeconds}s: ${surviving.length}`);
      console.table(game.players.map(p => ({ 
        Name: p.name, 
        Time(s): p.survivalTime.toFixed(1),
        Cause: p.deathCause.trim(),
        Traits: `A:${p.traits.aggression?.toFixed(2)} U:${p.traits.unpredictability?.toFixed(2)}`
      })));
    });
    
    console.log('\n' + '='.repeat(90));
    console.log('✅ TEST COMPLETE');
    console.log('='.repeat(90));
    
    return { testResults, overallStats };
  }
  
  // Auto-start when loaded in browser console
  if (typeof window !== 'undefined') {
    window.runBotTests = runAllTests;
    console.log('\n✓ Test harness ready! To start testing:')
    console.log('   > await window.runBotTests();\n');
  }
  
})();