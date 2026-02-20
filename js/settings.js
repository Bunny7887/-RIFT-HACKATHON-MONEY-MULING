// Settings Page JavaScript
let settings = {
    general: {
        systemName: 'FinForensics',
        autoRefresh: true,
        refreshInterval: 30,
        theme: 'dark',
        animations: true
    },
    detection: {
        cycleDetection: true,
        smurfingDetection: true,
        layeredDetection: true,
        minCycleLength: 3,
        maxCycleLength: 5,
        smurfingThreshold: 5,
        timeWindow: 72,
        riskThreshold: 30
    },
    notifications: {
        emailAlerts: false,
        fraudAlerts: true,
        dailyReports: false,
        alertEmail: '',
        slackWebhook: ''
    },
    api: {
        apiKey: 'sk_' + Math.random().toString(36).substr(2, 16),
        apiEndpoint: 'http://localhost:5000',
        rateLimit: 100
    }
};

// Initialize settings page
function initSettings() {
    loadSettings();
    setupEventListeners();
    updateUI();
    setupColorPicker();
}

// Load settings from localStorage
function loadSettings() {
    const saved = localStorage.getItem('appSettings');
    if (saved) {
        settings = JSON.parse(saved);
    }
}

// Save settings to localStorage
function saveSettings() {
    localStorage.setItem('appSettings', JSON.stringify(settings));
    showNotification('Settings saved successfully!', 'success');
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.settings-nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            document.querySelectorAll('.settings-nav-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('.settings-section').forEach(s => s.classList.remove('active'));
            
            item.classList.add('active');
            const section = document.getElementById(item.dataset.section);
            if (section) section.classList.add('active');
        });
    });

    // General settings
    document.getElementById('systemName')?.addEventListener('change', (e) => {
        settings.general.systemName = e.target.value;
        saveSettings();
    });

    document.getElementById('autoRefresh')?.addEventListener('change', (e) => {
        settings.general.autoRefresh = e.target.checked;
        saveSettings();
    });

    document.getElementById('refreshInterval')?.addEventListener('change', (e) => {
        settings.general.refreshInterval = parseInt(e.target.value);
        saveSettings();
    });

    document.getElementById('animations')?.addEventListener('change', (e) => {
        settings.general.animations = e.target.checked;
        saveSettings();
    });

    // Detection settings
    document.getElementById('cycleDetection')?.addEventListener('change', (e) => {
        settings.detection.cycleDetection = e.target.checked;
        saveSettings();
    });

    document.getElementById('smurfingDetection')?.addEventListener('change', (e) => {
        settings.detection.smurfingDetection = e.target.checked;
        saveSettings();
    });

    document.getElementById('layeredDetection')?.addEventListener('change', (e) => {
        settings.detection.layeredDetection = e.target.checked;
        saveSettings();
    });

    document.getElementById('minCycleLength')?.addEventListener('change', (e) => {
        settings.detection.minCycleLength = parseInt(e.target.value);
        document.getElementById('minCycleValue').textContent = e.target.value;
        saveSettings();
    });

    document.getElementById('maxCycleLength')?.addEventListener('change', (e) => {
        settings.detection.maxCycleLength = parseInt(e.target.value);
        document.getElementById('maxCycleValue').textContent = e.target.value;
        saveSettings();
    });

    document.getElementById('smurfingThreshold')?.addEventListener('change', (e) => {
        settings.detection.smurfingThreshold = parseInt(e.target.value);
        document.getElementById('thresholdValue').textContent = e.target.value;
        saveSettings();
    });

    document.getElementById('timeWindow')?.addEventListener('change', (e) => {
        settings.detection.timeWindow = parseInt(e.target.value);
        document.getElementById('timeWindowValue').textContent = e.target.value;
        saveSettings();
    });

    document.getElementById('riskThreshold')?.addEventListener('change', (e) => {
        settings.detection.riskThreshold = parseInt(e.target.value);
        document.getElementById('riskValue').textContent = e.target.value;
        saveSettings();
    });

    // Notification settings
    document.getElementById('emailAlerts')?.addEventListener('change', (e) => {
        settings.notifications.emailAlerts = e.target.checked;
        saveSettings();
    });

    document.getElementById('fraudAlerts')?.addEventListener('change', (e) => {
        settings.notifications.fraudAlerts = e.target.checked;
        saveSettings();
    });

    document.getElementById('dailyReports')?.addEventListener('change', (e) => {
        settings.notifications.dailyReports = e.target.checked;
        saveSettings();
    });

    document.getElementById('alertEmail')?.addEventListener('change', (e) => {
        settings.notifications.alertEmail = e.target.value;
        saveSettings();
    });

    document.getElementById('slackWebhook')?.addEventListener('change', (e) => {
        settings.notifications.slackWebhook = e.target.value;
        saveSettings();
    });

    // API settings
    document.getElementById('regenerateApiKey')?.addEventListener('click', () => {
        settings.api.apiKey = 'sk_' + Math.random().toString(36).substr(2, 16);
        document.getElementById('apiKey').value = settings.api.apiKey;
        saveSettings();
        showNotification('API key regenerated!', 'success');
    });

    document.getElementById('copyApiKey')?.addEventListener('click', () => {
        navigator.clipboard.writeText(settings.api.apiKey);
        showNotification('API key copied to clipboard!', 'success');
    });

    document.getElementById('apiEndpoint')?.addEventListener('change', (e) => {
        settings.api.apiEndpoint = e.target.value;
        saveSettings();
    });

    document.getElementById('rateLimit')?.addEventListener('change', (e) => {
        settings.api.rateLimit = parseInt(e.target.value);
        saveSettings();
    });

    // Danger zone
    document.getElementById('resetSettings')?.addEventListener('click', resetSettings);
    document.getElementById('clearData')?.addEventListener('click', clearAllData);
    document.getElementById('exportSettings')?.addEventListener('click', exportSettings);
    document.getElementById('importSettings')?.addEventListener('click', () => {
        document.getElementById('importFile').click();
    });

    document.getElementById('importFile')?.addEventListener('change', importSettings);
}

// Update UI with current settings
function updateUI() {
    // General settings
    setValue('systemName', settings.general.systemName);
    setChecked('autoRefresh', settings.general.autoRefresh);
    setValue('refreshInterval', settings.general.refreshInterval);
    setChecked('animations', settings.general.animations);

    // Detection settings
    setChecked('cycleDetection', settings.detection.cycleDetection);
    setChecked('smurfingDetection', settings.detection.smurfingDetection);
    setChecked('layeredDetection', settings.detection.layeredDetection);
    setValue('minCycleLength', settings.detection.minCycleLength);
    setValue('maxCycleLength', settings.detection.maxCycleLength);
    setValue('smurfingThreshold', settings.detection.smurfingThreshold);
    setValue('timeWindow', settings.detection.timeWindow);
    setValue('riskThreshold', settings.detection.riskThreshold);

    // Update displayed values
    document.getElementById('minCycleValue').textContent = settings.detection.minCycleLength;
    document.getElementById('maxCycleValue').textContent = settings.detection.maxCycleLength;
    document.getElementById('thresholdValue').textContent = settings.detection.smurfingThreshold;
    document.getElementById('timeWindowValue').textContent = settings.detection.timeWindow;
    document.getElementById('riskValue').textContent = settings.detection.riskThreshold;

    // Notification settings
    setChecked('emailAlerts', settings.notifications.emailAlerts);
    setChecked('fraudAlerts', settings.notifications.fraudAlerts);
    setChecked('dailyReports', settings.notifications.dailyReports);
    setValue('alertEmail', settings.notifications.alertEmail);
    setValue('slackWebhook', settings.notifications.slackWebhook);

    // API settings
    setValue('apiKey', settings.api.apiKey);
    setValue('apiEndpoint', settings.api.apiEndpoint);
    setValue('rateLimit', settings.api.rateLimit);
}

// Helper to set input value
function setValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
}

// Helper to set checkbox
function setChecked(id, checked) {
    const el = document.getElementById(id);
    if (el) el.checked = checked;
}

// Setup color picker
function setupColorPicker() {
    const colors = ['#00f3ff', '#ff00c3', '#7000ff', '#00ff9d', '#ffbb00'];
    const container = document.getElementById('themeColors');
    
    if (!container) return;

    container.innerHTML = colors.map(color => `
        <div class="color-option" style="background: ${color};" onclick="setThemeColor('${color}')"></div>
    `).join('');
}

// Set theme color
window.setThemeColor = function(color) {
    document.documentElement.style.setProperty('--primary', color);
    settings.general.theme = color;
    saveSettings();
    
    document.querySelectorAll('.color-option').forEach(opt => {
        opt.classList.remove('active');
        if (opt.style.background === color) {
            opt.classList.add('active');
        }
    });
};

// Reset settings to default
function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default?')) {
        settings = {
            general: {
                systemName: 'FinForensics',
                autoRefresh: true,
                refreshInterval: 30,
                theme: 'dark',
                animations: true
            },
            detection: {
                cycleDetection: true,
                smurfingDetection: true,
                layeredDetection: true,
                minCycleLength: 3,
                maxCycleLength: 5,
                smurfingThreshold: 5,
                timeWindow: 72,
                riskThreshold: 30
            },
            notifications: {
                emailAlerts: false,
                fraudAlerts: true,
                dailyReports: false,
                alertEmail: '',
                slackWebhook: ''
            },
            api: {
                apiKey: 'sk_' + Math.random().toString(36).substr(2, 16),
                apiEndpoint: 'http://localhost:5000',
                rateLimit: 100
            }
        };
        saveSettings();
        updateUI();
        showNotification('Settings reset to default', 'info');
    }
}

// Clear all data
function clearAllData() {
    if (confirm('WARNING: This will delete all analysis data and reports. This action cannot be undone. Continue?')) {
        localStorage.clear();
        showNotification('All data cleared', 'warning');
        setTimeout(() => window.location.reload(), 1500);
    }
}

// Export settings
function exportSettings() {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finforensics_settings.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Settings exported successfully!', 'success');
}

// Import settings
function importSettings(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            settings = { ...settings, ...imported };
            saveSettings();
            updateUI();
            showNotification('Settings imported successfully!', 'success');
        } catch (error) {
            showNotification('Error importing settings: Invalid file', 'error');
        }
    };
    reader.readAsText(file);
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initSettings);
