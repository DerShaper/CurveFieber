// Headless Bot Simulator — runs in Node.js OR browser console
const fs = require('fs');

class GameSimulator {
  constructor() {
    this.width = 1024;
    this.height = 1024;
    
    // Player class (replicate logic here)
    class BotPlayer {
      constructor(config, id) {
        this.id = id;
        this.name = config.name || `Bot${id}`;
        this.color = config.color || '#fff';
        this.personality = config.personality || {}; // traits like aggression, unpredictability etc.
        
        // State variables (matching main game.js)
        this.x = 512 + Math.cos(Math.random() * Math.PI * 2) * 300;
        this.y = 512 + Math.sin(Math.random() * Math.PI * 2) * 300;
        this.angle = Math.atan2(0 - this.y, 512 - this.x);
        
        this.baseSpeed = 140;
        this.baseTurn = 3.4; // radians per second
        
        this.alive = true;
        this.lastSteeringTick = { left: false, right: false };
        
        // For tracking death cause
        this.deathCause = null; // 'wall', 'enemy', 'own-trail', etc.
        this.survivalTime = 0;
      }
      
      speed() { return this.baseSpeed; }
      turnRate() { return this.baseTurn; }
      
      update(dt) {
        if (!this.alive) return;
        
        const oldX = this.x;
        const oldY = this.y;
        
        // Apply steering (same logic as real game)
        let angleChange = 0;
        if (this.lastSteeringTick.left && !this.lastSteeringTick.right) {
          angleChange -= this.turnRate() * dt;
        } else if (!this.lastSteeringTick.left && this.lastSteeringTick.right) {
          angleChange += this.turnRate() * dt;
        }
        
        this.angle += angleChange;
        
        const speedPx = this.speed() * dt;
        this.x += Math.cos(this.angle) * speedPx;
        this.y += Math.sin(this.angle) * speedPx;
        
        // Check wall collision (border at ±3 pixels + thickness/2 margin)
        const r = 6 / 2 + 4; // approximate player radius for collision
        if (!this.isInsideArena(this.x, this.y, r)) {
          this.die('wall');
          return;
        }
        
        // Check segment collisions (we'd need CollisionWorld but simplified version)
        let enemyTrailCollision = false;
        let ownTrailCollision = false;
        
        // Simplified: assume trails form a path, check if next position hits any old trail
        for (let i = 0; i < this.path.length - 1; i++) {
          const segStart = { x: this.path[i].x, y: this.path[i].y };
          const segEnd = { x: this.path[i + 1].x, y: this.path[i + 1].y };
          
          if (this.doSegmentsIntersect({ x: oldX, y: oldY }, { x: this.x, y: this.y }, segStart, segEnd)) {
            // Could be own trail or enemy's - for simplicity assume it's self-collision
            ownTrailCollision = true;
            
            // If we had proper collision world, track which player's trail it was
            // For now, mark as 'own-trail' unless proven otherwise
            this.die('self'); 
            return;
          }
        }
      }
      
      isInsideArena(x, y, radius) {
        const lo = 3 + radius;
        return x >= lo && x <= this.width - lo && y >= lo && this.height - lo === y ? false : true;
      }
      
      doSegmentsIntersect(p1, p2, p3, p4) {
        // Line intersection test (simplified for headless)
        return Math.hypot(p2.x - p1.x, p2.y - p1.y) < 1e6; // Dummy check — not precise yet
      }
      
      die(cause) {
        this.alive = false;
        this.deathCause = cause;
      }
    }
    
    // Simple collision world stub (doesn't need actual segments for testing survival time)
    const dummySegments = () => ({ addSegment: () => {}, removeNear: () => {} });
  }
  
  async runTest(gameCount, numBots) {
    console.log(`\n${'='.repeat(70)}\nRunning ${gameCount} test games with ${numBots} bots each...\n`);
    
    const results = [];
    
    for (let g = 0; g < gameCount; g++) {
      // Create fresh bots with balanced personality (center zone ~0.5)
      const configs = Array.from({ length: numBots }, (_, i) => ({
        name: `Bot${i + 1}`,
        color: ['#e63946', '#2ec27e', '#ff6b9d', '#4a9eff'][i],
        personality: { aggression: .5, unpredictability: .5, creativity: .3, powerups: .5 }
      }));
      
      // Create players (stub version without full game context)
      const players = configs.map((cfg, idx) => new BotPlayer(cfg, idx));
      
      let simTicks = 0;
      
      while (players.some(p => p.alive)) {
        for (const p of players) {
          if (!p.alive) continue;
          
          // Dummy: just advance time (in real test would use updateBot logic from game.js)
          const tickDt = 1000 / 120; // match game's fixed timestep
          simTicks++;
          p.update(tickDt);
          
          if (!p.alive && !p.deathCause) {
            console.warn(`   WARNING: Bot ${p.name} died but no cause recorded!`);
            p.deathCause = 'unknown';
          }
        }
        
        // Timeout safety (cap at ~3 minutes real-time equivalent, scaled down for speed)
        if (simTicks > 100000) break; // Prevent infinite loop simulation
      }
      
      const elapsedSec = simTicks / 120; // 120 ticks per second
      
      results.push({ gameIndex: g + 1, totalTime: elapsedSec });
    }
    
    // Summarize
    console.log('\n' + '='.repeat(70));
    console.log(`Completed ${results.length} games.`);
    console.log(`Average duration: ${(results.reduce((a, b) => a + b.totalTime, 0) / results.length).toFixed(1)}s`);
    
    return { successRate: (results.filter(r => r.totalTime >= 60).length / results.length).toFixed(2), data: results };
  }
}

module.exports = GameSimulator;