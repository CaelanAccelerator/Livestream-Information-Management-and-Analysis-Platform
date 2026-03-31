// State variables
let currentStreamID = null;
let currentStreamName = null;
let isBroadcaster = false;
let isModerator = false;
let messagePollingInterval = null;

//let streamingHelper = null; global from const streamingHelper = new StreamingHelper(); in streaming.js
let isStreamingActive = false;

// DOM elements
const endStreamBtn = document.getElementById('endStreamBtn');
const broadcasterPanel = document.getElementById('broadcasterPanel');
const currentStreamNameSpan = document.getElementById('currentStreamName');
const chatMessagesDiv = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendMessageBtn = document.getElementById('sendMessageBtn');
const chatStatus = document.getElementById('chatStatus');
const videoPlaceholder = document.getElementById('videoPlaceholder');
const videoStatus = document.getElementById('videoStatus');
const videoPlayer = document.getElementById('videoPlayer');

const startStreamBtn = document.getElementById('startStreamBtn');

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
                    <button class="create-stream-mini-btn" onclick="createStream('${genreName}')">+</button>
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
                `;
                shelf.appendChild(card);
            });
        });
    } catch (error) {
        console.error('Failed to load gallery:', error);
    }
}

// Join a stream by ID
async function joinStream(streamID) {
    if (!streamID) {
        alert('Invalid stream');
        return;
    }

    try {
        const response = await fetch(`/streams/${streamID}`);
        const result = await response.json();
        
        if (result.success) {
            currentStreamID = streamID;
            currentStreamName = result.data[1];
            
            videoStatus.textContent = `Watching: ${currentStreamName}`;
            chatStatus.textContent = `Chat: ${currentStreamName}`;
            
            chatInput.disabled = false;
            sendMessageBtn.disabled = false;
            
            chatMessagesDiv.innerHTML = '<div class="status-message">Loading messages...</div>';
            
            await checkBroadcasterStatus();
            await checkModeratorStatus();
            await loadChatMessages();
            startMessagePolling();
            
            broadcasterPanel.style.display = isBroadcaster ? 'block' : 'none';
            if (isBroadcaster) {
                currentStreamNameSpan.textContent = currentStreamName;
            }
        } else {
            alert('Failed to join stream');
        }
    } catch (error) {
        console.error('Failed to join stream:', error);
        alert('Error joining stream');
    }
}

// Create new stream
async function createStream(genreName) {
    if (!genreName) {
        alert('Please select a genre first');
        return;
    }
    
    const streamName = prompt('Enter stream name:');
    if (!streamName) return;
    
    try {
        const newStreamID = Date.now();
        
        // Create the stream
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
            // Create chatroom for this stream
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
            await loadStreams();
            await joinStream(newStreamID);
        } else {
            alert('Failed to create stream');
        }
    } catch (error) {
        console.error('Failed to create stream:', error);
        alert('Error creating stream');
    }
}

// Check if current user is broadcaster
async function checkBroadcasterStatus() {
    try {
        const response = await fetch(`/streams/${currentStreamID}`);
        const streamResult = await response.json();
        if (streamResult.success && streamResult.data[2] === currentUser) {
            isBroadcaster = true;
        }
    } catch (error) {
        console.error('Failed to check broadcaster status:', error);
    }
}

// Check if current user is moderator for this stream
async function checkModeratorStatus() {
    try {
        const response = await fetch(`/streams/${currentStreamID}/moderators`);
        const result = await response.json();
        
        if (result.data) {
            isModerator = result.data.some(mod => mod[0] === currentUser);
        }
    } catch (error) {
        console.error('Failed to check moderator status:', error);
    }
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

// End stream
async function endStream() {
    if (!confirm('End this stream?')) return;
    
    try {
        const response = await fetch('/streams/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ streamID: currentStreamID })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Stream ended');
            
            currentStreamID = null;
            isBroadcaster = false;
            broadcasterPanel.style.display = 'none';
            chatInput.disabled = true;
            sendMessageBtn.disabled = true;
            videoStatus.textContent = 'Select a stream to watch';
            chatStatus.textContent = 'Not in a stream';
            chatMessagesDiv.innerHTML = '<div class="status-message">Join a stream to start chatting</div>';
            
            if (messagePollingInterval) {
                clearInterval(messagePollingInterval);
                messagePollingInterval = null;
            }
            
            await loadStreams();
        } else {
            alert('Failed to end stream');
        }
    } catch (error) {
        console.error('Failed to end stream:', error);
        alert('Error ending stream');
    }
}

// Start message polling
function startMessagePolling() {
    if (messagePollingInterval) {
        clearInterval(messagePollingInterval);
    }
    messagePollingInterval = setInterval(loadChatMessages, 2000);
}

// Event listeners
endStreamBtn.addEventListener('click', endStream);
sendMessageBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});


// Initialize
loadStreams();



























































// Initialize streaming when page loads
async function initStreaming() {
    if (window.streamingHelper) {
        window.streamingHelper.init();
        
        window.onLocalStream = (stream) => {
            // This is for broadcasters only
            const localVideo = document.getElementById('localVideo');
            if (localVideo) {
                localVideo.srcObject = stream;
                localVideo.style.display = 'block';
                const videoPlaceholder = document.getElementById('videoPlaceholder');
                if (videoPlaceholder) videoPlaceholder.style.display = 'block';
                const videoStatus = document.getElementById('videoStatus');
                if (videoStatus) videoStatus.style.display = 'none';
            }
        };
        
        window.onRemoteStream = (stream) => {
            console.log('onRemoteStream called with stream:', stream);
            console.log('Video tracks:', stream.getVideoTracks());
            
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo) {
                remoteVideo.srcObject = stream;
                remoteVideo.style.display = 'block';
                remoteVideo.play().catch(e => console.error('Play error:', e));
                
                // Hide placeholder and show video
                const videoPlaceholder = document.getElementById('videoPlaceholder');
                if (videoPlaceholder) videoPlaceholder.style.display = 'block';
                
                const videoStatus = document.getElementById('videoStatus');
                if (videoStatus) videoStatus.style.display = 'none';
                
                const streamStatus = document.getElementById('streamStatus');
                if (streamStatus) streamStatus.textContent = 'Watching stream...';
                
                console.log('Remote video element:', remoteVideo);
                console.log('Stream attached successfully');
            } else {
                console.error('remoteVideo element not found!');
            }
        };
        
        window.onStreamEnded = () => {
            const streamStatus = document.getElementById('streamStatus');
            if (streamStatus) streamStatus.textContent = 'Stream has ended';
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo && remoteVideo.srcObject) {
                remoteVideo.srcObject = null;
                remoteVideo.style.display = 'none';
            }
        };
        
        window.onStreamOffline = (message) => {
            const streamStatus = document.getElementById('streamStatus');
            if (streamStatus) streamStatus.textContent = message;
        };
    }
}

// Join a stream by ID
async function joinStream(streamID) {
    if (!streamID) {
        alert('Invalid stream');
        return;
    }

    try {
        const response = await fetch(`/streams/${streamID}`);
        const result = await response.json();
        
        if (result.success) {
            currentStreamID = streamID;
            currentStreamName = result.data[1];
            
            // Safely update DOM elements
            const videoStatusElem = document.getElementById('videoStatus');
            if (videoStatusElem) videoStatusElem.textContent = `Watching: ${currentStreamName}`;
            
            const chatStatusElem = document.getElementById('chatStatus');
            if (chatStatusElem) chatStatusElem.textContent = `Chat: ${currentStreamName}`;
            
            if (chatInput) chatInput.disabled = false;
            if (sendMessageBtn) sendMessageBtn.disabled = false;
            
            if (chatMessagesDiv) chatMessagesDiv.innerHTML = '<div class="status-message">Loading messages...</div>';
            
            await checkBroadcasterStatus();
            await checkModeratorStatus();
            await loadChatMessages();
            startMessagePolling();
            
            if (broadcasterPanel) {
                broadcasterPanel.style.display = isBroadcaster ? 'block' : 'none';
            }
            
            if (isBroadcaster) {
                const currentStreamNameSpanElem = document.getElementById('currentStreamName');
                if (currentStreamNameSpanElem) currentStreamNameSpanElem.textContent = currentStreamName;
                
                const startStreamBtn = document.getElementById('startStreamBtn');
                if (startStreamBtn) startStreamBtn.style.display = 'block';
                
                // Initialize streaming as broadcaster
                if (streamingHelper) {
                    // Don't automatically start - wait for user to click "Go Live"
                    console.log('Ready to start broadcasting');
                }
            } else {
                // Viewer: start watching
                const streamStatusElem = document.getElementById('streamStatus');
                if (streamStatusElem) streamStatusElem.textContent = 'Connecting to stream...';
                
                if (streamingHelper) {
                    await streamingHelper.watchStream(streamID);
                }
            }
        } else {
            alert('Failed to join stream');
        }
    } catch (error) {
        console.error('Failed to join stream:', error);
        alert('Error joining stream');
    }
}

// Add function to start broadcasting
async function startBroadcasting() {
    if (!currentStreamID) {
        alert('No stream selected');
        return;
    }
    
    const streamStatusElem = document.getElementById('streamStatus');
    if (streamStatusElem) streamStatusElem.textContent = 'Starting broadcast...';
    
    if (streamingHelper) {
        const success = await streamingHelper.startBroadcast(currentStreamID);
        
        if (success) {
            isStreamingActive = true;
            const startStreamBtn = document.getElementById('startStreamBtn');
            if (startStreamBtn) startStreamBtn.style.display = 'none';
            if (streamStatusElem) streamStatusElem.textContent = 'Live now!';
        } else {
            if (streamStatusElem) streamStatusElem.textContent = 'Failed to start broadcast';
        }
    }
}

// Modify endStream function
async function endStream() {
    if (!confirm('End this stream?')) return;
    
    // Stop broadcasting if active
    if (isStreamingActive) {
        streamingHelper.stopBroadcast();
        isStreamingActive = false;
    }
    
    try {
        const response = await fetch('/streams/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ streamID: currentStreamID })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Stream ended');
            
            // Clear video
            const localVideo = document.getElementById('localVideo');
            const remoteVideo = document.getElementById('remoteVideo');
            if (localVideo.srcObject) {
                localVideo.srcObject.getTracks().forEach(track => track.stop());
                localVideo.srcObject = null;
            }
            if (remoteVideo.srcObject) {
                remoteVideo.srcObject = null;
            }
            
            currentStreamID = null;
            isBroadcaster = false;
            isStreamingActive = false;
            broadcasterPanel.style.display = 'none';
            chatInput.disabled = true;
            sendMessageBtn.disabled = true;
            videoStatus.textContent = 'Select a stream to watch';
            chatStatus.textContent = 'Not in a stream';
            chatMessagesDiv.innerHTML = '<div class="status-message">Join a stream to start chatting</div>';
            document.getElementById('startStreamBtn').style.display = 'none';
            document.getElementById('streamStatus').textContent = 'Stream offline';
            
            if (messagePollingInterval) {
                clearInterval(messagePollingInterval);
                messagePollingInterval = null;
            }
            
            await loadStreams();
        } else {
            alert('Failed to end stream');
        }
    } catch (error) {
        console.error('Failed to end stream:', error);
        alert('Error ending stream');
    }
}

// Add event listener for start stream button
document.getElementById('startStreamBtn')?.addEventListener('click', startBroadcasting);

// Initialize streaming when page loads
document.addEventListener('DOMContentLoaded', () => {
    initStreaming();
});



























// Add this to livestream.js to debug video elements
function checkVideoElements() {
    const remoteVideo = document.getElementById('remoteVideo');
    const videoPlaceholder = document.getElementById('videoPlaceholder');
    const videoStatus = document.getElementById('videoStatus');
    
    console.log('Remote video element:', remoteVideo);
    console.log('Remote video display:', remoteVideo ? remoteVideo.style.display : 'not found');
    console.log('Video placeholder:', videoPlaceholder);
    console.log('Video status:', videoStatus);
}

// Call this after joinStream
// Add to the end of joinStream function:
setTimeout(checkVideoElements, 1000);