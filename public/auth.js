// Function to populate the subscription tiers dropdown
async function populateTiers() {
    const tierDropdown = document.getElementById('regTier');
    if (!tierDropdown) return;

    try {
        const response = await fetch('/tiers');
        const result = await response.json();

        if (result.success && result.data) {
            tierDropdown.innerHTML = ''; // Remove "Loading..."

            result.data.forEach(tier => {
                const option = document.createElement('option');
                // tier[0] is tierFee (from subTiers table)
                // tier[1] is subscriptionTier (from subTiers table)
                option.value = tier[0]; 
                option.textContent = `Tier ${tier[1]} - $${tier[0]}`;
                tierDropdown.appendChild(option);
            });
        } else {
            tierDropdown.innerHTML = '<option>No tiers available</option>';
        }
    } catch (error) {
        console.error("Failed to load tiers:", error);
        tierDropdown.innerHTML = '<option>Error loading tiers</option>';
    }
}

// Signup form handler (Viewer)
document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUser').value;
    const password = document.getElementById('regPass').value;
    const tierFee = document.getElementById('regTier').value;

    // Validate that a tier was selected
    if (!tierFee) {
        const msgDiv = document.getElementById('signupMessage');
        msgDiv.style.color = "red";
        msgDiv.textContent = "Please select a subscription tier!";
        return;
    }

    const response = await fetch('/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            username, 
            password, 
            tierFee: parseFloat(tierFee) // Ensure it's a number for the DB
        })
    });

    const result = await response.json();
    const msgDiv = document.getElementById('signupMessage');
    if (result.success) {
        msgDiv.style.color = "green";
        msgDiv.textContent = "Registered successfully! Please login.";
        // Clear the form
        document.getElementById('regUser').value = '';
        document.getElementById('regPass').value = '';
        document.getElementById('regTier').selectedIndex = 0;
    } else {
        msgDiv.style.color = "red";
        msgDiv.textContent = "Registration failed: " + (result.message || "Username may already exist or invalid data");
    }
});

// Login form handler (Viewer)
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUser').value;
    const password = document.getElementById('loginPass').value;

    const response = await fetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const result = await response.json();
    const msgDiv = document.getElementById('loginMessage');
    
    if (result.success) {
        localStorage.setItem('currentUser', username);
        localStorage.setItem('userRole', 'viewer');
        msgDiv.style.color = "green";
        msgDiv.textContent = "Login successful! Redirecting...";
        setTimeout(() => {
            window.location.href = 'home.html';
        }, 100);
    } else {
        msgDiv.style.color = "red";
        msgDiv.textContent = "Login failed: " + (result.message || "Invalid username or password");
    }
});

// ========== LIVESTREAMER FUNCTIONS (Minimum viable implementation right now) ==========

// Check if channel exists for login
async function checkChannelExists(channelName) {
    try {
        const response = await fetch(`/livestreamers/${encodeURIComponent(channelName)}`);
        const result = await response.json();
        return result.success === true;
    } catch (error) {
        console.error("Failed to check channel:", error);
        return false;
    }
}

// Livestreamer login handler
document.getElementById('streamerLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const channelName = document.getElementById('streamerLoginUser').value;
    const password = document.getElementById('streamerLoginPass').value; // Not validated yet

    const msgDiv = document.getElementById('streamerLoginMessage');
    
    // Check if channel exists in database
    const channelExists = await checkChannelExists(channelName);
    
    if (channelExists) {
        localStorage.setItem('currentUser', channelName);
        localStorage.setItem('userRole', 'livestreamer');
        msgDiv.style.color = "green";
        msgDiv.textContent = "Login successful! Redirecting...";
        setTimeout(() => {
            window.location.href = 'livestreamer.html';
        }, 100);
    } else {
        msgDiv.style.color = "red";
        msgDiv.textContent = "Login failed: Channel name does not exist";
    }
});

// Livestreamer signup handler
document.getElementById('streamerSignupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const channelName = document.getElementById('streamerRegUser').value;
    const password = document.getElementById('streamerRegPass').value;
    const timezone = document.getElementById('streamerTimezone').value;

    const msgDiv = document.getElementById('streamerSignupMessage');
    
    // For now, just show a message that it's coming soon
    msgDiv.style.color = "orange";
    msgDiv.textContent = "Channel creation is coming soon! For now, use existing channels from the database.";
    
    // Clear form
    document.getElementById('streamerRegUser').value = '';
    document.getElementById('streamerRegPass').value = '';
    document.getElementById('streamerTimezone').value = '';
});

// Call when the page loads
window.addEventListener('DOMContentLoaded', populateTiers);