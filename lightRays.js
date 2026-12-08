class LightRays {
    constructor(container, options = {}) {
        this.container = container;
        this.options = {
            raysOrigin: options.raysOrigin || 'top-center',
            raysColor: options.raysColor || '#00ffff',
            raysSpeed: options.raysSpeed || 1.5,
            lightSpread: options.lightSpread || 0.8,
            rayLength: options.rayLength || 1.2,
            followMouse: options.followMouse !== false,
            mouseInfluence: options.mouseInfluence || 0.1,
            noiseAmount: options.noiseAmount || 0.1,
            distortion: options.distortion || 0.05
        };
        
        this.canvas = null;
        this.ctx = null;
        this.animationId = null;
        this.mouse = { x: 0.5, y: 0.5 };
        this.smoothMouse = { x: 0.5, y: 0.5 };
        this.time = 0;
        this.isRunning = false;
        
        this.init();
    }
    
    init() {
        try {
            this.createCanvas();
            this.bindEvents();
            this.startAnimation();
        } catch (error) {
            console.error('Error initializing LightRays:', error);
        }
    }
    
    createCanvas() {
        this.canvas = document.createElement('canvas');
        this.canvas.style.position = 'absolute';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '1';
        
        this.container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        if (!this.container || !this.canvas) return;
        
        const rect = this.container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        }
    }
    
    bindEvents() {
        if (this.options.followMouse) {
            this.container.addEventListener('mousemove', (e) => {
                const rect = this.container.getBoundingClientRect();
                this.mouse.x = (e.clientX - rect.left) / rect.width;
                this.mouse.y = (e.clientY - rect.top) / rect.height;
            });
        }
    }
    
    getRayOrigin() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const outside = 0.2;
        
        switch (this.options.raysOrigin) {
            case 'top-left':
                return { x: 0, y: -outside * h, dirX: 0, dirY: 1 };
            case 'top-right':
                return { x: w, y: -outside * h, dirX: 0, dirY: 1 };
            case 'left':
                return { x: -outside * w, y: 0.5 * h, dirX: 1, dirY: 0 };
            case 'right':
                return { x: (1 + outside) * w, y: 0.5 * h, dirX: -1, dirY: 0 };
            case 'bottom-left':
                return { x: 0, y: (1 + outside) * h, dirX: 0, dirY: -1 };
            case 'bottom-center':
                return { x: 0.5 * w, y: (1 + outside) * h, dirX: 0, dirY: -1 };
            case 'bottom-right':
                return { x: w, y: (1 + outside) * h, dirX: 0, dirY: -1 };
            default: // top-center
                return { x: 0.5 * w, y: -outside * h, dirX: 0, dirY: 1 };
        }
    }
    
    noise(x, y) {
        return (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453123) % 1;
    }
    
    startAnimation() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.animate();
    }
    
    stopAnimation() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    animate() {
        if (!this.isRunning || !this.ctx || !this.canvas) return;
        
        try {
            this.time += this.options.raysSpeed * 0.016;
            
            const raySource = this.getRayOrigin();
            let finalRayDir = { ...raySource };
            
            if (this.options.followMouse && this.options.mouseInfluence > 0) {
                const smoothing = 0.92;
                this.smoothMouse.x = this.smoothMouse.x * smoothing + this.mouse.x * (1 - smoothing);
                this.smoothMouse.y = this.smoothMouse.y * smoothing + this.mouse.y * (1 - smoothing);
                
                const mouseScreenX = this.smoothMouse.x * this.canvas.width;
                const mouseScreenY = this.smoothMouse.y * this.canvas.height;
                
                const mouseDirX = mouseScreenX - raySource.x;
                const mouseDirY = mouseScreenY - raySource.y;
                const mouseDist = Math.sqrt(mouseDirX * mouseDirX + mouseDirY * mouseDirY);
                
                if (mouseDist > 0) {
                    finalRayDir.dirX = (raySource.dirX * (1 - this.options.mouseInfluence) + 
                                       (mouseDirX / mouseDist) * this.options.mouseInfluence);
                    finalRayDir.dirY = (raySource.dirY * (1 - this.options.mouseInfluence) + 
                                       (mouseDirY / mouseDist) * this.options.mouseInfluence);
                }
            }
            
            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Create gradient for rays
            const gradient = this.ctx.createRadialGradient(
                raySource.x, raySource.y, 0,
                raySource.x, raySource.y, this.canvas.width * this.options.rayLength
            );
            
            const color = this.hexToRgb(this.options.raysColor);
            gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, 0.6)`);
            gradient.addColorStop(0.3, `rgba(${color.r}, ${color.g}, ${color.b}, 0.4)`);
            gradient.addColorStop(0.7, `rgba(${color.r}, ${color.g}, ${color.b}, 0.2)`);
            gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
            
            // Draw rays
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            
            const numRays = 12;
            const angleStep = (Math.PI * 2) / numRays;
            
            for (let i = 0; i < numRays; i++) {
                const angle = i * angleStep + this.time * 0.3;
                const rayX = raySource.x + Math.cos(angle) * this.canvas.width * this.options.rayLength;
                const rayY = raySource.y + Math.sin(angle) * this.canvas.width * this.options.rayLength;
                
                if (i === 0) {
                    this.ctx.moveTo(rayX, rayY);
                } else {
                    this.ctx.lineTo(rayX, rayY);
                }
            }
            
            this.ctx.closePath();
            this.ctx.fill();
            
            // Add noise effect
            if (this.options.noiseAmount > 0) {
                this.ctx.globalCompositeOperation = 'multiply';
                this.ctx.fillStyle = `rgba(255, 255, 255, ${this.options.noiseAmount * 0.05})`;
                
                for (let x = 0; x < this.canvas.width; x += 8) {
                    for (let y = 0; y < this.canvas.height; y += 8) {
                        const noiseVal = this.noise(x * 0.01 + this.time * 0.1, y * 0.01 + this.time * 0.1);
                        if (noiseVal > 0.8) {
                            this.ctx.fillRect(x, y, 3, 3);
                        }
                    }
                }
                this.ctx.globalCompositeOperation = 'source-over';
            }
            
            if (this.isRunning) {
                this.animationId = requestAnimationFrame(() => this.animate());
            }
        } catch (error) {
            console.error('Error in animation loop:', error);
            this.stopAnimation();
        }
    }
    
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 255, b: 255 };
    }
    
    destroy() {
        this.stopAnimation();
        if (this.canvas && this.canvas.parentNode) {
            this.canvas.parentNode.removeChild(this.canvas);
        }
    }
}
