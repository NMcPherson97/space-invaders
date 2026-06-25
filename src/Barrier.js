import Phaser from 'phaser';

function createBarriers(scene, gameState){
    gameState.barrierBlocks = [];
    for (let barrier = 0; barrier < 4; barrier++) {
        const startX = 50 + (barrier * 115);
        const startY = 425;
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col < 8; col++) {
                if (
                    row >= 3 &&
                    col >= 3 &&
                    col <= 4
                ) {
                    continue;
                }

                const block = scene.add.rectangle(
                    startX + (col * 8),
                    startY + (row * 8),
                    8,
                    8,
                    0x00aa00
                );

                gameState.barrierBlocks.push(block);
            }
        }
    }
}

function destroyBarrier(scene, gameState){
    for (const [index, block] of gameState.barrierBlocks.entries()) {
        const barrierHit =
            Phaser.Geom.Intersects.RectangleToRectangle(
                gameState.bullet.getBounds(),
                block.getBounds()
            );
        if (barrierHit) {
            block.destroy();
            gameState.barrierBlocks.splice(index, 1);
            gameState.bullet.fillAlpha = 0;
            gameState.bullet.x = gameState.player.x;
            gameState.bullet.y = gameState.player.y;
            gameState.fireActive = false;
            break;
        }
    }
}

export {
    createBarriers,
    destroyBarrier
};