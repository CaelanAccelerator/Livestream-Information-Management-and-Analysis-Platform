// JS for login/signup page


// Function to populate the subscription tiers dropdown
async function populateTiers() {
    const tierDropdown = document.getElementById('regTier');
    if (!tierDropdown) return;

    try {
        const response = await fetch('/tiers');
        const result = await response.json();

        if (result.success && result.data) {
            tierDropdown.innerHTML = ''; // Remove "Loading..." or default option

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

// Signup form handler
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

// Login form handler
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

// Call this when the page loads
window.addEventListener('DOMContentLoaded', populateTiers);