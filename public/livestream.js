// State variables
let currentStreamID = null;
let currentStreamName = null;
let currentStreamerName = null;
let messagePollingInterval = null;
let isSubscribed = false;

// DOM elements
const chatMessagesDiv = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendMessageBtn = document.getElementById('sendMessageBtn');
const chatStatus = document.getElementById('chatStatus');
const videoStatus = document.getElementById('videoStatus');
const streamerInfo = document.getElementById('streamerInfo');
const subscribeBtn = document.getElementById('subscribeBtn');


// Load available streams
async function loadStreams() {
    try {
        const [genreRes, streamRes] = await Promise.all([
            fetch('/genres'),
            fetch('/streams')
        ]);
        
        const genres = await genreRes.json();
        const streams = await streamRes.json();
        const container = document.getElementById('genreContainer');
        container.innerHTML = '';

        const sortedGenres = (genres.data || []).sort((a, b) => b[1] - a[1]);

        sortedGenres.forEach(genre => {
            const genreName = genre[0];
            const row = document.createElement('div');
            row.className = 'genre-row';
            
            const genreStreams = (streams.data || []).filter(s => s[5] === genreName);

            row.innerHTML = `
                <div class="genre-header">
                    <h3>${genreName}</h3>
                </div>
                <div class="stream-shelf" id="shelf-${genreName.replace(/\s/g, '')}">
                    ${genreStreams.length > 0 ? '' : '<p style="color:gray; font-size:12px;">No active streams</p>'}
                </div>
            `;
            
            container.appendChild(row);
            const shelf = document.getElementById(`shelf-${genreName.replace(/\s/g, '')}`);

            genreStreams.forEach(stream => {
                const card = document.createElement('div');
                card.className = 'stream-card';
                card.onclick = () => joinStream(stream[0]);
                card.innerHTML = `
                    <div class="stream-card-box">▶</div>
                    <div class="stream-card-name">${escapeHtml(stream[1])}</div>
                    <div class="stream-card-streamer">${escapeHtml(stream[2])}</div>
                `;
                shelf.appendChild(card);
            });
        });
    } catch (error) {
        console.error('Failed to load gallery:', error);
    }
}

// Check if user is subscribed to a channel
async function checkSubscriptionStatus(channelName) {
    try {
        const response = await fetch(`/viewers/${encodeURIComponent(currentUser)}/subscriptions`);
        const result = await response.json();
        const subscriptions = result.data || [];
        
        return subscriptions.some(sub => sub[0] === channelName);
    } catch (error) {
        console.error('Failed to check subscription status:', error);
        return false;
    }
}

// Subscribe to current streamer
async function subscribeToStreamer() {
    if (!currentStreamerName) {
        alert('No streamer selected');
        return;
    }
    
    if (isSubscribed) {
        // Unsubscribe
        if (!confirm(`Unsubscribe from ${currentStreamerName}?`)) {
            return;
        }
        
        try {
            const response = await fetch('/unsubscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: currentUser,
                    channelName: currentStreamerName
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                isSubscribed = false;
                updateSubscribeButton();
                alert(`Unsubscribed from ${currentStreamerName}`);
            } else {
                alert('Failed to unsubscribe. Please try again.');
            }
        } catch (error) {
            console.error('Error unsubscribing:', error);
            alert('Error unsubscribing. Please try again.');
        }
    } else {
        // Subscribe
        try {
            const response = await fetch('/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: currentUser,
                    channelName: currentStreamerName
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                isSubscribed = true;
                updateSubscribeButton();
                //alert(`Subscribed to ${currentStreamerName}`);
            } else {
                alert('Failed to subscribe. Please try again.');
            }
        } catch (error) {
            console.error('Error subscribing:', error);
            alert('Error subscribing. Please try again.');
        }
    }
}

// Update subscribe button appearance
function updateSubscribeButton() {
    if (subscribeBtn) {
        if (isSubscribed) {
            subscribeBtn.textContent = 'Unsubscribe';
            subscribeBtn.classList.add('subscribed');
        } else {
            subscribeBtn.textContent = 'Subscribe';
            subscribeBtn.classList.remove('subscribed');
        }
    }
}

// Join a stream by ID
async function joinStream(streamID) {
    if (!streamID) {
        alert('Invalid stream');
        return;
    }

    // First, clean up any current stream
    await cleanupCurrentStream();

    try {
        const response = await fetch(`/streams/${streamID}`);
        const result = await response.json();
        
        if (result.success && result.data) {
            // Stream exists and is online
            currentStreamID = streamID;
            currentStreamName = result.data[1];
            currentStreamerName = result.data[2];
            
            
            // Check subscription status
            isSubscribed = await checkSubscriptionStatus(currentStreamerName);
            updateSubscribeButton();
            
            // Update UI
            if (videoStatus) {
                videoStatus.textContent = `Watching: ${currentStreamName}`;
                videoStatus.style.display = 'block';
            }
            if (chatStatus) chatStatus.textContent = `Chat: ${currentStreamName}`;
            if (streamerInfo) streamerInfo.textContent = `Streamer: ${currentStreamerName}`;
            
            // Enable subscribe button
            if (subscribeBtn) subscribeBtn.disabled = false;
            
            if (chatInput) chatInput.disabled = false;
            if (sendMessageBtn) sendMessageBtn.disabled = false;
            
            if (chatMessagesDiv) chatMessagesDiv.innerHTML = '<div class="status-message">Loading messages...</div>';
            
            await loadChatMessages();
            startMessagePolling();
            
            // Start watching the stream, will trigger viewer-join via WebSocket
            const streamStatusElem = document.getElementById('streamStatus');
            if (streamStatusElem) streamStatusElem.textContent = 'Connecting to stream...';
            
            if (streamingHelper) {
                await streamingHelper.watchStream(streamID);
            }
        } else {
            alert('Stream is offline or does not exist');
        }
    } catch (error) {
        console.error('Failed to join stream:', error);
        alert('Error joining stream');
    }
}

// Cleanup function to stop all streaming activity
async function cleanupCurrentStream() {
    
    // Stop WebRTC connection first
    if (streamingHelper) {
        streamingHelper.stopWatching();
    }
    
    // Clear current stream state
    currentStreamID = null;
    currentStreamName = null;
    currentStreamerName = null;
    isSubscribed = false;
    
    // Disable subscribe button
    if (subscribeBtn) {
        subscribeBtn.disabled = true;
        subscribeBtn.textContent = 'Subscribe';
        subscribeBtn.classList.remove('subscribed');
    }
    
    // Clear video element completely
    const remoteVideo = document.getElementById('remoteVideo');
    if (remoteVideo) {
        if (remoteVideo.srcObject) {
            remoteVideo.srcObject.getTracks().forEach(track => track.stop());
            remoteVideo.srcObject = null;
        }
        remoteVideo.style.display = 'none';
        remoteVideo.pause();
        remoteVideo.load();
    }
    
    // Show placeholder and video status
    const videoPlaceholder = document.getElementById('videoPlaceholder');
    if (videoPlaceholder) {
        videoPlaceholder.style.display = 'flex';
    }
    
    // Reset video status text
    if (videoStatus) {
        videoStatus.textContent = 'Select a stream to watch';
        videoStatus.style.display = 'block';
    }
    
    // Reset chat
    if (chatStatus) chatStatus.textContent = 'Not in a stream';
    if (streamerInfo) streamerInfo.textContent = '';
    if (chatInput) chatInput.disabled = true;
    if (sendMessageBtn) sendMessageBtn.disabled = true;
    if (chatMessagesDiv) chatMessagesDiv.innerHTML = '<div class="status-message">Join a stream to start chatting</div>';
    
    // Clear polling
    if (messagePollingInterval) {
        clearInterval(messagePollingInterval);
        messagePollingInterval = null;
    }
    
    // Update stream status
    const streamStatusElem = document.getElementById('streamStatus');
    if (streamStatusElem) streamStatusElem.textContent = 'Stream offline';
}

// Load chat messages
async function loadChatMessages() {
    if (!currentStreamID) return;
    
    try {
        const chatroomResponse = await fetch(`/streams/${currentStreamID}/chatroom`);
        const chatroomResult = await chatroomResponse.json();
        
        if (chatroomResult.success && chatroomResult.data) {
            const chatRoomID = chatroomResult.data[0];
            const messagesResponse = await fetch(`/chatrooms/${chatRoomID}/messages`);
            const messagesResult = await messagesResponse.json();
            
            displayMessages(messagesResult.data || []);
        }
    } catch (error) {
        console.error('Failed to load messages:', error);
    }
}

// Display messages in chat
function displayMessages(messages) {
    if (!messages || messages.length === 0) {
        if (chatMessagesDiv.children.length === 0 || 
            (chatMessagesDiv.children.length === 1 && chatMessagesDiv.children[0].classList?.contains('status-message'))) {
            chatMessagesDiv.innerHTML = '<div class="status-message">No messages yet. Be the first to chat!</div>';
        }
        return;
    }
    
    chatMessagesDiv.innerHTML = '';
    
    messages.forEach(msg => {
        const messageTime = msg[0];
        const messageContent = msg[1];
        const messageSender = msg[2];
        addMessageToChat(messageSender, messageContent, messageTime);
    });
    
    chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
}

// Add a single message to chat
function addMessageToChat(username, content, timestamp) {
    const messageDiv = document.createElement('div');
    const isOwnMessage = username === currentUser;
    
    messageDiv.className = 'message';
    if (isOwnMessage) messageDiv.classList.add('message-own');
    
    const time = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();
    
    messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-username">${escapeHtml(username)}</span>
            <span class="message-time">${time}</span>
        </div>
        <div class="message-content">${escapeHtml(content)}</div>
    `;
    
    chatMessagesDiv.appendChild(messageDiv);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Send message
async function sendMessage() {
    const message = chatInput.value.trim();
    if (!message || !currentStreamID) return;
    
    try {
        // Get chatroom for this stream
        const chatroomResponse = await fetch(`/streams/${currentStreamID}/chatroom`);
        const chatroomResult = await chatroomResponse.json();
        
        if (chatroomResult.success && chatroomResult.data) {
            const chatRoomID = chatroomResult.data[0];
            const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
            
            const response = await fetch(`/chatrooms/${chatRoomID}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    time: timestamp,
                    contents: message,
                    sender: currentUser
                })
            });
            
            const result = await response.json();
            if (result.success) {
                chatInput.value = '';
                // Add message immediately
                addMessageToChat(currentUser, message, new Date().toISOString());
                chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
            } else {
                alert('Failed to send message');
            }
        }
    } catch (error) {
        console.error('Failed to send message:', error);
        alert('Error sending message');
    }
}

// Start message polling
function startMessagePolling() {
    if (messagePollingInterval) {
        clearInterval(messagePollingInterval);
    }
    messagePollingInterval = setInterval(loadChatMessages, 2000);
}

// Initialize streaming helper
function initStreaming() {
    if (window.streamingHelper) {
        window.streamingHelper.init();
        
        window.onRemoteStream = (stream) => {
            console.log('Received remote stream');
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo) {
                remoteVideo.srcObject = stream;
                remoteVideo.style.display = 'block';
                remoteVideo.play().catch(e => console.error('Play error:', e));
                
                const videoPlaceholder = document.getElementById('videoPlaceholder');
                if (videoPlaceholder) videoPlaceholder.style.display = 'block';
                
                const videoStatusElem = document.getElementById('videoStatus');
                if (videoStatusElem) videoStatusElem.style.display = 'none';
                
                const streamStatusElem = document.getElementById('streamStatus');
                if (streamStatusElem) streamStatusElem.textContent = 'Watching stream...';
            }
        };
        
        window.onStreamEnded = () => {
            const streamStatusElem = document.getElementById('streamStatus');
            if (streamStatusElem) streamStatusElem.textContent = 'Stream has ended';
            
            // Don't call cleanupCurrentStream here - it will be called by joinStream when needed
            // Just reset the video display
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo) {
                if (remoteVideo.srcObject) {
                    remoteVideo.srcObject.getTracks().forEach(track => track.stop());
                    remoteVideo.srcObject = null;
                }
                remoteVideo.style.display = 'none';
            }
            
            const videoPlaceholder = document.getElementById('videoPlaceholder');
            if (videoPlaceholder) {
                videoPlaceholder.style.display = 'flex';
            }
            
            if (videoStatus) {
                videoStatus.textContent = 'Select a stream to watch';
                videoStatus.style.display = 'block';
            }
            
            if (chatStatus) chatStatus.textContent = 'Not in a stream';
            if (streamerInfo) streamerInfo.textContent = '';
            if (chatInput) chatInput.disabled = true;
            if (sendMessageBtn) sendMessageBtn.disabled = true;
            if (chatMessagesDiv) chatMessagesDiv.innerHTML = '<div class="status-message">Join a stream to start chatting</div>';
            
            // Disable subscribe button
            if (subscribeBtn) {
                subscribeBtn.disabled = true;
                subscribeBtn.textContent = 'Subscribe';
                subscribeBtn.classList.remove('subscribed');
            }
            
            if (messagePollingInterval) {
                clearInterval(messagePollingInterval);
                messagePollingInterval = null;
            }
            
            currentStreamID = null;
            currentStreamName = null;
            currentStreamerName = null;
            isSubscribed = false;
            
            loadStreams();
        };
        
        window.onStreamOffline = (message) => {
            const streamStatusElem = document.getElementById('streamStatus');
            if (streamStatusElem) streamStatusElem.textContent = 'Stream offline';
        };
    }
}

// Event listeners
if (sendMessageBtn) sendMessageBtn.addEventListener('click', sendMessage);
if (chatInput) chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
if (subscribeBtn) subscribeBtn.addEventListener('click', subscribeToStreamer);

// Initialize
loadStreams();

// Initialize streaming when page loads
document.addEventListener('DOMContentLoaded', () => {
    initStreaming();
});
