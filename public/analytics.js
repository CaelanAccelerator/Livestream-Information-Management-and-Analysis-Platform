// Chart instances
let avgViewsChart = null;
let newChannelsChart = null;
let topChannelsChart = null;
let subscriberTierChart = null;

// Load all analytics data
async function loadAnalytics() {
    try {
        await Promise.all([
            loadGenreStats(),
            loadAvgViewsByGenre(),
            loadNewChannels(),
            loadTopChannels(),
            loadChannelSelect(),
            loadSuperFans()
        ]);
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

// Load genre statistics for overview cards
async function loadGenreStats() {
    try {
        const [genreRes, streamRes, channelRes] = await Promise.all([
            fetch('/genres'),
            fetch('/streams'),
            fetch('/livestreamers')
        ]);
        
        const genres = await genreRes.json();
        const streams = await streamRes.json();
        const channels = await channelRes.json();
        
        const genreCount = (genres.data || []).length;
        const streamCount = (streams.data || []).length;
        const channelCount = (channels.data || []).length;
        
        // Calculate average views
        const totalViews = (streams.data || []).reduce((sum, stream) => sum + (stream[3] || 0), 0);
        const avgViews = streamCount > 0 ? Math.round(totalViews / streamCount) : 0;
        
        document.getElementById('totalGenres').textContent = genreCount;
        document.getElementById('totalStreams').textContent = streamCount;
        document.getElementById('avgViewers').textContent = avgViews.toLocaleString();
        document.getElementById('totalChannels').textContent = channelCount;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load average views by genre
async function loadAvgViewsByGenre() {
    try {
        const response = await fetch('/requirement/groupBy');
        const result = await response.json();
        
        if (result.success && result.data && result.data.length > 0) {
            const genres = result.data.map(item => item[0]);
            const avgViews = result.data.map(item => Math.round(item[1]));
            
            // Update table
            const tableBody = document.querySelector('#avgViewsTable tbody');
            if (tableBody) {
                tableBody.innerHTML = '';
                result.data.forEach(item => {
                    const row = tableBody.insertRow();
                    row.insertCell(0).textContent = item[0];
                    row.insertCell(1).textContent = Math.round(item[1]).toLocaleString();
                });
            }
            
            // Update chart
            if (avgViewsChart) {
                avgViewsChart.destroy();
            }
            
            const canvas = document.getElementById('avgViewsChart');
            if (canvas) {
                const ctx = canvas.getContext('2d');
                avgViewsChart = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: genres,
                        datasets: [{
                            label: 'Average Views',
                            data: avgViews,
                            backgroundColor: 'purple',
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                position: 'top',
                                labels: { color: '#333' }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                title: {
                                    display: true,
                                    text: 'Average Views',
                                    color: '#333'
                                }
                            },
                            x: {
                                title: {
                                    display: true,
                                    text: 'Genre',
                                    color: '#333'
                                }
                            }
                        }
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error loading avg views by genre:', error);
        const tableBody = document.querySelector('#avgViewsTable tbody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="2">Error loading data</td></tr>';
        }
    }
}

// Load channels with fewer than 10 streams
async function loadNewChannels() {
    try {
        const response = await fetch('/requirement/having');
        const result = await response.json();
        
        if (result.success && result.data) {
            const channels = result.data.map(item => item[0]);
            const streamCounts = result.data.map(item => item[1]);
            
            // Update table
            const tableBody = document.querySelector('#newChannelsTable tbody');
            if (tableBody) {
                tableBody.innerHTML = '';
                if (result.data.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="2">No new channels found</td></tr>';
                } else {
                    result.data.forEach(item => {
                        const row = tableBody.insertRow();
                        row.insertCell(0).textContent = item[0];
                        row.insertCell(1).textContent = item[1];
                    });
                }
            }
            
            // Update chart
            if (newChannelsChart) {
                newChannelsChart.destroy();
            }
            
            const canvas = document.getElementById('newChannelsChart');
            if (canvas && channels.length > 0) {
                const ctx = canvas.getContext('2d');
                newChannelsChart = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: channels,
                        datasets: [{
                            label: 'Number of Streams',
                            data: streamCounts,
                            backgroundColor: 'red',
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                position: 'top',
                                labels: { color: '#333' }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                title: {
                                    display: true,
                                    text: 'Stream Count',
                                    color: '#333'
                                }
                            }
                        }
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error loading new channels:', error);
    }
}

// Load top performing channels
async function loadTopChannels() {
    try {
        const response = await fetch('/requirement/nested-aggregation');
        const result = await response.json();
        
        if (result.success && result.data) {
            // Fetch all streams to calculate averages for all channels
            const streamsResponse = await fetch('/streams');
            const streamsResult = await streamsResponse.json();
            
            if (streamsResult.success || streamsResult.data) {
                // Calculate average views for all channels
                const channelViews = {};
                const streams = streamsResult.data || [];
                
                streams.forEach(stream => {
                    const channelName = stream[2]; // channelName is at index 2
                    const viewCount = stream[3]; // viewCount is at index 3
                    
                    if (!channelViews[channelName]) {
                        channelViews[channelName] = { total: 0, count: 0 };
                    }
                    channelViews[channelName].total += viewCount;
                    channelViews[channelName].count += 1;
                });
                
                // Calculate averages and sort
                const allChannels = Object.keys(channelViews).map(channel => ({
                    channelName: channel,
                    avgViews: Math.round(channelViews[channel].total / channelViews[channel].count)
                }));
                
                // Sort by average views descending
                allChannels.sort((a, b) => b.avgViews - a.avgViews);
                
                // Take top 10 or all if less than 10
                const topChannels = allChannels.slice(0, 10);
                const channels = topChannels.map(item => item.channelName);
                const avgViews = topChannels.map(item => item.avgViews);
                
                // Update table with rankings
                const tableBody = document.querySelector('#topChannelsTable tbody');
                if (tableBody) {
                    tableBody.innerHTML = '';
                    if (topChannels.length === 0) {
                        tableBody.innerHTML = '<tr><td colspan="3">No data available</td></tr>';
                    } else {
                        topChannels.forEach((item, index) => {
                            const row = tableBody.insertRow();
                            row.insertCell(0).textContent = index + 1;
                            row.insertCell(1).textContent = item.channelName;
                            row.insertCell(2).textContent = item.avgViews.toLocaleString();
                        });
                    }
                }
                
                // Update chart
                if (topChannelsChart) {
                    topChannelsChart.destroy();
                }
                
                const canvas = document.getElementById('topChannelsChart');
                if (canvas && channels.length > 0) {
                    const ctx = canvas.getContext('2d');
                    topChannelsChart = new Chart(ctx, {
                        type: 'bar',
                        data: {
                            labels: channels,
                            datasets: [{
                                label: 'Average Views',
                                data: avgViews,
                                backgroundColor: 'teal',
                            }]
                        },
                        options: {
                            indexAxis: 'y',
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: {
                                legend: {
                                    position: 'top',
                                    labels: { color: '#333' }
                                }
                            },
                            scales: {
                                x: {
                                    title: {
                                        display: true,
                                        text: 'Average Views',
                                        color: '#333'
                                    }
                                }
                            }
                        }
                    });
                }
            }
        }
    } catch (error) {
        console.error('Error loading top channels:', error);
    }
}

// Load channel select dropdown
async function loadChannelSelect() {
    try {
        const response = await fetch('/livestreamers');
        const result = await response.json();
        
        const select = document.getElementById('channelSelect');
        if (!select) return;
        
        select.innerHTML = '<option value="">Select a channel...</option>';
        
        if (result.data && result.data.length > 0) {
            result.data.forEach(channel => {
                const option = document.createElement('option');
                option.value = channel[0];
                option.textContent = channel[0];
                select.appendChild(option);
            });
            
            // Remove existing listener and add new one
            const newSelect = select.cloneNode(true);
            select.parentNode.replaceChild(newSelect, select);
            newSelect.addEventListener('change', (e) => {
                if (e.target.value) {
                    loadSubscribersByChannel(e.target.value);
                } else {
                    clearSubscribersDisplay();
                }
            });
        } else {
            select.innerHTML = '<option value="">No channels available</option>';
        }
    } catch (error) {
        console.error('Error loading channels:', error);
    }
}

// Load subscribers for a specific channel
async function loadSubscribersByChannel(channelName) {
    try {
        const response = await fetch(`/requirement/join/${encodeURIComponent(channelName)}`);
        const result = await response.json();
        
        if (result.success && result.data) {
            // Update table
            const tableBody = document.querySelector('#subscribersTable tbody');
            if (tableBody) {
                tableBody.innerHTML = '';
                
                if (result.data.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="2">No subscribers for this channel</td></tr>';
                } else {
                    result.data.forEach(subscriber => {
                        const row = tableBody.insertRow();
                        row.insertCell(0).textContent = subscriber[0];
                        row.insertCell(1).textContent = `$${subscriber[1]}`;
                    });
                }
            }
            
            // Update chart - subscription tier distribution
            const tierCounts = {};
            result.data.forEach(sub => {
                const tier = sub[1];
                tierCounts[tier] = (tierCounts[tier] || 0) + 1;
            });
            
            const tiers = Object.keys(tierCounts).sort();
            const counts = tiers.map(tier => tierCounts[tier]);
            
            if (subscriberTierChart) {
                subscriberTierChart.destroy();
            }
            
            const canvas = document.getElementById('subscriberTierChart');
            if (canvas) {
                const ctx = canvas.getContext('2d');
                subscriberTierChart = new Chart(ctx, {
                    type: 'pie',
                    data: {
                        labels: tiers.map(tier => `$${tier}`),
                        datasets: [{
                            data: counts,
                            backgroundColor: [
                                'red',
                                'blue',
                                'yellow',
                                'teal',
                                'purple'
                            ],
                            borderWidth: 1
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                position: 'top',
                                labels: { color: '#333' }
                            },
                            title: {
                                display: true,
                                text: 'Subscription Tier Distribution',
                                color: '#333'
                            }
                        }
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error loading subscribers:', error);
        const tableBody = document.querySelector('#subscribersTable tbody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="2">Error loading subscribers</td></tr>';
        }
    }
}

// Clear subscribers display when no channel selected
function clearSubscribersDisplay() {
    const tableBody = document.querySelector('#subscribersTable tbody');
    if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="2">Select a channel to view subscribers</td></tr>';
    }
    
    const canvas = document.getElementById('subscriberTierChart');
    if (canvas && subscriberTierChart) {
        subscriberTierChart.destroy();
        subscriberTierChart = null;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Load prolific subscribers
async function loadSuperFans() {
    try {
        const response = await fetch('/requirement/division');
        const result = await response.json();
        
        const container = document.getElementById('prolificsubscribersList');
        if (!container) return;
        
        if (result.success && result.data && result.data.length > 0) {
            // Create a table
            const table = document.createElement('table');
            table.className = 'data-table';
            table.style.width = '100%';
            
            // Create table header
            const thead = document.createElement('thead');
            thead.innerHTML = `
                <tr>
                    <th>Username</th>
                </tr>
            `;
            table.appendChild(thead);
            
            // Create table body
            const tbody = document.createElement('tbody');
            result.data.forEach((fan, index) => {
                const row = tbody.insertRow();
                row.insertCell(0).textContent = fan[0];
            });
            table.appendChild(tbody);
            
            container.innerHTML = '';
            container.appendChild(table);
        } else {
            container.innerHTML = '<div class="empty-message">No prolific subscribers found!</div>';
        }
    } catch (error) {
        console.error('Error loading prolific subscribers:', error);
        const container = document.getElementById('prolificsubscribersList');
        if (container) {
            container.innerHTML = '<div class="empty-message">Error loading prolific subscribers</div>';
        }
    }
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize analytics page
document.addEventListener('DOMContentLoaded', () => {
    // Small delay because it broke once and this fixed it.
    setTimeout(() => {
        loadAnalytics();
    }, 100);
    
    // Auto-refresh every 30 seconds
    let refreshInterval = setInterval(() => {
        loadAnalytics();
    }, 30000);
});