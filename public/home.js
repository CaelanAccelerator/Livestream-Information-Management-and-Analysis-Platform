// Load viewer profile and subscriptions
async function loadViewerDashboard() {
    try {
        // Load viewer profile
        const profileResponse = await fetch(`/viewers/${encodeURIComponent(currentUser)}`);
        const profileResult = await profileResponse.json();
        
        if (profileResult.success && profileResult.data) {
            const viewerData = profileResult.data;
            document.getElementById('profileUsername').textContent = viewerData[0];
            
            // Fetch tier information
            const tiersResponse = await fetch('/tiers');
            const tiersResult = await tiersResponse.json();
            
            if (tiersResult.success && tiersResult.data) {
                const tierFee = viewerData[1];
                const tierInfo = tiersResult.data.find(tier => tier[0] === tierFee);
                if (tierInfo) {
                    document.getElementById('profileTier').textContent = `Tier ${tierInfo[1]}`;
                    document.getElementById('profileFee').textContent = `$${tierFee} / month`;
                } else {
                    document.getElementById('profileTier').textContent = 'Standard';
                    document.getElementById('profileFee').textContent = `$${tierFee} / month`;
                }
            } else {
                document.getElementById('profileTier').textContent = 'Standard';
                document.getElementById('profileFee').textContent = `$${viewerData[1]} / month`;
            }
        }
        
        // Load subscriptions
        await loadSubscriptions();
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        const subscriptionsList = document.getElementById('subscriptionsList');
        if (subscriptionsList) {
            subscriptionsList.innerHTML = '<div class="empty-message">Error loading subscriptions. Please try again later.</div>';
        }
    }
}

// Load user subscriptions
async function loadSubscriptions() {
    const subscriptionsList = document.getElementById('subscriptionsList');
    
    if (!subscriptionsList) return;
    
    try {
        const response = await fetch(`/viewers/${encodeURIComponent(currentUser)}/subscriptions`);
        const result = await response.json();
        
        const subscriptions = result.data || [];
        
        if (subscriptions.length === 0) {
            subscriptionsList.innerHTML = '<div class="empty-message">You haven\'t subscribed to any channels yet.</div>';
            return;
        }
        
        subscriptionsList.innerHTML = '';
        subscriptions.forEach(sub => {
            const channelName = sub[0];
            const subscriptionDiv = document.createElement('div');
            subscriptionDiv.className = 'subscription-item';
            subscriptionDiv.innerHTML = `
                <span class="channel-name">${escapeHtml(channelName)}</span>
                <button onclick="unsubscribe('${escapeHtml(channelName)}')" class="unsubscribe-btn">
                    Unsubscribe
                </button>
            `;
            subscriptionsList.appendChild(subscriptionDiv);
        });
        
    } catch (error) {
        console.error('Error loading subscriptions:', error);
        subscriptionsList.innerHTML = '<div class="empty-message">Error loading subscriptions. Please try again later.</div>';
    }
}

// Unsubscribe from a channel
async function unsubscribe(channelName) {
    // if (!confirm(`Are you sure you want to unsubscribe from ${channelName}?`)) {
    //     return;
    // }
    
    try {
        const response = await fetch('/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: currentUser,
                channelName: channelName
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            await loadSubscriptions();
            //alert(`Unsubscribed from ${channelName}`);
        } else {
            alert('Failed to unsubscribe. Please try again.');
        }
    } catch (error) {
        console.error('Error unsubscribing:', error);
        alert('Error unsubscribing. Please try again.');
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', () => {
    loadViewerDashboard();
});