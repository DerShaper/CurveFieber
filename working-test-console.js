// ACTUAL WORKING TEST HARNESS - Paste this into DevTools Console on your CurveFever page
console.log('🧪 Loading proper test harness...');

const g = window.__curveGame;
if (!g) {
  console.error('❌ Game not loaded yet. Refresh and try again.');
} else {
  
  // This is a simple runner that plays exactly N games, logging everything
  (async function runRealTests(numGames) {
    let results = [];
    
    for (let gameIdx = 0; gameIdx < numGames; gameIdx++) {
      const startTime = performance.now();
      
      console.log(`\\n[GAME ${gameIdx+1}/${numGames}] Starting...`);
      
      // Setup basic config (neutral traits, balanced)
      const botConfig = [
        { name:'Bot1', color:'#e63946', kind:'bot', enabled:true, personality:{aggression:.5,unpredictability:.5} },
        { name:'Bot2', color:'#2ec27e', kind:'bot', enabled:true, personality:{aggression:.5,unpredictability:.5} },
        { name:'Bot3', color:'#ff6b9d', kind:'bot', enabled:true, personality:{aggression:.5,unpredictability:.5} },
        { name:'Bot4', color:'#4a9eff', kind:'bot', enabled:true, personality:{aggression:.5,unpredictability:.5} }
      ];
      
      // Disable powerups for clean baseline testing
      g.enabledPowerups = {};
      
      // Start match and wait for completion
      await g.startMatch(botConfig);
      
      // Simple timeout loop (max 60 seconds real-time per game)
      const timeoutPromise = new Promise(resolve => setTimeout(resolve, 60000));
      
      await Promise.race([timeoutPromise, 
        new Promise(resolve => {
          const checkInterval = setInterval(() => {
            if (!g.players.some(p => p.alive)) {
              clearInterval(checkInterval);
              resolve();
            }
          }, 500);
        })
      ]);
      
      // Record what happened
      const elapsedSec = (performance.now() - startTime) / 1000;
      const deadPlayers = g.players.filter(p => !p.alive).length;
      
      console.log(`   Completed: ${deadPlayers}/${botConfig.length} bots died | Time: ${elapsedSec.toFixed(1)}s`);
      
      results.push({ elapsedSec, gameIndex: gameIdx+1 });
      
      await new Promise(r => setTimeout(r, 50)); // Brief pause between games
    }
    
    console.log('\\n✅ ALL GAMES COMPLETE!');
    window.lastTestResults = results;
    console.log('View stats with: JSON.stringify(window.lastTestResults)');
    
  })(10); // Run 10 games first as a sanity check
  
}