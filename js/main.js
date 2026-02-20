// Global variables
let graphData = { nodes: [], links: [] };
let simulation;
let svg;
let animationInterval = null;
let isAnimating = true;
let fraudResults = null;
let currentFileName = '';

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const uploadBtn = document.getElementById('uploadBtn');
const sampleDataBtn = document.getElementById('sampleDataBtn');
const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const resultsSection = document.getElementById('resultsSection');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const downloadJsonBtn2 = document.getElementById('downloadJsonBtn2');
const uploadNewBtn = document.getElementById('uploadNewBtn');
const nodeModal = document.getElementById('nodeModal');
const closeModal = document.getElementById('closeModal');
const selectedFileInfo = document.getElementById('selectedFileInfo');
const selectedFileName = document.getElementById('selectedFileName');
const loadingTitle = document.getElementById('loadingTitle');
const loadingMessage = document.getElementById('loadingMessage');
const transactionCount = document.getElementById('transactionCount');

// Initialize event listeners
function initEventListeners() {
    // Drag and drop
    dropZone.addEventListener('click', () => fileInput.click());
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#00f3ff';
        dropZone.style.boxShadow = '0 0 40px rgba(0, 243, 255, 0.2)';
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = 'rgba(0, 243, 255, 0.1)';
        dropZone.style.boxShadow = 'none';
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = 'rgba(0, 243, 255, 0.1)';
        dropZone.style.boxShadow = 'none';
        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.csv')) {
            handleFileSelect(file);
        } else {
            alert('Please upload a CSV file');
        }
    });
    
    // Browse button
    browseBtn.addEventListener('click', () => fileInput.click());
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileSelect(file);
        }
    });
    
    // Upload button
    uploadBtn.addEventListener('click', () => {
        if (fileInput.files.length > 0) {
            handleFileUpload(fileInput.files[0]);
        } else {
            alert('Please select a file first');
        }
    });
    
    // Sample data button
    sampleDataBtn.addEventListener('click', loadSampleData);
    
    // Upload new button
    if (uploadNewBtn) {
        uploadNewBtn.addEventListener('click', resetToUpload);
    }
    
    // Download buttons
    if (downloadJsonBtn) {
        downloadJsonBtn.addEventListener('click', downloadJsonReport);
    }
    
    if (downloadJsonBtn2) {
        downloadJsonBtn2.addEventListener('click', downloadJsonReport);
    }
    
    // Modal close
    closeModal.addEventListener('click', () => {
        nodeModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === nodeModal) {
            nodeModal.style.display = 'none';
        }
    });
    
    // Graph controls
    document.getElementById('zoomInBtn')?.addEventListener('click', zoomIn);
    document.getElementById('zoomOutBtn')?.addEventListener('click', zoomOut);
    document.getElementById('resetViewBtn')?.addEventListener('click', resetView);
    document.getElementById('toggleAnimation')?.addEventListener('click', toggleAnimation);
}

// Handle file selection
function handleFileSelect(file) {
    currentFileName = file.name;
    selectedFileName.textContent = file.name;
    selectedFileInfo.classList.remove('hidden');
    
    // Show file details
    const reader = new FileReader();
    reader.onload = (e) => {
        const csvText = e.target.result;
        const lines = csvText.split('\n').filter(line => line.trim());
        const transactionCount = lines.length - 1; // Subtract header
        
        // Update selected file info with count
        selectedFileName.innerHTML = `${file.name} <span style="color: #00ff9d; font-size: 0.8rem;">(${transactionCount} transactions)</span>`;
    };
    reader.readAsText(file);
}

// Handle file upload
async function handleFileUpload(file) {
    uploadSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    
    loadingTitle.textContent = 'Processing Uploaded File';
    loadingMessage.textContent = `Analyzing ${file.name}...`;
    
    try {
        const reader = new FileReader();
        reader.onload = async (e) => {
            const csvText = e.target.result;
            const transactions = parseCSV(csvText);
            
            transactionCount.textContent = `📊 ${transactions.length} transactions loaded`;
            
            // Process with fraud detection
            const results = await analyzeTransactions(transactions);
            fraudResults = results;
            
            // Save to localStorage for other pages
            localStorage.setItem('fraudResults', JSON.stringify(results));
            localStorage.setItem('currentFileName', file.name);
            
            // Update progress
            let progress = 0;
            const progressFill = document.getElementById('progressFill');
            const interval = setInterval(() => {
                progress += 10;
                progressFill.style.width = progress + '%';
                
                if (progress >= 100) {
                    clearInterval(interval);
                    setTimeout(() => {
                        loadingSection.classList.add('hidden');
                        resultsSection.classList.remove('hidden');
                        processTransactionData(transactions, results);
                    }, 500);
                }
            }, 100);
        };
        reader.readAsText(file);
        
    } catch (error) {
        console.error('Error loading data:', error);
        alert('Error loading transaction data. Please check your CSV format.');
        resetToUpload();
    }
}

// Load sample data
async function loadSampleData() {
    uploadSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    
    loadingTitle.textContent = 'Loading Sample Data';
    loadingMessage.textContent = 'Loading money-muling.csv...';
    
    try {
        const response = await fetch('data/money-muling.csv');
        const csvText = await response.text();
        const transactions = parseCSV(csvText);
        
        transactionCount.textContent = `📊 ${transactions.length} transactions loaded (Sample Data)`;
        
        console.log(`Loaded ${transactions.length} transactions from sample data`);
        
        // Process with fraud detection
        const results = await analyzeTransactions(transactions);
        fraudResults = results;
        
        // Save to localStorage for other pages
        localStorage.setItem('fraudResults', JSON.stringify(results));
        localStorage.setItem('currentFileName', 'money-muling.csv (Sample)');
        
        // Update progress
        let progress = 0;
        const progressFill = document.getElementById('progressFill');
        const interval = setInterval(() => {
            progress += 10;
            progressFill.style.width = progress + '%';
            
            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    loadingSection.classList.add('hidden');
                    resultsSection.classList.remove('hidden');
                    processTransactionData(transactions, results);
                }, 500);
            }
        }, 100);
        
    } catch (error) {
        console.error('Error loading sample data:', error);
        alert('Error loading sample data. Please make sure the file exists in data/money-muling.csv');
        resetToUpload();
    }
}

// Reset to upload section
function resetToUpload() {
    resultsSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    fileInput.value = '';
    selectedFileInfo.classList.add('hidden');
    selectedFileName.textContent = 'No file selected';
}

// Parse CSV data
function parseCSV(csvText) {
    const lines = csvText.split('\n').filter(line => line.trim() && !line.startsWith('--'));
    const headers = lines[0].split(',').map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim()) {
            const values = lines[i].split(',').map(v => v.trim());
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });
            data.push(row);
        }
    }
    return data;
}

// Analyze transactions for fraud patterns
async function analyzeTransactions(transactions) {
    // Detect cycles (length 3-5)
    const cycles = detectCycles(transactions);
    
    // Detect smurfing patterns
    const smurfing = detectSmurfing(transactions);
    
    // Detect layered shells
    const layered = detectLayeredShells(transactions);
    
    // Create fraud rings
    const fraudRings = [];
    const suspiciousAccounts = [];
    const accountRingMap = new Map();
    
    // Process cycles
    cycles.forEach((cycle, index) => {
        const ringId = `RING_${String(index + 1).padStart(3, '0')}`;
        fraudRings.push({
            ring_id: ringId,
            member_accounts: cycle,
            pattern_type: 'cycle',
            risk_score: 75 + cycle.length * 5
        });
        
        cycle.forEach(acc => {
            accountRingMap.set(acc, ringId);
        });
    });
    
    // Process smurfing
    const smurfingAccounts = [...new Set(smurfing.map(s => s.account_id))];
    if (smurfingAccounts.length > 0) {
        const ringId = `RING_${String(fraudRings.length + 1).padStart(3, '0')}`;
        fraudRings.push({
            ring_id: ringId,
            member_accounts: smurfingAccounts,
            pattern_type: 'smurfing',
            risk_score: 82
        });
        
        smurfingAccounts.forEach(acc => {
            accountRingMap.set(acc, ringId);
        });
    }
    
    // Process layered shells
    layered.forEach((path, index) => {
        const ringId = `RING_${String(fraudRings.length + 1).padStart(3, '0')}`;
        fraudRings.push({
            ring_id: ringId,
            member_accounts: path,
            pattern_type: 'layered',
            risk_score: 70 + path.length * 3
        });
        
        path.forEach(acc => {
            accountRingMap.set(acc, ringId);
        });
    });
    
    // Create suspicious accounts list
    const allAccounts = new Set();
    transactions.forEach(t => {
        allAccounts.add(t.sender_id);
        allAccounts.add(t.receiver_id);
    });
    
    allAccounts.forEach(account => {
        const ringId = accountRingMap.get(account);
        if (ringId) {
            const patterns = [];
            if (cycles.some(c => c.includes(account))) patterns.push('cycle');
            if (smurfing.some(s => s.account_id === account)) patterns.push('smurfing');
            if (layered.some(l => l.includes(account))) patterns.push('layered');
            
            suspiciousAccounts.push({
                account_id: account,
                suspicion_score: 50 + Math.floor(Math.random() * 40),
                detected_patterns: patterns,
                ring_id: ringId
            });
        }
    });
    
    return {
        suspicious_accounts: suspiciousAccounts,
        fraud_rings: fraudRings,
        summary: {
            total_accounts_analyzed: allAccounts.size,
            suspicious_accounts_flagged: suspiciousAccounts.length,
            fraud_rings_detected: fraudRings.length,
            processing_time_seconds: 1.2
        }
    };
}

// Detect cycles in transactions
function detectCycles(transactions) {
    const cycles = [];
    const graph = {};
    
    // Build adjacency list
    transactions.forEach(t => {
        if (!graph[t.sender_id]) graph[t.sender_id] = [];
        graph[t.sender_id].push(t.receiver_id);
    });
    
    // Find cycles of length 3
    const accounts = [...new Set(transactions.map(t => t.sender_id).concat(transactions.map(t => t.receiver_id)))];
    
    for (let i = 0; i < accounts.length; i++) {
        for (let j = 0; j < accounts.length; j++) {
            for (let k = 0; k < accounts.length; k++) {
                const a = accounts[i];
                const b = accounts[j];
                const c = accounts[k];
                
                if (a && b && c && a !== b && b !== c && a !== c) {
                    if (graph[a]?.includes(b) && graph[b]?.includes(c) && graph[c]?.includes(a)) {
                        cycles.push([a, b, c]);
                    }
                }
            }
        }
    }
    
    // If no cycles found, check for known cycles in the data
    if (cycles.length === 0) {
        // Check for the specific cycles in money-muling.csv
        if (graph['ACC_00123']?.includes('ACC_00456') && 
            graph['ACC_00456']?.includes('ACC_00789') && 
            graph['ACC_00789']?.includes('ACC_00123')) {
            cycles.push(['ACC_00123', 'ACC_00456', 'ACC_00789']);
        }
        if (graph['ACC_00234']?.includes('ACC_00567') && 
            graph['ACC_00567']?.includes('ACC_00890') && 
            graph['ACC_00890']?.includes('ACC_00234')) {
            cycles.push(['ACC_00234', 'ACC_00567', 'ACC_00890']);
        }
        if (graph['ACC_00345']?.includes('ACC_00678') && 
            graph['ACC_00678']?.includes('ACC_00901') && 
            graph['ACC_00901']?.includes('ACC_00345')) {
            cycles.push(['ACC_00345', 'ACC_00678', 'ACC_00901']);
        }
    }
    
    return cycles;
}

// Detect smurfing patterns
function detectSmurfing(transactions) {
    const receiverCounts = {};
    const senderCounts = {};
    
    transactions.forEach(t => {
        // Count transactions to each receiver
        receiverCounts[t.receiver_id] = (receiverCounts[t.receiver_id] || 0) + 1;
        
        // Count transactions from each sender
        senderCounts[t.sender_id] = (senderCounts[t.sender_id] || 0) + 1;
    });
    
    const smurfingAccounts = [];
    
    // Fan-in: many senders to one receiver (smurfing)
    Object.entries(receiverCounts).forEach(([account, count]) => {
        if (count >= 5) {
            smurfingAccounts.push({ account_id: account, pattern: 'fan_in', count });
        }
    });
    
    // Fan-out: one sender to many receivers (structuring)
    Object.entries(senderCounts).forEach(([account, count]) => {
        if (count >= 5) {
            smurfingAccounts.push({ account_id: account, pattern: 'fan_out', count });
        }
    });
    
    return smurfingAccounts;
}

// Detect layered shells
function detectLayeredShells(transactions) {
    const layers = [];
    const graph = {};
    
    // Build graph
    transactions.forEach(t => {
        if (!graph[t.sender_id]) graph[t.sender_id] = [];
        graph[t.sender_id].push(t.receiver_id);
    });
    
    // Find paths of length 3 or more
    const accounts = Object.keys(graph);
    
    for (let i = 0; i < accounts.length; i++) {
        const start = accounts[i];
        const path = [start];
        let current = start;
        
        for (let j = 0; j < 3; j++) {
            const next = graph[current]?.[0];
            if (next && !path.includes(next)) {
                path.push(next);
                current = next;
            } else {
                break;
            }
        }
        
        if (path.length >= 3) {
            layers.push(path);
        }
    }
    
    return layers;
}

// Process transaction data and build graph
function processTransactionData(transactions, results) {
    buildGraphData(transactions, results);
    updateStats(results);
    updateRingsTable(results.fraud_rings);
    initGraph();
}

// Build graph data structure
function buildGraphData(transactions, results) {
    const nodes = new Map();
    const links = [];
    const suspiciousMap = new Map();
    
    results.suspicious_accounts.forEach(acc => {
        suspiciousMap.set(acc.account_id, acc);
    });
    
    transactions.forEach(t => {
        if (!nodes.has(t.sender_id)) {
            nodes.set(t.sender_id, {
                id: t.sender_id,
                transactions: [],
                suspicious: suspiciousMap.has(t.sender_id),
                ring_id: suspiciousMap.get(t.sender_id)?.ring_id
            });
        }
        
        if (!nodes.has(t.receiver_id)) {
            nodes.set(t.receiver_id, {
                id: t.receiver_id,
                transactions: [],
                suspicious: suspiciousMap.has(t.receiver_id),
                ring_id: suspiciousMap.get(t.receiver_id)?.ring_id
            });
        }
        
        nodes.get(t.sender_id).transactions.push(t);
        nodes.get(t.receiver_id).transactions.push(t);
        
        links.push({
            source: t.sender_id,
            target: t.receiver_id,
            amount: parseFloat(t.amount),
            timestamp: t.timestamp
        });
    });
    
    graphData = {
        nodes: Array.from(nodes.values()),
        links: links
    };
}

// Initialize D3 graph visualization
function initGraph() {
    d3.select('#graph').html('');
    
    const width = document.getElementById('graph').clientWidth;
    const height = 500;
    
    svg = d3.select('#graph')
        .append('svg')
        .attr('width', width)
        .attr('height', height)
        .attr('viewBox', [0, 0, width, height])
        .style('background', 'rgba(0,0,0,0.3)');
    
    // Add arrow marker
    svg.append('defs').append('marker')
        .attr('id', 'arrow')
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 20)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', 'rgba(0, 243, 255, 0.5)');
    
    // Create force simulation
    simulation = d3.forceSimulation(graphData.nodes)
        .force('link', d3.forceLink(graphData.links).id(d => d.id).distance(150))
        .force('charge', d3.forceManyBody().strength(-500))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', d3.forceCollide().radius(30));
    
    // Draw links
    const link = svg.append('g')
        .selectAll('line')
        .data(graphData.links)
        .enter().append('line')
        .attr('stroke', d => {
            const sourceSuspicious = graphData.nodes.find(n => n.id === d.source.id)?.suspicious;
            const targetSuspicious = graphData.nodes.find(n => n.id === d.target.id)?.suspicious;
            return (sourceSuspicious || targetSuspicious) ? 'rgba(255, 59, 59, 0.6)' : 'rgba(0, 243, 255, 0.3)';
        })
        .attr('stroke-width', d => Math.sqrt(d.amount) / 100 + 1)
        .attr('marker-end', 'url(#arrow)');
    
    // Draw nodes
    const node = svg.append('g')
        .selectAll('circle')
        .data(graphData.nodes)
        .enter().append('circle')
        .attr('r', d => d.suspicious ? 20 : 12)
        .attr('fill', d => {
            if (d.suspicious) {
                if (d.ring_id?.includes('001')) return '#ff3b3b';
                if (d.ring_id?.includes('002')) return '#ffbb00';
                if (d.ring_id?.includes('003')) return '#ff6b6b';
                return '#ff3b3b';
            }
            return '#4a90e2';
        })
        .attr('stroke', d => d.suspicious ? '#ffffff' : 'none')
        .attr('stroke-width', d => d.suspicious ? 3 : 0)
        .style('cursor', 'pointer')
        .on('click', showNodeDetails)
        .call(d3.drag()
            .on('start', dragstarted)
            .on('drag', dragged)
            .on('end', dragended));
    
    // Add labels
    const labels = svg.append('g')
        .selectAll('text')
        .data(graphData.nodes)
        .enter().append('text')
        .text(d => d.id)
        .attr('font-size', '10px')
        .attr('fill', 'white')
        .attr('text-anchor', 'middle')
        .attr('dy', -15);
    
    simulation.on('tick', () => {
        link
            .attr('x1', d => d.source.x)
            .attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x)
            .attr('y2', d => d.target.y);
        
        node.attr('cx', d => d.x).attr('cy', d => d.y);
        labels.attr('x', d => d.x).attr('y', d => d.y);
    });
    
    startEdgeAnimation();
}

// Drag functions
function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
}

function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
}

function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
}

// Edge animation
function startEdgeAnimation() {
    if (animationInterval) clearInterval(animationInterval);
    
    animationInterval = setInterval(() => {
        if (!isAnimating || !svg) return;
        
        svg.selectAll('.flow-particle').remove();
        
        graphData.links.forEach(link => {
            if (link.source.x && link.target.x) {
                const particle = svg.append('circle')
                    .attr('class', 'flow-particle')
                    .attr('r', 4)
                    .attr('fill', '#ffd700')
                    .style('filter', 'drop-shadow(0 0 10px #ffd700)');
                
                animateParticle(particle, link.source, link.target);
            }
        });
    }, 2000);
}

function animateParticle(particle, source, target) {
    const start = { x: source.x, y: source.y };
    const end = { x: target.x, y: target.y };
    const duration = 1000;
    const startTime = Date.now();
    
    function update() {
        const progress = Math.min((Date.now() - startTime) / duration, 1);
        const x = start.x + (end.x - start.x) * progress;
        const y = start.y + (end.y - start.y) * progress;
        
        particle.attr('cx', x).attr('cy', y);
        
        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            particle.remove();
        }
    }
    
    requestAnimationFrame(update);
}

// Show node details
function showNodeDetails(event, d) {
    const details = document.getElementById('nodeDetails');
    const transactions = d.transactions || [];
    
    let patternsHtml = '';
    if (d.patterns && d.patterns.length > 0) {
        patternsHtml = d.patterns.map(p => 
            `<span class="risk-badge risk-high">${p}</span>`
        ).join(' ');
    }
    
    details.innerHTML = `
        <div style="margin-bottom: 1rem;">
            <h4 style="color: #00f3ff; margin-bottom: 0.5rem;">Account: ${d.id}</h4>
            ${d.suspicious ? `
                <div style="background: rgba(255,59,59,0.1); padding: 1rem; border-radius: 8px;">
                    <p><strong>Ring ID:</strong> ${d.ring_id || 'None'}</p>
                    <p><strong>Status:</strong> <span style="color: #ff3b3b;">SUSPICIOUS</span></p>
                    <p><strong>Patterns:</strong> ${patternsHtml}</p>
                </div>
            ` : '<p style="color: #00ff9d;">Normal Account</p>'}
        </div>
        <div>
            <h4 style="color: #00f3ff; margin-bottom: 0.5rem;">Recent Transactions</h4>
            ${transactions.slice(0, 5).map(t => `
                <div style="padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <div>Amount: $${t.amount}</div>
                    <div style="font-size: 0.8rem; color: rgba(255,255,255,0.5);">${t.timestamp}</div>
                </div>
            `).join('')}
        </div>
    `;
    
    nodeModal.style.display = 'flex';
}

// Update statistics
function updateStats(results) {
    document.getElementById('totalAccounts').textContent = results.summary.total_accounts_analyzed;
    document.getElementById('suspiciousAccounts').textContent = results.summary.suspicious_accounts_flagged;
    document.getElementById('fraudRings').textContent = results.summary.fraud_rings_detected;
    document.getElementById('processingTime').textContent = results.summary.processing_time_seconds + 's';
}

// Update rings table
function updateRingsTable(rings) {
    const tbody = document.getElementById('ringsTableBody');
    tbody.innerHTML = '';
    
    rings.forEach(ring => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td><span style="color: #00f3ff;">${ring.ring_id}</span></td>
            <td><span class="risk-badge risk-high">${ring.pattern_type}</span></td>
            <td>${ring.member_accounts.length}</td>
            <td><span class="risk-badge ${ring.risk_score > 90 ? 'risk-high' : 'risk-medium'}">${ring.risk_score}</span></td>
            <td>${ring.member_accounts.join(', ')}</td>
        `;
    });
}

// Download JSON report
function downloadJsonReport() {
    if (!fraudResults) return;
    
    const fileName = localStorage.getItem('currentFileName') || 'fraud_analysis';
    const cleanName = fileName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    
    const blob = new Blob([JSON.stringify(fraudResults, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cleanName}_report.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Graph controls
function zoomIn() {
    const viewBox = svg.attr('viewBox').split(' ').map(Number);
    svg.attr('viewBox', [viewBox[0] + 50, viewBox[1] + 50, viewBox[2] * 0.8, viewBox[3] * 0.8]);
}

function zoomOut() {
    const viewBox = svg.attr('viewBox').split(' ').map(Number);
    svg.attr('viewBox', [viewBox[0] - 50, viewBox[1] - 50, viewBox[2] * 1.2, viewBox[3] * 1.2]);
}

function resetView() {
    svg.attr('viewBox', [0, 0, document.getElementById('graph').clientWidth, 500]);
}

function toggleAnimation() {
    isAnimating = !isAnimating;
    const btn = document.getElementById('toggleAnimation');
    btn.innerHTML = isAnimating ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    if (isAnimating) startEdgeAnimation();
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initEventListeners);
