import Phaser from 'phaser'

import {
    createEnemies,
    moveEnemies,
    destroyEnemy,
    respawnEnemies,
    enemyFire,
    updateEnemyBullet,
    enemyBulletPlayerCollision,
    enemyBulletBarrierCollision
} from './Enemies.js';

import {
    createBarriers,
    destroyBarrier
} from './Barrier.js';

const gameState = {};

// Creates a short generated arcade sound so no extra audio files are needed.
function playTone(gameState, frequency, duration, type = 'square', volume = 0.08) {
    // Reuses one browser audio context across every sound effect.
    const audioContext = gameState.audioContext || new (window.AudioContext || window.webkitAudioContext)();
    // Stores the context so later sounds can use the same audio session.
    gameState.audioContext = audioContext;
    // Creates the oscillator that generates the tone.
    const oscillator = audioContext.createOscillator();
    // Creates the gain node that controls volume and fade-out.
    const gain = audioContext.createGain();
    // Sets the waveform style for this sound effect.
    oscillator.type = type;
    // Sets the pitch for this sound effect.
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    // Starts the sound at the requested volume.
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    // Fades the sound quickly so it does not pop or linger.
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    // Sends the oscillator through the volume control.
    oscillator.connect(gain);
    // Sends the controlled sound to the speakers.
    gain.connect(audioContext.destination);
    // Starts the generated sound immediately.
    oscillator.start();
    // Stops the generated sound after the short effect duration.
    oscillator.stop(audioContext.currentTime + duration);
}

// Plays the player's firing sound effect.
function playFireSound(gameState) {
    // Uses a quick high square wave for a laser-style shot.
    playTone(gameState, 880, 0.06, 'square', 0.06);
}

// Plays the enemy destruction sound effect.
function playEnemyDestructionSound(gameState) {
    // Uses a rough low sawtooth wave for enemy destruction.
    playTone(gameState, 150, 0.12, 'sawtooth', 0.1);
}

// Plays the player destruction sound effect.
function playPlayerDestructionSound(gameState) {
    // Uses a deeper triangle wave to separate player damage from enemy damage.
    playTone(gameState, 95, 0.2, 'triangle', 0.12);
}

// Resets the player bullet after it hits something or leaves the screen.
function resetPlayerBullet(gameState) {
    // Hides the bullet until the next shot.
    gameState.bullet.fillAlpha = 0;
    // Moves the hidden bullet back to the player horizontally.
    gameState.bullet.x = gameState.player.x;
    // Moves the hidden bullet back to the player vertically.
    gameState.bullet.y = gameState.player.y;
    // Allows the player to fire again.
    gameState.fireActive = false;
}

// Shows the supplied explosion image briefly at a destruction point.
function showExplosion(scene, x, y, width = 42, height = 32) {
    // Adds the attached explosion sprite at the hit location.
    const explosion = scene.add.sprite(x, y, 'explosion');
    // Scales the image so it fits the game object and stays inside the small canvas.
    explosion.setDisplaySize(width, height);
    // Draws the explosion above ships, enemies, bullets, and barriers.
    explosion.setDepth(10);
    // Removes the explosion well before the two-second limit.
    scene.time.delayedCall(450, () => explosion.destroy());
}

// Creates the bonus mystery ship that travels across the top of the screen.
function createMysteryShip(scene, gameState) {
    // Builds the mystery ship body without needing another asset file.
    gameState.mysteryShip = scene.add.rectangle(-50, 35, 42, 16, 0xff2222, 1);
    // Adds a small canopy so the mystery ship reads more like a ship.
    gameState.mysteryShipCanopy = scene.add.rectangle(-50, 31, 18, 6, 0x111111, 1);
    // Hides the body until the first timed flyby starts.
    gameState.mysteryShip.setVisible(false);
    // Hides the canopy until the first timed flyby starts.
    gameState.mysteryShipCanopy.setVisible(false);
    // Tracks whether the mystery ship is currently onscreen.
    gameState.mysteryShipActive = false;
    // Sets the mystery ship travel speed.
    gameState.mysteryShipSpeed = 2;
    // Schedules the first mystery ship flyby.
    gameState.nextMysteryShipTime = scene.time.now + 8000;
}

// Starts a mystery ship flyby when its timer expires.
function spawnMysteryShip(scene, gameState) {
    // Prevents a second mystery ship from spawning while one is active.
    if (gameState.mysteryShipActive) { return; }
    // Waits until the scheduled flyby time has arrived.
    if (scene.time.now < gameState.nextMysteryShipTime) { return; }
    // Randomly picks the flyby direction.
    const movingRight = Phaser.Math.Between(0, 1) === 1;
    // Places the mystery ship just outside the correct screen edge.
    gameState.mysteryShip.x = movingRight ? -50 : 550;
    // Keeps the mystery ship in the bonus lane above the enemy grid.
    gameState.mysteryShip.y = 35;
    // Aligns the canopy with the body at spawn time.
    gameState.mysteryShipCanopy.x = gameState.mysteryShip.x;
    // Aligns the canopy vertically with the body at spawn time.
    gameState.mysteryShipCanopy.y = 31;
    // Sets the velocity based on the chosen direction.
    gameState.mysteryShipVelocity = movingRight ? gameState.mysteryShipSpeed : -gameState.mysteryShipSpeed;
    // Shows the mystery ship body for the flyby.
    gameState.mysteryShip.setVisible(true);
    // Shows the mystery ship canopy for the flyby.
    gameState.mysteryShipCanopy.setVisible(true);
    // Marks the mystery ship as active so update logic moves it.
    gameState.mysteryShipActive = true;
}

// Hides the mystery ship and schedules its next flyby.
function resetMysteryShip(scene, gameState) {
    // Moves the body offscreen after a hit or completed pass.
    gameState.mysteryShip.x = -50;
    // Moves the canopy offscreen with the body.
    gameState.mysteryShipCanopy.x = -50;
    // Hides the body until the next flyby.
    gameState.mysteryShip.setVisible(false);
    // Hides the canopy until the next flyby.
    gameState.mysteryShipCanopy.setVisible(false);
    // Marks the mystery ship as inactive.
    gameState.mysteryShipActive = false;
    // Schedules the next flyby with a small random delay.
    gameState.nextMysteryShipTime = scene.time.now + Phaser.Math.Between(8000, 14000);
}

// Moves the mystery ship and handles player bullet collisions with it.
function updateMysteryShip(scene, gameState) {
    // Checks whether a new flyby should begin.
    spawnMysteryShip(scene, gameState);
    // Skips movement and collision while the ship is inactive.
    if (!gameState.mysteryShipActive) { return; }
    // Moves the ship body across the top lane.
    gameState.mysteryShip.x += gameState.mysteryShipVelocity;
    // Keeps the canopy attached to the moving body.
    gameState.mysteryShipCanopy.x = gameState.mysteryShip.x;
    // Detects whether the player bullet hit the mystery ship.
    const mysteryShipHit = gameState.fireActive && Phaser.Geom.Intersects.RectangleToRectangle(gameState.bullet.getBounds(), gameState.mysteryShip.getBounds());
    // Handles score, sound, and animation when the mystery ship is hit.
    if (mysteryShipHit) {
        // Shows the explosion where the mystery ship was destroyed.
        showExplosion(scene, gameState.mysteryShip.x, gameState.mysteryShip.y, 56, 36);
        // Adds the mystery ship bonus score.
        gameState.score += 100;
        // Updates the score display after the bonus is awarded.
        gameState.scoreText.setText(`Score: ${gameState.score}`);
        // Plays the enemy destruction sound for the mystery ship.
        gameState.playEnemyDestructionSound();
        // Resets the player bullet after the hit.
        resetPlayerBullet(gameState);
        // Removes the mystery ship and starts its next timer.
        resetMysteryShip(scene, gameState);
        // Stops this update after resolving the hit.
        return;
    }
    // Checks whether the mystery ship has fully left the screen.
    const mysteryShipOffscreen = gameState.mysteryShip.x < -60 || gameState.mysteryShip.x > 560;
    // Cleans up the mystery ship after an unharmed flyby.
    if (mysteryShipOffscreen) {
        // Hides the ship and schedules the next pass.
        resetMysteryShip(scene, gameState);
    }
}

class startScene extends Phaser.Scene {
constructor (){super('StartScene');}
    preload()
    {
    // Enemy invader sprites
    this.load.image('squid', '/Squid.png'),
    this.load.image('crab','/Crab.png'),
    this.load.image('octopus','/Octopus.png')
    this.load.image('explosion','/Explosion.png')
    }

    create (){
    // Start screen text and sprites
    const clickButton = this.add.text(250, 300, 'Pres Space Button To Start Game', { fill: '#0f0' })
    .setInteractive()
    .setOrigin(0.5);
    const squid = this.add.sprite(150,100,'squid').setScale(.025)
    const crab = this.add.sprite(150,125,'crab').setScale(.025)
    const octopus = this.add.sprite(150,150,'octopus').setScale(.025)
    // Score values for each enemy sprite
    this.add.text(170,95,'= 30')
    this.add.text(170,120,'= 20')
    this.add.text(170,145, '= 10')
    this.input.keyboard.on('keydown', () => this.handleAnyKeyPress());
    }

    handleAnyKeyPress(){
    console.log('Game Started')
    this.input.keyboard.off('keydown');
    this.scene.start('gameScene');
    }
}
    
class gameScene extends Phaser.Scene{
constructor() {super('gameScene');}
preload(){
    this.load.image('squid', '/Squid.png'),
    this.load.image('crab','/Crab.png'),
    this.load.image('octopus','/Octopus.png')     
    this.load.image('player','/SpaceInvaders-Gameplay.png')
    this.load.image('explosion','/Explosion.png')
};

create(){
    createEnemies(this, gameState);
    createBarriers(this, gameState);
    // Creates the mystery ship before gameplay starts.
    createMysteryShip(this, gameState);

    this.add.text(150, 535, 'Press ESC To Quit Game', { fill: '#0f0' })
    gameState.score = 0
    gameState.scoreText = this.add.text(15,15,`Score: ${gameState.score}`)
    
    // Enemy movement
    gameState.enemyDirection = 1
    gameState.enemySpeed = 1
    
    // Player sprite and bullet sprite
    gameState.bullet = this.add.rectangle(250, 500, 5, 15, 0xffffff, 0);
    gameState.player = this.add.sprite(250, 500, 'player');
    gameState.player.setScale(2);

    // Keys for player movement and firing
    gameState.cursors = this.input.keyboard.createCursorKeys();
    gameState.fireKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    gameState.fireActive = false;
    // Makes the firing sound available to the update loop.
    gameState.playFireSound = () => playFireSound(gameState);
    // Makes the enemy destruction sound available to helper modules.
    gameState.playEnemyDestructionSound = () => playEnemyDestructionSound(gameState);
    // Makes the player destruction sound available to helper modules.
    gameState.playPlayerDestructionSound = () => playPlayerDestructionSound(gameState);
    // Makes the shared explosion animation available to helper modules.
    gameState.showExplosion = (scene, x, y, width, height) => showExplosion(scene, x, y, width, height);
    // Tracks whether the game-over reset is already in progress.
    gameState.isGameOver = false;

    // End game
    gameState.endGame = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)

    // Enemy firing
    gameState.enemyBullet = this.add.rectangle(250,100,5,15,0xffffff,0);
    gameState.enemyBulletActive = false;

    // Player lives
    gameState.lives = 3;
    gameState.livesText = this.add.text(400,15,`Lives: ${gameState.lives}`);
};

update(){
    // Stops gameplay updates while the game-over reset delay is running.
    if (gameState.isGameOver) { return; }
    // Enemy movement, firing, and collision detection
    moveEnemies(gameState)
    destroyEnemy(this, gameState)
    respawnEnemies(this, gameState)
    destroyBarrier(this, gameState);
    enemyFire(gameState);
    updateEnemyBullet(gameState);
    enemyBulletPlayerCollision(this, gameState);
    enemyBulletBarrierCollision(this, gameState);
    // Updates the timed mystery ship flyby and collision behavior.
    updateMysteryShip(this, gameState);
    
    // Bullets become transparent if fired
    if(gameState.fireKey.isDown && gameState.fireActive === false){
        gameState.bullet.fillAlpha = 1
        gameState.bullet.x = gameState.player.x
        gameState.bullet.y = gameState.player.y
        gameState.fireActive = true
        // Plays the firing sound once when a new player bullet starts.
        gameState.playFireSound();
        
    };

    // Bullets move vertically if transparent
    if(gameState.fireActive === true){
        gameState.bullet.y -= 10
    
    };

    // New bullets once offscreen
    if(gameState.bullet.y < 0){
        // Resets the hidden bullet to the player after it leaves the screen.
        resetPlayerBullet(gameState);
    };
    // Player movement and constraints
    if(gameState.cursors.left.isDown && gameState.player.x != 10){
        gameState.player.x -= 5
    };
    if(gameState.cursors.right.isDown && gameState.player.x != 490){
        gameState.player.x += 5
    }; 
    // Quit game
    if(gameState.endGame.isDown){
        this.scene.start('startScene')
    }
};
}

const config = {
    type: Phaser.AUTO,
    width: 500,
    height: 550,
    backgroundColor: '#000',
    scene: [startScene, gameScene]
};

const game = new Phaser.Game(config);