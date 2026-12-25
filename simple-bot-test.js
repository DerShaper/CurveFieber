// Simple browser-based test runner - no complex hooking needed!
document.addEventListener('DOMContentLoaded', () => {
  let results = [];
  
  function quickBotTest() {
    const g = window.__curveGame;
    
    console.log('\\n🧪 STARTING QUICK BOT TEST');
    console.log('Bots will play until they all die or timeout at 60s\\n');
    
    // Set up basic config (neutral personality traits)
    const botConfigs = [
      { name: 'Bot1', color: '#e63946', kind: 'bot', enabled: true, 
        personality: { aggression:.5, unpredictability:.5 } },
      { name: 'Bot2', color: '#2ec27e', kind: 'bot', enabled: true,
        personality: { aggression:.5, unpredictability:.5 } },
      { name: 'Bot3', color: '#ff6b9d', kind: 'bot', enabled: true,
        personality: { aggression:.5, unpredictability:.5 } },
      { name: 'Bot4', color: '#4a9eff', kind: 'bot', enabled: true,
        personality: { aggression:.5, unpredictability:.5 } }
    ];
    
    g.startMatch(botConfigs);
    
    // Log progress every few seconds
    const startTime = Date.now();
    
    setInterval(() => {
      const elapsedSec = (Date.now() - startTime) / 1000;
      
      if (elapsedSec < 60) { // Run for max 60 seconds per batch
        return;
      } else if (!window.stopQuickTest && g.players.filter(p => p.alive).length > 0) {
        console.log('Still have survivors after 60s...');
        results.push({ timeout: true });
        window.stopQuickTest = true; // Prevent further runs
      }
    }, 5000);
    
    // After game ends, record stats and repeat if more games needed
    function onGameEnd() {
      console.log('\\n📊 GAME COMPLETE - Recording statistics...\\n');
      
      results.push({ 
        elapsedSec: (performance.now() - startTime) / 1000,
        finalStats: g.players.map(p => ({ name: p.name }))
      });
      
      console.log('Next game starting in 2 seconds...');
      
      setTimeout(() => {
        quickBotTest(); // Start next game
      }, 2000);
    }
    
    // Hook into game end detection
    g.onRoundEnd = onGameEnd;
  }
  
  window.quickStartTesting = () => {
    console.log('Quick test starting in 3 seconds...');
    setTimeout(quickBotTest, 3000);
  };
});

// Auto-start after page loads if URL has query param like ?test=10
setTimeout(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('test')) {
    console.log('Found test parameter - auto-starting quick bot test...');
    setTimeout(quickBotTest, 2000);
  } else {
    console.log('\\n✓ Browser testing harness ready!');
    console.log('To start: type \\`window.quickStartTesting()\\` in DevTools Console');
  }
}, 1000);