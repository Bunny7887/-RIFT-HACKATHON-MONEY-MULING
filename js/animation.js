// Human Transfer Animation Module
class HumanTransferAnimation {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.width = 800;
        this.height = 300;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        
        // Human positions - 6 people on left and right
        this.humans = [
            // Left side - Senders
            { x: 100, y: 150, state: 'idle', money: 0, name: 'John (Sender)', role: 'Employee', suspicious: false, color: '#4a90e2' },
            { x: 200, y: 150, state: 'idle', money: 0, name: 'Sarah (Sender)', role: 'Freelancer', suspicious: false, color: '#4a90e2' },
            { x: 300, y: 150, state: 'idle', money: 0, name: 'Mike (Sender)', role: 'Business', suspicious: true, color: '#ff3b3b' },
            // Right side - Receivers
            { x: 500, y: 150, state: 'idle', money: 0, name: 'Alice (Receiver)', role: 'Merchant', suspicious: false, color: '#4a90e2' },
            { x: 600, y: 150, state: 'idle', money: 0, name: 'Bob (Receiver)', role: 'Investor', suspicious: true, color: '#ff3b3b' },
            { x: 700, y: 150, state: 'idle', money: 0, name: 'Carol (Receiver)', role: 'Trader', suspicious: true, color: '#ff3b3b' }
        ];
        
        // Active money transfers
        this.transfers = [];
        this.transferLog = [];
        this.fraudCount = 0;
        
        // Start animation loop
        this.animate();
        
        // Start generating random transfers
        setInterval(() => this.createNormalTransfer(), 3000);
        setInterval(() => this.createFraudTransfer(), 5000);
    }

    drawHuman(x, y, human) {
        const ctx = this.ctx;
        
        // Draw shadow
        ctx.shadowColor = human.suspicious ? 'rgba(255, 59, 59, 0.5)' : 'rgba(0, 243, 255, 0.5)';
        ctx.shadowBlur = 15;
        
        // Draw body
        ctx.beginPath();
        ctx.arc(x, y, 25, 0, Math.PI * 2);
        ctx.fillStyle = human.color;
        ctx.fill();
        
        // Draw head
        ctx.beginPath();
        ctx.arc(x, y - 35, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#f0d5b0';
        ctx.fill();
        
        // Draw eyes
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(x - 5, y - 40, 2, 0, Math.PI * 2);
        ctx.arc(x + 5, y - 40, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw mouth (frown if suspicious)
        ctx.beginPath();
        if (human.suspicious) {
            ctx.arc(x, y - 35, 6, 0, Math.PI);
        } else {
            ctx.arc(x, y - 35, 8, 0.1, Math.PI - 0.1);
        }
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw name
        ctx.shadowBlur = 0;
        ctx.font = 'bold 12px Inter';
        ctx.fillStyle = '#fff';
        ctx.fillText(human.name, x - 40, y - 60);
        
        // Draw role
        ctx.font = '10px Inter';
        ctx.fillStyle = human.suspicious ? '#ff3b3b' : '#00f3ff';
        ctx.fillText(human.role, x - 30, y - 45);
        
        // Draw money if any
        if (human.money > 0) {
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 14px Inter';
            ctx.fillText('$' + human.money, x - 15, y - 80);
        }
        
        // Draw suspicious indicator
        if (human.suspicious) {
            ctx.fillStyle = '#ff3b3b';
            ctx.font = '20px Inter';
            ctx.fillText('⚠', x + 20, y - 50);
        }
    }

    drawMoneyTransfer(transfer) {
        const ctx = this.ctx;
        const progress = (Date.now() - transfer.startTime) / transfer.duration;
        
        if (progress >= 1) {
            // Transfer complete
            this.transfers = this.transfers.filter(t => t !== transfer);
            
            // Update receiver's money
            const receiver = this.humans[transfer.receiverIndex];
            receiver.money += transfer.amount;
            
            // Add to log
            this.addToLog(transfer);
            
            // Show fraud alert
            if (transfer.suspicious) {
                this.fraudCount++;
                this.showFraudAlert(transfer);
            }
            
            return;
        }
        
        // Calculate current position
        const startX = this.humans[transfer.senderIndex].x;
        const startY = this.humans[transfer.senderIndex].y - 35;
        const endX = this.humans[transfer.receiverIndex].x;
        const endY = this.humans[transfer.receiverIndex].y - 35;
        
        const currentX = startX + (endX - startX) * progress;
        const currentY = startY + (endY - startY) * progress;
        
        // Draw money with trail
        ctx.shadowColor = transfer.suspicious ? 'rgba(255, 59, 59, 0.8)' : 'rgba(255, 215, 0, 0.8)';
        ctx.shadowBlur = 20;
        
        // Draw trail
        for (let i = 1; i <= 3; i++) {
            const trailX = currentX - (endX - startX) * 0.1 * i;
            const trailY = currentY - (endY - startY) * 0.1 * i;
            
            ctx.globalAlpha = 0.3 / i;
            ctx.fillStyle = transfer.suspicious ? '#ff3b3b' : '#ffd700';
            ctx.beginPath();
            ctx.arc(trailX, trailY, 8 - i, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.globalAlpha = 1;
        
        // Draw money bag
        ctx.fillStyle = transfer.suspicious ? '#ff3b3b' : '#ffd700';
        ctx.beginPath();
        ctx.ellipse(currentX, currentY, 15, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw dollar sign
        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px Inter';
        ctx.fillText('$', currentX - 7, currentY + 5);
        
        // Draw amount
        ctx.font = 'bold 12px Inter';
        ctx.fillStyle = '#fff';
        ctx.fillText('$' + transfer.amount, currentX - 20, currentY - 20);
        
        // Draw suspicious indicator
        if (transfer.suspicious) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px Inter';
            ctx.fillText('⚠', currentX + 20, currentY - 15);
        }
    }

    createNormalTransfer() {
        const senderIndex = Math.floor(Math.random() * 3); // Left side (0-2)
        const receiverIndex = 3 + Math.floor(Math.random() * 3); // Right side (3-5)
        const amount = Math.floor(Math.random() * 900) + 100;
        
        this.transfers.push({
            senderIndex,
            receiverIndex,
            amount,
            suspicious: false,
            startTime: Date.now(),
            duration: 2000
        });
    }

    createFraudTransfer() {
        // Create fraudulent transfers (cycles, smurfing, layered)
        const fraudType = Math.floor(Math.random() * 3);
        
        if (fraudType === 0) {
            // Cycle pattern
            this.createCycleTransfer();
        } else if (fraudType === 1) {
            // Smurfing pattern
            this.createSmurfingTransfer();
        } else {
            // Layered pattern
            this.createLayeredTransfer();
        }
    }

    createCycleTransfer() {
        // Mike (index 2) -> Bob (index 4) -> Carol (index 5) -> Mike (index 2)
        const cycle = [2, 4, 5, 2];
        
        for (let i = 0; i < cycle.length - 1; i++) {
            setTimeout(() => {
                this.transfers.push({
                    senderIndex: cycle[i],
                    receiverIndex: cycle[i + 1],
                    amount: 5000,
                    suspicious: true,
                    pattern: 'cycle',
                    startTime: Date.now(),
                    duration: 1500
                });
            }, i * 800);
        }
    }

    createSmurfingTransfer() {
        // Multiple small transfers to Bob (index 4)
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                this.transfers.push({
                    senderIndex: i, // John, Sarah, Mike
                    receiverIndex: 4, // Bob
                    amount: Math.floor(Math.random() * 300) + 200,
                    suspicious: true,
                    pattern: 'smurfing',
                    startTime: Date.now(),
                    duration: 1000
                });
            }, i * 400);
        }
    }

    createLayeredTransfer() {
        // John (0) -> Alice (3) -> Bob (4) -> Carol (5)
        const layers = [0, 3, 4, 5];
        
        for (let i = 0; i < layers.length - 1; i++) {
            setTimeout(() => {
                this.transfers.push({
                    senderIndex: layers[i],
                    receiverIndex: layers[i + 1],
                    amount: 3000,
                    suspicious: true,
                    pattern: 'layered',
                    startTime: Date.now(),
                    duration: 1200
                });
            }, i * 600);
        }
    }

    addToLog(transfer) {
        const logEntry = {
            time: new Date().toLocaleTimeString(),
            sender: this.humans[transfer.senderIndex].name,
            receiver: this.humans[transfer.receiverIndex].name,
            amount: transfer.amount,
            suspicious: transfer.suspicious,
            pattern: transfer.pattern || 'normal'
        };
        
        this.transferLog.unshift(logEntry);
        if (this.transferLog.length > 8) {
            this.transferLog.pop();
        }
        
        this.updateLogDisplay();
    }

    updateLogDisplay() {
        const logEntries = document.getElementById('logEntries');
        if (!logEntries) return;
        
        logEntries.innerHTML = this.transferLog.map(entry => {
            let icon = '';
            if (entry.pattern === 'cycle') icon = '🔄';
            else if (entry.pattern === 'smurfing') icon = '💰';
            else if (entry.pattern === 'layered') icon = '📦';
            
            return `
                <div class="log-entry ${entry.suspicious ? 'suspicious' : ''}">
                    <span class="log-time">${entry.time}</span>
                    <span class="log-transfer">
                        ${entry.sender.split(' ')[0]} → ${entry.receiver.split(' ')[0]}
                    </span>
                    <span class="log-amount">$${entry.amount}</span>
                    ${entry.suspicious ? `<span class="pattern-icon">${icon}</span>` : ''}
                </div>
            `;
        }).join('');
        
        // Update fraud alert
        const fraudAlert = document.getElementById('fraudAlert');
        if (fraudAlert) {
            if (this.fraudCount > 0) {
                fraudAlert.style.display = 'flex';
                fraudAlert.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <span>Fraud Detected: ${this.fraudCount}</span>`;
            }
        }
    }

    showFraudAlert(transfer) {
        const alert = document.createElement('div');
        alert.className = 'fraud-alert-popup';
        alert.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <div>
                <strong>${transfer.pattern.toUpperCase()} Pattern!</strong><br>
                $${transfer.amount} transfer detected
            </div>
        `;
        
        document.querySelector('.animation-container')?.appendChild(alert);
        
        setTimeout(() => {
            alert.classList.add('fade-out');
            setTimeout(() => alert.remove(), 500);
        }, 3000);
    }

    animate() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // Draw connection lines
        this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.2)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 5]);
        
        for (let i = 0; i < 3; i++) {
            for (let j = 3; j < 6; j++) {
                this.ctx.beginPath();
                this.ctx.moveTo(this.humans[i].x + 25, this.humans[i].y - 35);
                this.ctx.lineTo(this.humans[j].x - 25, this.humans[j].y - 35);
                this.ctx.stroke();
            }
        }
        
        this.ctx.setLineDash([]);
        
        // Draw all humans
        this.humans.forEach(human => {
            this.drawHuman(human.x, human.y, human);
        });
        
        // Draw active transfers
        this.transfers.forEach(transfer => {
            this.drawMoneyTransfer(transfer);
        });
        
        // Continue animation
        requestAnimationFrame(() => this.animate());
    }
}

// Initialize animation when page loads
let animation = null;

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        animation = new HumanTransferAnimation('humanCanvas');
    }, 1000);
});
