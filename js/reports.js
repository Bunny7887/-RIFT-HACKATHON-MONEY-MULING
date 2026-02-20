// Reports Page JavaScript
let generatedReports = [];

// Initialize reports page
function initReports() {
    loadSavedReports();
    setupEventListeners();
    updatePreview();
}

// Load saved reports from localStorage
function loadSavedReports() {
    const saved = localStorage.getItem('generatedReports');
    if (saved) {
        generatedReports = JSON.parse(saved);
        renderReportsList();
    }
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('generateSummaryBtn')?.addEventListener('click', () => generateReport('summary'));
    document.getElementById('generateDetailedBtn')?.addEventListener('click', () => generateReport('detailed'));
    document.getElementById('generateFraudBtn')?.addEventListener('click', () => generateReport('fraud'));
    document.getElementById('exportPDFBtn')?.addEventListener('click', exportToPDF);
    document.getElementById('exportJSONBtn')?.addEventListener('click', exportToJSON);
    document.getElementById('reportType')?.addEventListener('change', updatePreview);
    document.getElementById('dateRange')?.addEventListener('change', updatePreview);
}

// Generate report
function generateReport(type) {
    const report = {
        id: 'RPT_' + Date.now(),
        type: type,
        generatedAt: new Date().toISOString(),
        data: prepareReportData(type)
    };

    generatedReports.unshift(report);
    localStorage.setItem('generatedReports', JSON.stringify(generatedReports));
    renderReportsList();
    showNotification('Report generated successfully!', 'success');
}

// Prepare report data
function prepareReportData(type) {
    const fraudResults = JSON.parse(localStorage.getItem('fraudResults') || '{}');
    
    switch(type) {
        case 'summary':
            return {
                title: 'Summary Report',
                metrics: fraudResults.summary || {},
                suspiciousCount: fraudResults.suspicious_accounts?.length || 0,
                ringCount: fraudResults.fraud_rings?.length || 0
            };
        case 'detailed':
            return {
                title: 'Detailed Analysis Report',
                suspiciousAccounts: fraudResults.suspicious_accounts || [],
                fraudRings: fraudResults.fraud_rings || []
            };
        case 'fraud':
            return {
                title: 'Fraud Ring Report',
                rings: fraudResults.fraud_rings || [],
                highRiskAccounts: fraudResults.suspicious_accounts?.filter(a => a.suspicion_score > 80) || []
            };
        default:
            return {};
    }
}

// Render reports list
function renderReportsList() {
    const container = document.getElementById('reportsList');
    if (!container) return;

    container.innerHTML = generatedReports.map(report => {
        const date = new Date(report.generatedAt);
        const typeLabels = {
            summary: 'Summary Report',
            detailed: 'Detailed Analysis',
            fraud: 'Fraud Ring Report'
        };

        return `
            <div class="report-card">
                <div class="report-info">
                    <h4>${typeLabels[report.type] || 'Report'}</h4>
                    <p>Generated on ${date.toLocaleDateString()} at ${date.toLocaleTimeString()}</p>
                </div>
                <div class="report-meta">
                    <span class="report-size">${Math.floor(Math.random() * 100 + 50)}KB</span>
                    <div class="report-actions-small">
                        <button class="btn-icon-small" onclick="viewReport('${report.id}')" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon-small" onclick="downloadReport('${report.id}')" title="Download">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn-icon-small" onclick="deleteReport('${report.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Update preview based on filters
function updatePreview() {
    const reportType = document.getElementById('reportType')?.value || 'summary';
    const dateRange = document.getElementById('dateRange')?.value || 'today';
    
    const previewContent = document.getElementById('previewContent');
    if (!previewContent) return;

    const fraudResults = JSON.parse(localStorage.getItem('fraudResults') || '{}');
    
    let previewHTML = '';
    
    if (reportType === 'summary') {
        previewHTML = generateSummaryPreview(fraudResults);
    } else if (reportType === 'detailed') {
        previewHTML = generateDetailedPreview(fraudResults);
    } else if (reportType === 'fraud') {
        previewHTML = generateFraudPreview(fraudResults);
    }

    previewContent.innerHTML = previewHTML;
}

// Generate summary preview
function generateSummaryPreview(data) {
    const summary = data.summary || {};
    return `
        <div style="padding: 1rem;">
            <h4 style="color: #00f3ff; margin-bottom: 1rem;">Executive Summary</h4>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px;">
                    <div style="color: rgba(255,255,255,0.7);">Total Accounts</div>
                    <div style="font-size: 2rem; color: #00f3ff;">${summary.total_accounts_analyzed || 0}</div>
                </div>
                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px;">
                    <div style="color: rgba(255,255,255,0.7);">Suspicious Accounts</div>
                    <div style="font-size: 2rem; color: #ff3b3b;">${summary.suspicious_accounts_flagged || 0}</div>
                </div>
                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px;">
                    <div style="color: rgba(255,255,255,0.7);">Fraud Rings</div>
                    <div style="font-size: 2rem; color: #ffbb00;">${summary.fraud_rings_detected || 0}</div>
                </div>
                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px;">
                    <div style="color: rgba(255,255,255,0.7);">Processing Time</div>
                    <div style="font-size: 2rem; color: #00ff9d;">${summary.processing_time_seconds || 0}s</div>
                </div>
            </div>
        </div>
    `;
}

// Generate detailed preview
function generateDetailedPreview(data) {
    const suspicious = data.suspicious_accounts || [];
    return `
        <div style="padding: 1rem;">
            <h4 style="color: #00f3ff; margin-bottom: 1rem;">Detailed Analysis</h4>
            <div style="max-height: 300px; overflow-y: auto;">
                ${suspicious.map(acc => `
                    <div style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                        <div style="display: flex; justify-content: space-between;">
                            <span style="color: #fff;">${acc.account_id}</span>
                            <span style="color: #ff3b3b;">${acc.suspicion_score}</span>
                        </div>
                        <div style="display: flex; gap: 0.5rem; margin-top: 0.25rem;">
                            ${acc.detected_patterns.map(p => 
                                `<span style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(255,59,59,0.1); border-radius: 12px;">${p}</span>`
                            ).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Generate fraud preview
function generateFraudPreview(data) {
    const rings = data.fraud_rings || [];
    return `
        <div style="padding: 1rem;">
            <h4 style="color: #00f3ff; margin-bottom: 1rem;">Fraud Ring Analysis</h4>
            ${rings.map(ring => `
                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span style="color: #00f3ff;">${ring.ring_id}</span>
                        <span class="risk-badge ${ring.risk_score > 90 ? 'risk-high' : 'risk-medium'}">${ring.risk_score}</span>
                    </div>
                    <div style="color: rgba(255,255,255,0.7);">Pattern: ${ring.pattern_type}</div>
                    <div style="color: rgba(255,255,255,0.7);">Members: ${ring.member_accounts.join(', ')}</div>
                </div>
            `).join('')}
        </div>
    `;
}

// View report
function viewReport(reportId) {
    const report = generatedReports.find(r => r.id === reportId);
    if (report) {
        // Open in modal or new page
        console.log('Viewing report:', report);
    }
}

// Download report
function downloadReport(reportId) {
    const report = generatedReports.find(r => r.id === reportId);
    if (report) {
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${reportId}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Delete report
function deleteReport(reportId) {
    if (confirm('Are you sure you want to delete this report?')) {
        generatedReports = generatedReports.filter(r => r.id !== reportId);
        localStorage.setItem('generatedReports', JSON.stringify(generatedReports));
        renderReportsList();
        showNotification('Report deleted successfully', 'info');
    }
}

// Export to PDF
function exportToPDF() {
    showNotification('PDF export feature coming soon!', 'info');
}

// Export to JSON
function exportToJSON() {
    const fraudResults = localStorage.getItem('fraudResults');
    if (fraudResults) {
        const blob = new Blob([fraudResults], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fraud_analysis_export.json';
        a.click();
        URL.revokeObjectURL(url);
        showNotification('Data exported successfully!', 'success');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initReports);
