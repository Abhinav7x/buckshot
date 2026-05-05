// Manages the player's state, including position, direction, and camera plane.

export class Player {
    constructor(x, y, dirX, dirY, planeX, planeY) {
        // Position vector
        this.x = x;
        this.y = y;
        
        // Direction vector
        this.dirX = dirX;
        this.dirY = dirY;

        // Camera plane (must be perpendicular to the direction vector)
        // The ratio of length between dir and plane vectors determines the FOV.
        // FOV = 2 * atan(len(plane) / len(dir)). Default is 66 degrees (0.66 planeX for 1.0 dir)
        this.planeX = planeX;
        this.planeY = planeY;

        // Rotation and movement speed
        this.moveSpeed = 0.05;
        this.rotSpeed = 0.03;
    }

    // We don't need keyboard input for this game,
    // but these methods are kept for potential future use or debugging.
    // Camera will be controlled via animations (GSAP).

    rotate(angle) {
        const oldDirX = this.dirX;
        this.dirX = this.dirX * Math.cos(angle) - this.dirY * Math.sin(angle);
        this.dirY = oldDirX * Math.sin(angle) + this.dirY * Math.cos(angle);
        
        const oldPlaneX = this.planeX;
        this.planeX = this.planeX * Math.cos(angle) - this.planeY * Math.sin(angle);
        this.planeY = oldPlaneX * Math.sin(angle) + this.planeY * Math.cos(angle);
    }
}
