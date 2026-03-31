// Get media info from URL parameters
const urlParams = new URLSearchParams(window.location.search);
const mediaId = urlParams.get('mediaId');
const mediaType = urlParams.get('type');
const showName = urlParams.get('show');
const episodeNum = urlParams.get('episode');

const videoPlayer = document.getElementById('videoPlayer');
const mediaTitle = document.getElementById('mediaTitle');
const mediaDetails = document.getElementById('mediaDetails');

// Set video source (assuming video files are in /videos/ directory)
// The video files should be named like so: testMediaNormalized1.mp4, testMediaNormalized2.mp4, etc.
const videoPath = `/videos/testMediaNormalized${mediaId}.mp4`;

videoPlayer.src = videoPath;

// Display media info
if (mediaType === 'movie') {
    const storedMedia = localStorage.getItem('currentMedia');
    const movieName = storedMedia ? JSON.parse(storedMedia).name : 'Movie';
    mediaTitle.textContent = movieName;
    mediaDetails.innerHTML = `
        <p>Type: Movie</p>
        <p>Media ID: ${mediaId}</p>
    `;
} else if (mediaType === 'episode') {
    if (showName && episodeNum) {
        mediaTitle.textContent = `${showName} - Episode ${episodeNum}`;
        mediaDetails.innerHTML = `
            <p>Type: TV Show Episode</p>
            <p>Show: ${showName}</p>
            <p>Episode: ${episodeNum}</p>
            <p>Media ID: ${mediaId}</p>
        `;
    } else {
        const storedMedia = localStorage.getItem('currentMedia');
        if (storedMedia) {
            const media = JSON.parse(storedMedia);
            if (media.showName) {
                mediaTitle.textContent = `${media.showName} - ${media.name}`;
                mediaDetails.innerHTML = `
                    <p>Type: TV Show Episode</p>
                    <p>Show: ${media.showName}</p>
                    ${media.episodeNumber ? `<p>Episode: ${media.episodeNumber}</p>` : ''}
                    <p>Media ID: ${mediaId}</p>
                `;
            } else {
                mediaTitle.textContent = media.name;
                mediaDetails.innerHTML = `<p>Media ID: ${mediaId}</p>`;
            }
        } else {
            mediaTitle.textContent = `Episode ${episodeNum || ''}`;
            mediaDetails.innerHTML = `<p>Media ID: ${mediaId}</p>`;
        }
    }
}

// Handle video loading errors
videoPlayer.addEventListener('error', (e) => {
    console.error('Video loading error:', e);
    mediaDetails.innerHTML += `
        <div style="color: red; margin-top: 10px; padding: 10px; background: rgba(255,0,0,0.1); border-radius: 4px;">
            Video file not found. Please ensure the video file "${videoPath}" exists in the server's videos folder.
            <br><br>
            Expected file: <strong>testMediaNormalized${mediaId}.mp4</strong>
        </div>
    `;
});

// Go back function
function goBack() {
    window.location.href = 'movies.html';
}

// Update navbar active state
document.addEventListener('DOMContentLoaded', () => {
    // Remove active class from all nav links and set movies as active
    document.querySelectorAll('nav a').forEach(link => {
        link.classList.remove('active');
    });
    const moviesLink = document.getElementById('nav-movies');
    if (moviesLink) moviesLink.classList.add('active');
});