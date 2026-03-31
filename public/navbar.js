// const userRole = localStorage.getItem('userRole');
// const currentUser = localStorage.getItem('currentUser');

// Update username display
const displayElement = document.getElementById('nav-usernameDisplay');
if (displayElement) {
    if (userRole === 'livestreamer') {
        displayElement.textContent = `Livestreamer: ${currentUser}`;
    } else {
        displayElement.textContent = `Viewer: ${currentUser}`;
    }
}

// Show/hide navbar links based on role
const viewerLinks = ['nav-home', 'nav-livestream', 'nav-vod', 'nav-movies'];
const streamerLinks = ['nav-streamer-dashboard'];

if (userRole === 'livestreamer') {
    // Hide viewer links
    viewerLinks.forEach(linkId => {
        const link = document.getElementById(linkId);
        if (link) link.style.display = 'none';
    });
    // Show streamer links
    streamerLinks.forEach(linkId => {
        const link = document.getElementById(linkId);
        if (link) link.style.display = 'inline-block';
    });
} else {
    // Show viewer links
    viewerLinks.forEach(linkId => {
        const link = document.getElementById(linkId);
        if (link) link.style.display = 'inline-block';
    });
    // Hide streamer links
    streamerLinks.forEach(linkId => {
        const link = document.getElementById(linkId);
        if (link) link.style.display = 'none';
    });
}

function logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userRole');
    window.location.href = 'index.html';
}