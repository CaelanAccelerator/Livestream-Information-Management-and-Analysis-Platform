// Cache for generated thumbnails
const thumbnailCache = new Map();

// Generate thumbnail from video file
async function generateThumbnail(videoPath, mediaId) {
    // Check cache first
    if (thumbnailCache.has(mediaId)) {
        return thumbnailCache.get(mediaId);
    }
    
    return new Promise((resolve) => {
        const video = document.createElement('video');
        video.crossOrigin = 'Anonymous';
        video.preload = 'metadata';
        video.muted = true;
        
        video.addEventListener('loadeddata', () => {
            // Seek to 10% of video duration or 5 seconds, whichever is smaller
            const seekTime = Math.min(video.duration * 0.1, 5);
            video.currentTime = seekTime;
        });
        
        video.addEventListener('seeked', () => {
            // Create canvas and draw video frame
            const canvas = document.createElement('canvas');
            canvas.width = 320;  // Thumbnail width
            canvas.height = 180;  // 16:9 aspect ratio
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // Convert to data URL
            const thumbnail = canvas.toDataURL('image/jpeg', 0.8);
            thumbnailCache.set(mediaId, thumbnail);
            resolve(thumbnail);
            
            // Clean up
            video.pause();
            video.src = '';
            video.load();
        });
        
        video.addEventListener('error', () => {
            // Fallback to default icon
            resolve(null);
        });
        
        video.src = videoPath;
        video.load();
    });
}


// Movie card creation
async function createMovieCard(movie) {
    const mediaID = movie[0];
    const mediaName = movie[1];
    const uploadDate = movie[2];
    const duration = movie[3];
    const videoPath = `/videos/testMediaNormalized${mediaID}.mp4`;
    
    const card = document.createElement('div');
    card.className = 'media-card';
    card.onclick = () => playMedia(mediaID, mediaName, 'movie', null, null);
    
    // Generate thumbnail asynchronously
    const thumbnail = await generateThumbnail(videoPath, mediaID);
    
    card.innerHTML = `
        <div class="media-card-poster">
            ${thumbnail ? 
                `<img src="${thumbnail}" alt="${escapeHtml(mediaName)}" style="width: 100%; height: 100%; object-fit: cover;">` : 
                '<div style="display: flex; align-items: center; justify-content: center; height: 100%;">🎬</div>'
            }
        </div>
        <div class="media-card-info">
            <div class="media-card-title">${escapeHtml(mediaName)}</div>
            <div class="media-card-details">
                <span>${duration} min</span>
                <span>${new Date(uploadDate).getFullYear()}</span>
            </div>
        </div>
    `;
    
    return card;
}

// Episode card creation
async function createEpisodeCard(episode, showName) {
    const mediaID = episode[0];
    const episodeName = episode[1];
    const duration = episode[3];
    const episodeNum = episode[4];
    const videoPath = `/videos/testMediaNormalized${mediaID}.mp4`;
    
    const episodeCard = document.createElement('div');
    episodeCard.className = 'episode-card';
    episodeCard.onclick = () => playMedia(mediaID, episodeName, 'episode', showName, episodeNum);
    
    // Generate thumbnail asynchronously
    const thumbnail = await generateThumbnail(videoPath, mediaID);
    
    episodeCard.innerHTML = `
        <div class="episode-thumbnail">
            ${thumbnail ? 
                `<img src="${thumbnail}" alt="Episode ${episodeNum}" style="width: 100%; height: 100%; object-fit: cover;">` : 
                '📺'
            }
        </div>
        <div class="episode-info">
            <div class="episode-number">Episode ${episodeNum}</div>
            <div class="episode-name">${escapeHtml(episodeName)}</div>
            <div class="episode-duration">${duration} minutes</div>
        </div>
    `;
    
    return episodeCard;
}




// Load movies by genre
async function loadMovies() {
    try {
        const [genresRes, moviesRes] = await Promise.all([
            fetch('/genres'),
            fetch('/movies')
        ]);
        
        const genres = await genresRes.json();
        const movies = await moviesRes.json();
        
        const container = document.getElementById('movies-container');
        container.innerHTML = '';
        
        if (!movies.data || movies.data.length === 0) {
            container.innerHTML = '<div class="no-content">No movies available</div>';
            return;
        }
        
        const sortedGenres = (genres.data || []).sort((a, b) => b[1] - a[1]);
        
        for (const genre of sortedGenres) {
            const genreName = genre[0];
            const genreMovies = (movies.data || []).filter(m => m[4] === genreName);
            
            if (genreMovies.length === 0) continue;
            
            const row = document.createElement('div');
            row.className = 'genre-row';
            
            row.innerHTML = `
                <div class="genre-header">
                    <h3>${escapeHtml(genreName)}</h3>
                    <p>${genreMovies.length} movies</p>
                </div>
                <div class="media-shelf" id="shelf-movies-${genreName.replace(/\s/g, '')}"></div>
            `;
            
            container.appendChild(row);
            const shelf = document.getElementById(`shelf-movies-${genreName.replace(/\s/g, '')}`);
            
            // Create cards one by one to handle async thumbnail generation
            for (const movie of genreMovies) {
                const card = await createMovieCard(movie);
                shelf.appendChild(card);
            }
        }
    } catch (error) {
        console.error('Failed to load movies:', error);
    }
}

// Load TV shows grouped by genre, with episodes inside each show
async function loadShows() {
    try {
        const [genresRes, showsRes] = await Promise.all([
            fetch('/genres'),
            fetch('/shows')
        ]);
        
        const genres = await genresRes.json();
        const shows = await showsRes.json();
        
        const container = document.getElementById('shows-container');
        container.innerHTML = '';
        
        if (!shows.data || shows.data.length === 0) {
            container.innerHTML = '<div class="no-content">No TV shows available</div>';
            return;
        }
        
        const sortedGenres = (genres.data || []).sort((a, b) => b[1] - a[1]);
        
        for (const genre of sortedGenres) {
            const genreName = genre[0];
            const genreShows = (shows.data || []).filter(s => s[3] === genreName);
            
            if (genreShows.length === 0) continue;
            
            const genreRow = document.createElement('div');
            genreRow.className = 'genre-row';
            genreRow.innerHTML = `
                <div class="genre-header">
                    <h3>${escapeHtml(genreName)}</h3>
                    <p>${genreShows.length} shows</p>
                </div>
                <div id="shows-${genreName.replace(/\s/g, '')}" class="shows-container-vertical"></div>
            `;
            container.appendChild(genreRow);
            
            const showsContainer = document.getElementById(`shows-${genreName.replace(/\s/g, '')}`);
            
            for (const show of genreShows) {
                const showID = show[0];
                const showName = show[1];
                const totalEpisodes = show[2];
                
                const episodesRes = await fetch(`/shows/${showID}/episodes`);
                const episodes = await episodesRes.json();
                
                const showContainer = document.createElement('div');
                showContainer.className = 'show-container';
                
                const actualEpisodes = episodes.data ? episodes.data.length : 0;
                
                showContainer.innerHTML = `
                    <div class="show-header" data-show-id="${showID}">
                        <div class="show-title">${escapeHtml(showName)}</div>
                        <div class="show-stats">
                            <span>${actualEpisodes}/${totalEpisodes} episodes</span>
                            <span>▼</span>
                        </div>
                    </div>
                    <div class="episodes-grid" id="episodes-${showID}"></div>
                `;
                
                showsContainer.appendChild(showContainer);
                
                const episodesGrid = document.getElementById(`episodes-${showID}`);
                
                if (episodes.data && episodes.data.length > 0) {
                    // Create episode cards one by one
                    for (const episode of episodes.data) {
                        const episodeCard = await createEpisodeCard(episode, showName);
                        episodesGrid.appendChild(episodeCard);
                    }
                } else {
                    episodesGrid.innerHTML = '<div class="episode-card" style="justify-content: center; color: gray;">No episodes available</div>';
                }
                
                const header = showContainer.querySelector('.show-header');
                header.addEventListener('click', () => {
                    episodesGrid.classList.toggle('expanded');
                    const arrow = header.querySelector('.show-stats span:last-child');
                    if (arrow) {
                        arrow.textContent = episodesGrid.classList.contains('expanded') ? '▲' : '▼';
                    }
                });
            }
        }
    } catch (error) {
        console.error('Failed to load shows:', error);
    }
}

// Play media (movie or episode)
function playMedia(mediaID, mediaName, type, showName, episodeNum) {
    // Store media info in localStorage for the player page
    localStorage.setItem('currentMedia', JSON.stringify({
        id: mediaID,
        name: mediaName,
        type: type,
        showName: showName,
        episodeNumber: episodeNum
    }));
    
    // Redirect to player page with query parameters
    let url = `player.html?mediaId=${mediaID}&type=${type}`;
    if (showName) url += `&show=${encodeURIComponent(showName)}`;
    if (episodeNum) url += `&episode=${episodeNum}`;
    
    window.location.href = url;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        
        // Update active states
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        document.querySelectorAll('.media-tab').forEach(t => t.classList.remove('active'));
        document.getElementById(`${tab}-tab`).classList.add('active');
        
        // Refresh shows if switching to shows tab
        if (tab === 'shows' && document.getElementById('shows-container').innerHTML === '') {
            loadShows();
        }
    });
});

// Load content when page loads
document.addEventListener('DOMContentLoaded', () => {
    loadMovies();
    // Shows will load when tab is clicked to avoid initial load time
});