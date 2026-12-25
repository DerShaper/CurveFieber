const { chromium } = require('playwright');

async function botStatisticsTest(gameCount, numBots) {
  console.log(`Starting ${gameCount} game tests with ${numBots} bots each...\n`);
  
  const results = [];
  let totalSurvivalTime = 0;
  let roundCounts = { wall: 0, enemy: 0, self: 0 };
  
  for (let i = 0; i < gameCount; i++) {
    // Start fresh page
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Load game with test mode flag
    await page.goto(`http://127.0.0.1:4173/?v=test_${Date.now()}`);
    
    // Configure bots via JavaScript evaluation
    await page.waitForFunction(() => !!window.__curveGame);
    
    const playerConfigs = Array.from({ length: numBots }, (_, idx) => ({
      name: `Bot${idx + 1}`,
      color: ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff'][idx],
      kind: 'bot', enabled: true,
      // Balanced traits in neutral zone (no strong behavioral influence)
      personality: { aggression: .5, unpredictability: .5, creativity: .3, powerups: .5 }
    }));
    
    await page.evaluate((configs, gCount) => {
      window.testMode = true;
      window.currentGameCount = 0;
      
      const g = window.__curveGame;
      
      // Override key functions for testing without UI interaction
      Object.defineProperty(g, 'isTestMode', { get: () => true });
      
      g.enabledPowerups = {}; // Disable powerups for clean baseline
      
      // Simulate pressing PLAY button with our configs
      Object.keys(configs).forEach(k => delete configs[k]);
      g.startMatch(playerConfigs);
    }, playerConfigs, i + 1);
    
    // Monitor bot deaths during gameplay
    let gameRunning = true;
    let roundStartTime = await page.evaluate(() => performance.now());
    
    while (gameRunning) {
      const state = await page.evaluate(() => {
        const g = window.__curveGame;
        const aliveCount = g.players.filter(p => p.alive).length;
        
        return {
          mode: g.mode,
          alivePlayers: g.players.map(p => ({ 
            name: p.name, alive: p.alive, cause: p.lastDeathReason || null 
          })),
          timeElapsed: (performance.now() - window.roundStartTime) / 1000
        };
