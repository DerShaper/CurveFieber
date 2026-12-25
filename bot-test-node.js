const { Player } = require('./player.js');

class BotTester {
  constructor(numBots, personalityMode = 'balanced') {
    this.numBots = numBots;
    this.colors = ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff', '#ff8c1a', '#00ffff'];
    this.botPersonalityMode = personalityMode; // 'balanced', 'random', or specific traits
  }

  generatePersonalities(mode) {
    return Array.from({ length: this.numBots }, (_, i) => {
      let pers;
      
      switch (mode) {
        case 'balanced':
          // Balanced: avoid strong deviations that dominate decisions
          pers = { aggression: 0.45 + Math.random() * 0.1, unpredictability: 0.35 + Math.random() * 0.3 };
          break;
          
        case 'cautious':
          // Low aggression (avoid others), low unpredictability (straight steady path)
          pers = { aggression: 0.2 + Math.random() * 0.15, unpredictability: 0.2 + Math.random() * 0.1 };
          break;
          
        default: 
          // Random across full range but with center-bias to test neutral zones
          const centerBias = v => Math.max(0.3, v); // Clamp minimum at 30% for safety testing
          pers = { 
            aggression: centerBias(Math.random()), 
            unpredictability: centerBias(Math.random()) 
          };
      }
      
      return pers;
    });
  }

  async testGame(personalityMode) {
    console.log(`\n${'='.repeat(60)}\nTesting ${this.numBots} bots [${personalityMode}] mode\n`);
    
    const configs = Array.from({ length: this.numBots }, (_, i) => ({
      name: `Bot${i + 1}`, 
      color: this.colors[i], 
      kind: 'bot', enabled: true,
      personality: this.generatePersonalities(personalityMode)[i]
    }));

    // Import game logic classes dynamically if we're not already in browser context
    let Simulation;
    try {
      ({ Game: Simulation } = require('./game-sim.js'));
    } catch (e) {
      console.log('Not running as standalone simulation - skipping real-time test');
      return Promise.resolve();
    }

    const sim = new Simulation(configs, {});
    
    // Run until one bot survives or timeout
    await sim.runUntilOneSurvivesOrTimeout(180); // Max 3 minutes
    
    return true;
  }
}

// Export for use in both environments
if (typeof module !== 'undefined') {
  module.exports = BotTester;
}