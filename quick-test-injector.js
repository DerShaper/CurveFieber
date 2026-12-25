// Simple console injector for test harness - no complex escaping needed!
window.__curveGame = window.__curveGame || null;

if (!window.__curveGame) {
  console.error('Game not loaded yet. Refresh page and try again.');
} else {
  (function() {
    'use strict';
    
    let config = { gameCount: 10, numBots: 4 }; // Start small (10 games), can increase later
    
    async function runOneGame(i) {
      const g = window.__curveGame;
      g.enabledPowerups = {};
      
      const bots = Array.from({ length: config.numBots }, (_, idx) => ({
        name: `Bot${idx+1}`, 
        color: ['#e63946','#2ec27e','#ff6b9d','#4a9eff'][idx],
        kind: 'bot', enabled: true,
        personality: { aggression:.5, unpredictability:.5 }
      }));
      
      g.startMatch(bots);
      
      let originalKill = g.kill.bind(g);
      const results = [];
      const startTime = performance.now();
      
      g.kill = function(player) {
        if (player.alive && !results.find(r => r.id === player.id)) {
          const margin = 35;
          let cause = 'unknown';
          
          if (player.x <= margin || player.x >= g.width - margin || 
              player.y <= margin || player.y >= g.height - margin) {
            cause = 'wall';
          } else {
            cause = player.lastDeathReason === 'self' ? 'own-trail' : 'enemy-trail';
          }
          
          results.push({
            id: player.id, name: player.name,
            timeSec: (performance.now() - startTime) / 1000,
            traits: player.personality || {}, cause
          });
        }
        
        return originalKill.apply(g, arguments);
      };
      
      // Fast-forward physics without blocking UI too much
      const speedupFactor = 2.0; // Run at double speed
      
      function tick() {
        let aliveCount = g.players.filter(p => p.alive).length;
        
        if (aliveCount === 0 || performance.now() - startTime > 180000) {
          g.kill = originalKill;
          resolve(results);
        } else {
          // Simulate multiple game ticks per call
          const stepsPerFrame = Math.floor(60 * speedupFactor / 60);
          
          for (let s = 0; s < stepsPerFrame; s++) {
            g.fixedUpdate(1/60);
          }
          
          setTimeout(tick, 5); // Non-blocking wait
        }
      }
      
      return new Promise((resolve) => tick());
    }
    
    window.runTest = async function(numGames) {
      config.gameCount = numGames || config.gameCount;
      
      console.log('\n=== RUNNING ' + config.gameCount + ' GAMES WITH ' + config.numBots + ' BOTS ===\n');
      
      for (let i = 0; i < config.gameCount; i++) {
        console.log('\n[Game ' + (i+1) + '/' + config.gameCount + '] Starting...');
        
        const stats = await runOneGame(i);
        
        // Print brief summary
        const avgDeaths = stats.reduce((sum, p) => sum + p.timeSec, 0) / stats.length;
        const longSurvivors = stats.filter(p => p.timeSec >= 50).length;
        
        console.log('  Average life:', avgDeaths.toFixed(1) + 's');
        console.log('  Survived >50s:', longSurvivors);
        console.log('  Causes:', stats.map(s => s.name.split('-').pop() + ':' + s.cause.split('-')[0]).join(', '));
        
        window.lastTestResult = { game: i+1, data: stats }; // Store for inspection
        
        await new Promise(r => setTimeout(r, 50));
      }
      
      console.log('\n✅ COMPLETE! View result with window.lastTestResult');
    };
    
    console.log('\n✓ Ready to test! Run: window.runTest() for 10 games, or window.runTest(50) for more.');
  })();
}