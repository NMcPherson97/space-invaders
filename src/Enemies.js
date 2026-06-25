import Phaser from 'phaser' 

function createEnemies(scene, gameState) {
    gameState.enemies = [];
    const enemyRows = [
        { key: 'squid', y: 50 },
        { key: 'crab', y: 75 },
        { key: 'crab', y: 100 },
        { key: 'octopus', y: 125 },
        { key: 'octopus', y: 150 }
    ];
    // 5 enemy rows(vertical)
    for (let r = 0; r < 5; r++) {
        const row = [];
        const rowVars = enemyRows[r];
        // 11 enemies per row(horizontal)
        for (let enemy = 0; enemy < 11; enemy++) {
            const xPos = 100 + (enemy * 30);
            const yPos = rowVars.y;
            const enemySprite = scene
                .add
                .sprite(xPos, yPos, rowVars.key)
                .setScale(0.025);

            row.push(enemySprite);
        }

        gameState.enemies.push(row);
    }
}

function moveEnemies(gameState) {
    let changeDirection = false;
    for (let r = 0; r < gameState.enemies.length; r++) {
        for (let e = 0; e < gameState.enemies[r].length; e++) {
            const enemy = gameState.enemies[r][e];
            enemy.x += gameState.enemySpeed * gameState.enemyDirection;
            if (
                enemy.x >= 490 &&
                gameState.enemyDirection === 1
            ) {
                changeDirection = true;
            }
            if (
                enemy.x <= 10 &&
                gameState.enemyDirection === -1
            ) {
                changeDirection = true;
            }
        }
    }

    if (changeDirection) {
        gameState.enemyDirection *= -1;
        for (let r = 0; r < gameState.enemies.length; r++) {
            for (let e = 0; e < gameState.enemies[r].length; e++) {
                const enemy = gameState.enemies[r][e];
                enemy.y += 10;
            }
        }
    }
}

function destroyEnemy(scene, gameState) {
    const enemyScores = {
        octopus: 10,
        crab: 20,
        squid: 30
    };

    for (const row of gameState.enemies) {

        for (const [index, enemy] of row.entries()) {
            // Ignores hidden or inactive player bullets during enemy collision checks.
            const enemyHit = gameState.fireActive && Phaser.Geom.Intersects.RectangleToRectangle(
                    gameState.bullet.getBounds(),
                    enemy.getBounds()
                );

            if (enemyHit) {
                const points = enemyScores[enemy.texture.key];
                // Stores the enemy position before the sprite is destroyed.
                const explosionX = enemy.x;
                // Stores the enemy position before the sprite is destroyed.
                const explosionY = enemy.y;
                enemy.destroy();
                row.splice(index, 1);
                gameState.score += points;
                gameState.scoreText.setText(`Score: ${gameState.score}`);
                // Plays the enemy destruction sound effect.
                gameState.playEnemyDestructionSound?.();
                // Shows the attached explosion visual at the enemy's location.
                gameState.showExplosion?.(scene, explosionX, explosionY, 42, 32);
                gameState.bullet.fillAlpha = 0;
                gameState.bullet.x = gameState.player.x;
                gameState.bullet.y = gameState.player.y;
                gameState.fireActive = false;
            break;
            }
        }
    }
}

function respawnEnemies(scene, gameState) {
    const allEmpty = gameState.enemies.every(row => row.length === 0);
    if (allEmpty) {
        // Awards one extra life for surviving a complete enemy wave.
        gameState.lives += 1;
        // Refreshes the lives label after the bonus life is added.
        gameState.livesText.setText(`Lives: ${gameState.lives}`);
        // Makes the next wave slightly faster than the cleared wave.
        gameState.enemySpeed += 0.5;
        createEnemies(scene, gameState);
    }
}


function enemyFire(gameState){
    if(gameState.enemyBulletActive){return;}
    const allEnemies = gameState.enemies.flat();
    if(allEnemies.length === 0){return;}
    const shooter = allEnemies[Math.floor(Math.random() * allEnemies.length)];

    gameState.enemyBullet.x = shooter.x;
    gameState.enemyBullet.y = shooter.y;
    gameState.enemyBullet.fillAlpha = 1;
    gameState.enemyBulletActive = true;
}

function updateEnemyBullet(gameState){
    if(gameState.enemyBulletActive){
        gameState.enemyBullet.y += 5;
        if(gameState.enemyBullet.y > 550){
            gameState.enemyBullet.fillAlpha = 0;
            gameState.enemyBulletActive = false;
        }
    }
}

function enemyBulletPlayerCollision(scene, gameState){
    // Ignores hidden or inactive enemy bullets during player collision checks.
    const playerHit = gameState.enemyBulletActive && Phaser.Geom.Intersects.RectangleToRectangle(
            gameState.enemyBullet.getBounds(),
            gameState.player.getBounds()
        );
    
    if(playerHit){
        gameState.lives--;
        gameState.livesText.setText(`Lives: ${gameState.lives}`);
        // Plays the player destruction sound effect.
        gameState.playPlayerDestructionSound?.();
        // Shows the attached explosion visual over the player ship.
        gameState.showExplosion?.(scene, gameState.player.x, gameState.player.y, 56, 40);
        gameState.enemyBullet.fillAlpha = 0;
        gameState.enemyBulletActive = false;
        
        if(gameState.lives > 0){
            gameState.player.x = 250;
            gameState.player.y = 500;
        }
        if(gameState.lives <= 0){
            // Prevents the update loop from continuing while the game-over reset is pending.
            gameState.isGameOver = true;
            // Hides the destroyed player while the explosion plays.
            gameState.player.setVisible(false);
            // Shows the game-over message before returning to the start screen.
            scene.add.text(175,275,'GAME OVER',{ fill: '#f00'});
            // Returns to the start scene after a short delay under two seconds.
            scene.time.delayedCall(1000, () => scene.scene.start('StartScene'));
        }
    }
}

function enemyBulletBarrierCollision(scene, gameState){
    for(const [index, block] of gameState.barrierBlocks.entries()){
        // Ignores hidden or inactive enemy bullets during barrier collision checks.
        const barrierHit = gameState.enemyBulletActive && Phaser.Geom.Intersects.RectangleToRectangle(
                gameState.enemyBullet.getBounds(),
                block.getBounds());

        if(barrierHit){
            block.destroy();
            gameState.barrierBlocks.splice(index, 1);
            gameState.enemyBullet.fillAlpha = 0;
            gameState.enemyBulletActive = false;
            break;
        }
    }
}

export {
    createEnemies,
    moveEnemies,
    destroyEnemy,
    respawnEnemies,
    enemyFire,
    updateEnemyBullet,
    enemyBulletPlayerCollision,
    enemyBulletBarrierCollision
};