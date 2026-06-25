// Bullets become transparent if fired
if(gameState.fireKey.isDown && gameState.fireActive === false){
    gameState.bullet.fillAlpha = 1
    gameState.bullet.x = gameState.player.x
    gameState.bullet.y = gameState.player.y
    gameState.fireActive = true
};

// Bullets move vertically if transparent
if(gameState.fireActive === true){
    gameState.bullet.y -= 10
};

// New bullets once offscreen
if(gameState.bullet.y < 0){
    gameState.bullet.fillAlpha = 0
    gameState.bullet.x = gameState.player.x
    gameState.bullet.y = gameState.player.y
    gameState.fireActive = false
};
// Player movement and constraints
if(gameState.cursors.left.isDown && gameState.player.x != 10){
    gameState.player.x -= 2
};
if(gameState.cursors.right.isDown && gameState.player.x != 490){
    gameState.player.x += 2
}; 