// Simple bot survival testing for browser console

(async () => {
  const game = window.__curveGame;
  
  if (!game) {
    console.error('Game not initialized yet - wait until lobby loads');
    return null;
  }
  
  // Configure: all players as bots with balanced personality (center zone ~0.5)
  const testConfigs = Array.from({ length: 4 }, (_, i) => ({
    name: `Bot${i + 1}`, 
    color: ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff'][i] || '#fff', 
    kind: 'bot', enabled: true,
    // Balanced traits that stay in neutral zone where they shouldn't dominate decisions
    personality: { aggression: 0.5, unpredictability: 0.5, creativity: 0.3, powerups: 0.5 }
  }));
  
  console.log('Starting bot survival test...');
  
  // Disable all powerups for pure AI baseline testing
  game.enabledPowerups = {};
  
  // Call startMatch directly with our config
  game.startMatch(testConfigs, {}); 
  
})();

// Usage in browser console after page loads:
// Copy-paste this whole block into DevTools Console → Enter → It'll run automatically
