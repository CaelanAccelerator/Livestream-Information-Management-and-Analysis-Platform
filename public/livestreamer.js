// State variables
let currentBroadcastStreamID = null;
let currentBroadcastStreamName = null;
let isBroadcasting = false;
//let streamingHelper = null;

// DOM elements
const streamerNameSpan = document.getElementById('streamerName');
const streamGenreSelect = document.getElementById('streamGenreSelect');
const createStreamBtn = document.getElementById('createStreamBtn');
const myStreamsList = document.getElementById('myStreamsList');
const startBroadcastBtn = document.getElementById('startBroadcastBtn');
const stopBroadcastBtn = document.getElementById('stopBroadcastBtn');
const localVideo = document.getElementById('localVideo');
const broadcastStatus = document.getElementById('broadcastStatus');
const activeStreamInfo = document.getElementById('activeStreamInfo');
const activeStreamNameSpan = document.getElementById('activeStreamName');
const activeStreamStatusSpan = document.getElementById('activeStreamStatus');
const viewerCountSpan = document.getElementById('viewerCount');

// Initialize page
async function initStreamerPage() {
    console.log('Initializing streamer page...');
    
    // Set streamer name
    if (streamerNameSpan) {
        streamerNameSpan.textContent = currentUser;
    }
    
    // Load genres for stream creation
    await loadGenres();
    
    // Load streamer's existing streams
    await loadMyStreams();
    
    // Initialize streaming helper
    console.log('Checking for streaming helper...');
    if (streamingHelper) {
        console.log('Streaming helper found, initializing...');
        streamingHelper.init();  // This will create the socket connection
        
        // Set up callbacks
        window.onLocalStream = (stream) => {
            console.log('Local stream received');
            localVideo.srcObject = stream;
            localVideo.style.display = 'block';
            const placeholder = document.getElementById('videoPlaceholder');
            if (placeholder) placeholder.style.display = 'none';
        };
        
        window.onViewerCount = (count) => {
            console.log('Viewer count updated:', count);
            if (viewerCountSpan) viewerCountSpan.textContent = count;
        };
        
        window.onBroadcasterReady = () => {
            console.log('Broadcaster ready callback triggered');
        };
        
        window.onStreamEnded = () => {
            console.log('Stream ended callback triggered');
            isBroadcasting = false;
            if (startBroadcastBtn) startBroadcastBtn.style.display = 'block';
            if (stopBroadcastBtn) stopBroadcastBtn.style.display = 'none';
            if (broadcastStatus) {
                broadcastStatus.textContent = 'Broadcast ended';
                broadcastStatus.className = 'broadcast-status offline';
            }
            if (activeStreamInfo) activeStreamInfo.style.display = 'none';
        };
    } else {
        console.error('Streaming helper not found! Make sure streaming.js is loaded.');
    }
    
    // Set up event listeners
    if (createStreamBtn) {
        createStreamBtn.addEventListener('click', createNewStream);
    }
    
    if (startBroadcastBtn) {
        startBroadcastBtn.addEventListener('click', startBroadcasting);
    }
    
    if (stopBroadcastBtn) {
        stopBroadcastBtn.addEventListener('click', stopBroadcasting);
    }

    // Set initial button states
    if (startBroadcastBtn) {
        startBroadcastBtn.disabled = true;
        startBroadcastBtn.textContent = 'Go Live';
    }
    if (stopBroadcastBtn) {
        stopBroadcastBtn.disabled = true;
    }

    // Initialize stream info display
    if (activeStreamStatusSpan) activeStreamStatusSpan.textContent = 'Offline';
    if (activeStreamNameSpan) activeStreamNameSpan.textContent = 'None';
    if (activeStreamInfo) {
        activeStreamInfo.classList.add('offline');
    }
}

// Load genres for dropdown
async function loadGenres() {
    try {
        const response = await fetch('/genres');
        const result = await response.json();
        
        if (result.data && streamGenreSelect) {
            streamGenreSelect.innerHTML = '<option value="">Select Genre</option>';
            result.data.forEach(genre => {
                const option = document.createElement('option');
                option.value = genre[0];
                option.textContent = `${genre[0]} (${genre[1]} streams)`;
                streamGenreSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Failed to load genres:', error);
    }
}

// Load streamer's existing streams
async function loadMyStreams() {
    try {
        const response = await fetch(`/livestreamers/${currentUser}/streams`);
        const result = await response.json();
        
        if (myStreamsList) {
            if (!result.data || result.data.length === 0) {
                myStreamsList.innerHTML = '<p class="status-message">No streams created yet. Create your first stream!</p>';
                return;
            }
            
            myStreamsList.innerHTML = '';
            result.data.forEach(stream => {
                const streamItem = document.createElement('div');
                streamItem.className = 'stream-item';
                if (currentBroadcastStreamID === stream[0]) {
                    streamItem.classList.add('active');
                }
                streamItem.innerHTML = `
                    <strong>${escapeHtml(stream[1])}</strong><br>
                    <small>Views: ${stream[2]} | Duration: ${stream[3]} min</small>
                    ${isBroadcasting && currentBroadcastStreamID === stream[0] ? '<span style="color: #4CAF50;"> LIVE</span>' : ''}
                `;
                streamItem.onclick = (e) => selectStream(stream[0], stream[1], e);
                myStreamsList.appendChild(streamItem);
            });
        }
    } catch (error) {
        console.error('Failed to load streams:', error);
    }
}

// Select a stream to broadcast
function selectStream(streamID, streamName) {
    // Don't allow selection if currently broadcasting
    if (isBroadcasting) {
        alert('Cannot select another stream while broadcasting. Please end your current broadcast first.');
        return;
    }


    currentBroadcastStreamID = streamID;
    currentBroadcastStreamName = streamName;

    if (startBroadcastBtn) {
        startBroadcastBtn.disabled = false;
        startBroadcastBtn.style.display = 'block';
        startBroadcastBtn.textContent = `Go Live`;
    }
    
    // Highlight selected stream
    const streamItems = document.querySelectorAll('.stream-item');
    streamItems.forEach(item => item.classList.remove('active'));
    event.currentTarget.classList.add('active');
    
    // Show start broadcast button
    if (startBroadcastBtn) {
        startBroadcastBtn.disabled = false;
        startBroadcastBtn.style.display = 'block';
        startBroadcastBtn.textContent = `Go Live`;
    }

    // Update stream info with selected stream (offline state)
    if (activeStreamNameSpan) activeStreamNameSpan.textContent = streamName;
    if (activeStreamStatusSpan) activeStreamStatusSpan.textContent = 'Offline';
    if (activeStreamInfo) {
        activeStreamInfo.classList.remove('live');
        activeStreamInfo.classList.add('offline');
    }
    if (viewerCountSpan) viewerCountSpan.textContent = '0';
    
    if (broadcastStatus) {
        broadcastStatus.textContent = `Ready to broadcast: ${streamName}`;
        broadcastStatus.className = 'broadcast-status offline';
    }
}

// Create new stream
async function createNewStream() {
    const genreName = streamGenreSelect?.value;
    if (!genreName) {
        alert('Please select a genre');
        return;
    }
    
    const streamName = prompt('Enter stream name:');
    if (!streamName) return;
    
    try {
        const newStreamID = Date.now();
        
        const response = await fetch('/createStream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                streamID: newStreamID,
                streamName: streamName,
                channelName: currentUser,
                viewCount: 0,
                duration: 0,
                genreName: genreName
            })
        });
        
        const result = await response.json();
        if (result.success) {
            const chatRoomID = newStreamID + 1000;
            const createDate = new Date().toISOString().slice(0, 10);
            
            await fetch('/chatrooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chatRoomID: chatRoomID,
                    chatRules: 'Be respectful!',
                    createdDate: createDate,
                    streamID: newStreamID
                })
            });
            
            alert('Stream created successfully!');
            await loadMyStreams();
            //selectStream(newStreamID, streamName);
        } else {
            alert('Failed to create stream');
        }
    } catch (error) {
        console.error('Failed to create stream:', error);
        alert('Error creating stream');
    }
}

// Start broadcasting
async function startBroadcasting() {
    console.log('startBroadcasting called');
    console.log('Current broadcast stream ID:', currentBroadcastStreamID);
    console.log('Streaming helper exists:', !!streamingHelper);
    console.log('Socket exists:', streamingHelper ? !!streamingHelper.socket : false);
    
    if (!currentBroadcastStreamID) {
        alert('Please select a stream first');
        return;
    }

    if (isBroadcasting) {
        alert('Already broadcasting!');
        return;
    }
    
    if (!streamingHelper) {
        alert('Streaming helper not initialized. Please refresh the page.');
        console.error('Streaming helper is null');
        return;
    }
    
    if (broadcastStatus) {
        broadcastStatus.textContent = 'Starting broadcast - please choose what to share...';
    }
    
    const success = await streamingHelper.startBroadcast(currentBroadcastStreamID);
    
    if (success) {
        isBroadcasting = true;

        // Disable stream selection
        const streamItems = document.querySelectorAll('.stream-item');
        streamItems.forEach(item => {
            item.style.opacity = '0.5';
            item.style.cursor = 'not-allowed';
            item.style.pointerEvents = 'none';
        });

        // Update buttons
        if (startBroadcastBtn) startBroadcastBtn.disabled = true;
        if (stopBroadcastBtn) stopBroadcastBtn.disabled = false;

        if (broadcastStatus) {
            broadcastStatus.textContent = 'LIVE NOW! (Screen sharing active)';
            broadcastStatus.className = 'broadcast-status live';
        }


        // Update stream info to live state
        if (activeStreamStatusSpan) activeStreamStatusSpan.textContent = 'Live';
        if (activeStreamInfo) {
            activeStreamInfo.classList.remove('offline');
            activeStreamInfo.classList.add('live');
        }
        if (activeStreamNameSpan) activeStreamNameSpan.textContent = currentBroadcastStreamName;
        if (viewerCountSpan) viewerCountSpan.textContent = '0';
    } else {
        if (broadcastStatus) {
            broadcastStatus.textContent = 'Failed to start broadcast - please check permissions';
            broadcastStatus.className = 'broadcast-status offline';
        }
    }
}

// Stop broadcasting
async function stopBroadcasting() {
    if (!isBroadcasting) return;
    
    if (streamingHelper) {
        streamingHelper.stopBroadcast();
    }
    
    isBroadcasting = false;
    
    // Re-enable stream selection
    const streamItems = document.querySelectorAll('.stream-item');
    streamItems.forEach(item => {
        item.style.opacity = '1';
        item.style.cursor = 'pointer';
        item.style.pointerEvents = 'auto';
    });
    
    // Update buttons
    if (startBroadcastBtn) startBroadcastBtn.disabled = false;
    if (stopBroadcastBtn) stopBroadcastBtn.disabled = true;
    
    if (broadcastStatus) {
        broadcastStatus.textContent = 'Broadcast ended';
        broadcastStatus.className = 'broadcast-status offline';
    }
    
    // Update stream info to offline state
    if (activeStreamStatusSpan) activeStreamStatusSpan.textContent = 'Offline';
    if (activeStreamInfo) {
        activeStreamInfo.classList.remove('live');
        activeStreamInfo.classList.add('offline');
    }
    if (viewerCountSpan) viewerCountSpan.textContent = '0';
    
    // Clear video
    if (localVideo.srcObject) {
        localVideo.srcObject.getTracks().forEach(track => track.stop());
        localVideo.srcObject = null;
    }
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize page when loaded
document.addEventListener('DOMContentLoaded', initStreamerPage);