const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const homePage = document.getElementById('home-page');
const loading = document.getElementById('loading');
const dashboardPage = document.getElementById('dashboard-page');
const uploadSection = document.querySelector('.upload-section');

// Drag and drop events
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
});

dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length) handleFile(files[0]);
});

fileInput.addEventListener('change', function() {
    if (this.files.length) handleFile(this.files[0]);
});

function handleFile(file) {
    if (!file.name.endsWith('.csv')) {
        alert("Please upload a valid CSV file.");
        return;
    }

    uploadSection.classList.add('hidden');
    loading.classList.remove('hidden');

    const formData = new FormData();
    formData.append("file", file);

    // Call FastAPI Endpoint
    fetch('/generate-report-csv', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        loading.classList.add('hidden');
        renderDashboard(data);
    })
    .catch(error => {
        console.error('Error:', error);
        alert('An error occurred while processing the file. Check if API is running and key is valid.');
        loading.classList.add('hidden');
        uploadSection.classList.remove('hidden');
    });
}

function renderDashboard(data) {
    homePage.classList.add('hidden');
    dashboardPage.classList.remove('hidden');
    
    // Set Summary (support HTML directly for <mark> tags)
    document.getElementById('summary-content').innerHTML = data.summary;

    // Set Insights
    document.getElementById('insight-trends').innerText = data.insights.trends || 'No significant trends detected.';
    document.getElementById('insight-anomalies').innerText = data.insights.anomalies || 'No anomalies detected.';
    document.getElementById('insight-profit').innerText = data.insights.profit_analysis || 'N/A';

    // Render Charts
    renderChart(data.data);
}

function goHome() {
    dashboardPage.classList.add('hidden');
    homePage.classList.remove('hidden');
    uploadSection.classList.remove('hidden');
    fileInput.value = ""; // Reset input
}

function renderChart(chartData) {
    const months = chartData.map(d => d.month || 'Unknown');
    const revenue = chartData.map(d => d.revenue);
    const expenses = chartData.map(d => d.expenses);
    const profit = chartData.map(d => d.profit);

    const revenueAnomaliesX = [];
    const revenueAnomaliesY = [];
    const expenseAnomaliesX = [];
    const expenseAnomaliesY = [];

    chartData.forEach(d => {
        if (d.revenue_anomaly) {
            revenueAnomaliesX.push(d.month);
            revenueAnomaliesY.push(d.revenue);
        }
        if (d.expense_anomaly) {
            expenseAnomaliesX.push(d.month);
            expenseAnomaliesY.push(d.expenses);
        }
    });

    const trace1 = {
        x: months,
        y: revenue,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Revenue',
        line: {shape: 'spline', color: '#6366f1', width: 3},
        marker: {size: 8}
    };

    const trace2 = {
        x: months,
        y: expenses,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Expenses',
        line: {shape: 'spline', color: '#f43f5e', width: 3},
        marker: {size: 8}
    };

    const trace3 = {
        x: months,
        y: profit,
        type: 'bar',
        name: 'Profit',
        marker: {
            color: profit.map(p => p >= 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'),
            line: {
                color: profit.map(p => p >= 0 ? '#10b981' : '#ef4444'),
                width: 1
            }
        }
    };

    const data = [trace3, trace1, trace2];

    if (revenueAnomaliesX.length > 0) {
        data.push({
            x: revenueAnomaliesX,
            y: revenueAnomaliesY,
            type: 'scatter',
            mode: 'markers',
            name: 'Rev. Anomaly',
            marker: {symbol: 'x', size: 12, color: '#f59e0b', line: {width: 2}}
        });
    }

    if (expenseAnomaliesX.length > 0) {
        data.push({
            x: expenseAnomaliesX,
            y: expenseAnomaliesY,
            type: 'scatter',
            mode: 'markers',
            name: 'Exp. Anomaly',
            marker: {symbol: 'x', size: 12, color: '#ef4444', line: {width: 2}}
        });
    }

    const layout = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#9ca3af', family: 'Outfit, sans-serif' },
        margin: { t: 20, l: 50, r: 20, b: 50 },
        xaxis: { 
            gridcolor: 'rgba(255,255,255,0.05)',
            zerolinecolor: 'rgba(255,255,255,0.1)'
        },
        yaxis: { 
            gridcolor: 'rgba(255,255,255,0.05)',
            zerolinecolor: 'rgba(255,255,255,0.1)'
        },
        legend: { orientation: 'h', y: -0.2 },
        hovermode: 'x unified'
    };

    Plotly.newPlot('main-chart', data, layout, {responsive: true});
}
