const App = {
    // State
    participantCount: 4,
    participants: [],
    results: [],
    ladderData: [], // Stores horizontal bars
    paths: [], // Pre-calculated paths
    isAnimationRunning: false,

    // Config
    canvasWidth: 800,
    canvasHeight: 500,
    ladderPadding: 100, // Top/Bottom padding for names
    vLineSpacing: 0, // Calculated dynamically

    // DOM Elements
    elements: {
        app: document.getElementById('app'),
        setupSection: document.getElementById('setup-section'),
        entrySection: document.getElementById('entry-section'),
        ladderSection: document.getElementById('ladder-section'),
        participantCountInput: document.getElementById('participant-count'),
        btnMinus: document.getElementById('count-minus'),
        btnPlus: document.getElementById('count-plus'),
        btnStartSetup: document.getElementById('btn-start-setup'),
        btnAutoFill: document.getElementById('btn-auto-fill'),
        btnBackSetup: document.getElementById('btn-back-setup'),
        btnGenerateLadder: document.getElementById('btn-generate-ladder'),
        btnReset: document.getElementById('btn-reset'),
        btnShowAll: document.getElementById('btn-show-all'),
        entryContainer: document.getElementById('entry-container'),
        canvas: document.getElementById('ladder-canvas'),
        overlay: document.getElementById('ladder-overlay'),
        modal: document.getElementById('result-modal'),
        resultName: document.getElementById('result-name'),
        resultValue: document.getElementById('result-value'),
        btnCloseModal: document.getElementById('btn-close-modal'),
    },

    init() {
        this.ctx = this.elements.canvas.getContext('2d');
        this.setupEventListeners();
        this.resizeCanvas();
    },

    resizeCanvas() {
        const containerWidth = Math.min(window.innerWidth - 40, 800);
        this.canvasWidth = containerWidth;
        this.elements.canvas.width = this.canvasWidth;
        this.elements.canvas.height = this.canvasHeight;
        
        if (!this.elements.ladderSection.classList.contains('hidden')) {
            this.drawLadder();
        }
    },

    setupEventListeners() {
        // Participant Count
        this.elements.btnMinus.addEventListener('click', () => {
            if (this.participantCount > 2) {
                this.participantCount--;
                this.elements.participantCountInput.value = this.participantCount;
            }
        });
        this.elements.btnPlus.addEventListener('click', () => {
            if (this.participantCount < 12) {
                this.participantCount++;
                this.elements.participantCountInput.value = this.participantCount;
            }
        });

        // Navigation
        this.elements.btnStartSetup.addEventListener('click', () => this.showEntrySection());
        this.elements.btnBackSetup.addEventListener('click', () => this.showSetupSection());
        this.elements.btnGenerateLadder.addEventListener('click', () => this.generateLadder());
        this.elements.btnReset.addEventListener('click', () => this.showSetupSection());
        this.elements.btnAutoFill.addEventListener('click', () => this.autoFillData());
        this.elements.btnShowAll.addEventListener('click', () => this.showAllResults());

        // Modal
        this.elements.btnCloseModal.addEventListener('click', () => {
            this.elements.modal.classList.add('hidden');
        });

        window.addEventListener('resize', () => this.resizeCanvas());
    },

    showSetupSection() {
        this.elements.setupSection.classList.remove('hidden');
        this.elements.entrySection.classList.add('hidden');
        this.elements.ladderSection.classList.add('hidden');
    },

    showEntrySection() {
        this.elements.setupSection.classList.add('hidden');
        this.elements.entrySection.classList.remove('hidden');
        this.elements.ladderSection.classList.add('hidden');
        this.createEntryRows();
    },

    createEntryRows() {
        this.elements.entryContainer.innerHTML = '';
        for (let i = 0; i < this.participantCount; i++) {
            const row = document.createElement('div');
            row.className = 'entry-row';
            row.innerHTML = `
                <label>참가자 ${i + 1}</label>
                <input type="text" class="participant-name" placeholder="이름" value="${i + 1}. 플레이어 ${i + 1}">
                <input type="text" class="participant-result" placeholder="결과" value="">
            `;
            this.elements.entryContainer.appendChild(row);
        }
    },

    autoFillData() {
        const names = document.querySelectorAll('.participant-name');
        const results = document.querySelectorAll('.participant-result');
        const sampleResults = ['당첨!', '꽝', '꽝', '선물', '심부름', '커피쏘기', '꽝', '1등', '2등', '3등', '간식타임', '벌칙'];
        
        names.forEach((inp, i) => inp.value = `${i + 1}. 플레이어 ${i + 1}`);
        results.forEach((inp, i) => {
            inp.value = `${i + 1}. ${sampleResults[i % sampleResults.length]}`;
        });
    },

    generateLadder() {
        const nameInputs = document.querySelectorAll('.participant-name');
        const resultInputs = document.querySelectorAll('.participant-result');
        
        this.participants = Array.from(nameInputs).map(inp => inp.value || '무명');
        this.results = Array.from(resultInputs).map(inp => inp.value || '내용없음');

        // Randomly generate bars
        this.ladderData = [];
        const levels = 15; // Vertical steps
        for (let i = 0; i < levels; i++) {
            const levelBars = [];
            for (let j = 0; j < this.participantCount - 1; j++) {
                // Rules: Randomly place a bar, but not next to another bar in the same level
                if (Math.random() > 0.6) {
                    if (j === 0 || levelBars[j-1] === 0) {
                        levelBars.push(1); // Bar exists
                    } else {
                        levelBars.push(0);
                    }
                } else {
                    levelBars.push(0);
                }
            }
            this.ladderData.push(levelBars);
        }

        this.calculatePaths();
        
        this.elements.entrySection.classList.add('hidden');
        this.elements.ladderSection.classList.remove('hidden');
        this.drawLadder();
        this.createOverlayTags();
    },

    calculatePaths() {
        this.paths = [];
        const levels = this.ladderData.length;
        
        for (let startIdx = 0; startIdx < this.participantCount; startIdx++) {
            let currentX = startIdx;
            const pathCoordinates = [{ x: currentX, y: 0 }];

            for (let level = 0; level < levels; level++) {
                // Check right
                if (currentX < this.participantCount - 1 && this.ladderData[level][currentX] === 1) {
                    pathCoordinates.push({ x: currentX, level, type: 'horizontal-right' });
                    currentX++;
                    pathCoordinates.push({ x: currentX, level, type: 'vertical-after-right' });
                } 
                // Check left
                else if (currentX > 0 && this.ladderData[level][currentX - 1] === 1) {
                    pathCoordinates.push({ x: currentX, level, type: 'horizontal-left' });
                    currentX--;
                    pathCoordinates.push({ x: currentX, level, type: 'vertical-after-left' });
                }
            }
            
            pathCoordinates.push({ x: currentX, y: 1 }); // End
            this.paths[startIdx] = {
                startX: startIdx,
                endX: currentX,
                coords: pathCoordinates
            };
        }
    },

    drawLadder() {
        const ctx = this.ctx;
        const width = this.canvasWidth;
        const height = this.canvasHeight;
        const count = this.participantCount;
        const padding = this.ladderPadding;
        
        ctx.clearRect(0, 0, width, height);
        
        this.vLineSpacing = (width - 100) / (count - 1);
        const offsetX = 50;
        const vHeight = height - (padding * 2);
        const levelHeight = vHeight / (this.ladderData.length);

        // Draw Vertical Lines
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#475569';
        
        for (let i = 0; i < count; i++) {
            const x = offsetX + (i * this.vLineSpacing);
            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, height - padding);
            ctx.stroke();
        }

        // Draw Horizontal Bars
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#475569';
        this.ladderData.forEach((levelBars, levelIdx) => {
            const y = padding + (levelIdx + 0.5) * levelHeight;
            levelBars.forEach((hasBar, barIdx) => {
                if (hasBar) {
                    const xStart = offsetX + (barIdx * this.vLineSpacing);
                    const xEnd = offsetX + ((barIdx + 1) * this.vLineSpacing);
                    ctx.beginPath();
                    ctx.moveTo(xStart, y);
                    ctx.lineTo(xEnd, y);
                    ctx.stroke();
                }
            });
        });
    },

    createOverlayTags() {
        this.elements.overlay.innerHTML = '';
        const offsetX = 50;
        
        // Top Tags (Names)
        this.participants.forEach((name, i) => {
            const tag = document.createElement('div');
            tag.className = 'ladder-name-tag name-tag-top';
            tag.textContent = `${i + 1}. ${name}`;
            tag.style.left = `${offsetX + (i * this.vLineSpacing)}px`;
            tag.addEventListener('click', () => this.animateClimb(i));
            this.elements.overlay.appendChild(tag);
        });

        // Bottom Tags (Results)
        this.results.forEach((result, i) => {
            const tag = document.createElement('div');
            tag.className = 'ladder-name-tag name-tag-bottom';
            tag.textContent = `${i + 1}. ${result}`;
            tag.style.left = `${offsetX + (i * this.vLineSpacing)}px`;
            this.elements.overlay.appendChild(tag);
        });
    },

    animateClimb(startIdx) {
        if (this.isAnimationRunning) return;
        this.isAnimationRunning = true;

        const path = this.paths[startIdx];
        const ctx = this.ctx;
        const padding = this.ladderPadding;
        const offsetX = 50;
        const vHeight = this.canvasHeight - (padding * 2);
        const levelHeight = vHeight / (this.ladderData.length);
        
        let currentStep = 0;
        const speed = 5; // Pixels per frame

        const getCoord = (p) => {
            const baseX = offsetX + (p.x * this.vLineSpacing);
            if (p.y === 0) return { x: baseX, y: padding };
            if (p.y === 1) return { x: baseX, y: this.canvasHeight - padding };
            
            const baseY = padding + (p.level + 0.5) * levelHeight;
            return { x: baseX, y: baseY };
        };

        let currentPos = getCoord(path.coords[0]);
        let targetIdx = 1;

        const animate = () => {
            if (targetIdx >= path.coords.length) {
                this.isAnimationRunning = false;
                this.showResult(startIdx);
                return;
            }

            const targetPos = getCoord(path.coords[targetIdx]);
            const dx = targetPos.x - currentPos.x;
            const dy = targetPos.y - currentPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < speed) {
                currentPos = targetPos;
                targetIdx++;
            } else {
                currentPos.x += (dx / distance) * speed;
                currentPos.y += (dy / distance) * speed;
            }

            // Draw Path
            this.drawLadder(); // Redraw base
            
            // Draw Highlighted Path
            ctx.beginPath();
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#38bdf8';
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#38bdf8';
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            
            ctx.moveTo(getCoord(path.coords[0]).x, getCoord(path.coords[0]).y);
            for (let i = 1; i < targetIdx; i++) {
                const p = getCoord(path.coords[i]);
                ctx.lineTo(p.x, p.y);
            }
            ctx.lineTo(currentPos.x, currentPos.y);
            ctx.stroke();
            
            // Reset shadow for character
            ctx.shadowBlur = 0;
            
            // Draw Character Circle
            ctx.beginPath();
            ctx.arc(currentPos.x, currentPos.y, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();

            requestAnimationFrame(animate);
        };

        animate();
    },

    showResult(startIdx) {
        const path = this.paths[startIdx];
        const result = this.results[path.endX];
        const name = this.participants[startIdx];

        this.elements.resultName.textContent = name;
        this.elements.resultValue.textContent = result;
        this.elements.modal.classList.remove('hidden');
    },

    showAllResults() {
        if (this.isAnimationRunning) return;
        
        const ctx = this.ctx;
        const padding = this.ladderPadding;
        const offsetX = 50;
        const colors = ['#38bdf8', '#c084fc', '#2dd4bf', '#fb923c', '#f472b6', '#34d399', '#60a5fa', '#a78bfa', '#f87171', '#fbbf24', '#e879f9', '#4ade80'];

        this.drawLadder(); // Base ladder

        this.paths.forEach((path, idx) => {
            ctx.beginPath();
            ctx.lineWidth = 3;
            ctx.strokeStyle = colors[idx % colors.length];
            ctx.globalAlpha = 0.8;
            
            const startPoint = this.getCanvasCoord(path.coords[0]);
            ctx.moveTo(startPoint.x, startPoint.y);
            
            for (let i = 1; i < path.coords.length; i++) {
                const p = this.getCanvasCoord(path.coords[i]);
                ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
        });
        
        ctx.globalAlpha = 1.0;
        
        // Show summary alert/modal
        const summary = this.paths.map((p, i) => `${i + 1}. ${this.participants[i]} → ${this.results[p.endX]}`).join('\n');
        alert('전체 결과:\n\n' + summary);
    },

    getCanvasCoord(p) {
        const padding = this.ladderPadding;
        const offsetX = 50;
        const vHeight = this.canvasHeight - (padding * 2);
        const levelHeight = vHeight / (this.ladderData.length);
        const baseX = offsetX + (p.x * this.vLineSpacing);
        
        if (p.y === 0) return { x: baseX, y: padding };
        if (p.y === 1) return { x: baseX, y: this.canvasHeight - padding };
        
        const baseY = padding + (p.level + 0.5) * levelHeight;
        return { x: baseX, y: baseY };
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
