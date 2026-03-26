// State variables
// currentUser is set in verifyAuth.js
let currentStreamID = null;
let currentStreamName = null;
let isBroadcaster = false;
let isModerator = false;
let lastMessageTimestamp = null;
let messagePollingInterval = null;

// DOM elements
const streamSelect = document.getElementById('streamSelect');
const joinStreamBtn = document.getElementById('joinStreamBtn');
const createStreamBtn = document.getElementById('createStreamBtn');
const refreshStreamsBtn = document.getElementById('refreshStreamsBtn');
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

// Load available streams
async function loadStreams() {
    try {
        const response = await fetch('/streams');
        const result = await response.json();
        
        streamSelect.innerHTML = '<option value="">-- Select a Stream --</option>';
        
        if (result.data && result.data.length > 0) {
            result.data.forEach(stream => {
                const option = document.createElement('option');
                option.value = stream[0]; // streamID
                option.textContent = `${stream[1]} - ${stream[2]} (${stream[3]} views)`;
                streamSelect.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.disabled = true;
            option.textContent = 'No active streams';
            streamSelect.appendChild(option);
        }
    } catch (error) {
        console.error('Failed to load streams:', error);
    }
}

// Join a stream
async function joinStream() {
    const streamID = streamSelect.value;
    if (!streamID) {
        alert('Please select a stream to join');
        return;
    }

    try {
        const response = await fetch(`/streams/${streamID}`);
        const result = await response.json();
        
        if (result.success) {
            currentStreamID = streamID;
            currentStreamName = result.data[1];
            
            // Update UI
            videoStatus.textContent = `Watching: ${currentStreamName}`;
            chatStatus.textContent = `Chat: ${currentStreamName}`;
            
            // Enable chat
            chatInput.disabled = false;
            sendMessageBtn.disabled = false;
            
            // Check if user is broadcaster
            await checkBroadcasterStatus();
            
            // Check if user is moderator
            await checkModeratorStatus();
            
            // Load chat messages
            loadChatMessages();
            
            // Start polling for new messages
            startMessagePolling();
            
            // Clear chat messages display
            if (messagePollingInterval) {
                clearInterval(messagePollingInterval);
            }
            messagePollingInterval = setInterval(loadChatMessages, 3000);
            
            // Show broadcaster panel if applicable
            if (isBroadcaster) {
                broadcasterPanel.style.display = 'block';
                currentStreamNameSpan.textContent = currentStreamName;
            } else {
                broadcasterPanel.style.display = 'none';
            }
        } else {
            alert('Failed to join stream');
        }
    } catch (error) {
        console.error('Failed to join stream:', error);
        alert('Error joining stream');
    }
}

// Check if current user is broadcaster
async function checkBroadcasterStatus() {
    try {
        const response = await fetch(`/livestreamers/${currentUser}`);
        if (response.ok) {
            const result = await response.json();
            if (result.success && result.data) {
                // Check if this stream belongs to this broadcaster
                const streamResponse = await fetch(`/streams/${currentStreamID}`);
                const streamResult = await streamResponse.json();
                if (streamResult.success && streamResult.data[2] === currentUser) {
                    isBroadcaster = true;
                }
            }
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
        // Fetch chatroom for this stream
        const chatroomResponse = await fetch(`/streams/${currentStreamID}/chatroom`);
        const chatroomResult = await chatroomResponse.json();
        
        if (chatroomResult.success && chatroomResult.data) {
            const chatRoomID = chatroomResult.data[0];
            
            // Fetch messages
            const messagesResponse = await fetch(`/chatrooms/${chatRoomID}/messages`);
            const messagesResult = await messagesResponse.json();
            
            if (messagesResult.data) {
                displayMessages(messagesResult.data);
            }
        }
    } catch (error) {
        console.error('Failed to load messages:', error);
    }
}

// Display messages in chat
function displayMessages(messages) {
    if (!messages || messages.length === 0) {
        if (chatMessagesDiv.children.length === 0 || 
            (chatMessagesDiv.children.length === 1 && chatMessagesDiv.children[0].classList.contains('status-message'))) {
            chatMessagesDiv.innerHTML = '<div class="status-message">No messages yet. Be the first to chat!</div>';
        }
        return;
    }
    
    // Clear status message if present
    if (chatMessagesDiv.children.length === 1 && chatMessagesDiv.children[0].classList.contains('status-message')) {
        chatMessagesDiv.innerHTML = '';
    }
    
    // Display each message
    messages.forEach(msg => {
        const messageTime = msg[0]; // time
        const messageContent = msg[1]; // contents
        const messageSender = msg[2]; // sender
        
        // Check if message already exists (simple check by content and time)
        const existingMessages = chatMessagesDiv.querySelectorAll('.message');
        let exists = false;
        for (let existing of existingMessages) {
            if (existing.querySelector('.message-content')?.textContent === messageContent &&
                existing.querySelector('.message-time')?.textContent.includes(new Date(messageTime).toLocaleTimeString())) {
                exists = true;
                break;
            }
        }
        
        if (!exists) {
            addMessageToChat(messageSender, messageContent, messageTime);
        }
    });
    
    // Scroll to bottom
    chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
}

// Add a single message to chat
function addMessageToChat(username, content, timestamp) {
    const messageDiv = document.createElement('div');
    const isOwnMessage = username === currentUser;
    const isMod = isModerator && username !== currentUser;
    
    messageDiv.className = 'message';
    if (isOwnMessage) messageDiv.classList.add('message-own');
    if (isMod) messageDiv.classList.add('message-moderator');
    
    const time = new Date(timestamp).toLocaleTimeString();
    const messageId = `${username}_${timestamp}`;
    
    messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-username">${username}</span>
            <span class="message-time">${time}</span>
        </div>
        <div class="message-content">${escapeHtml(content)}</div>
        ${isModerator && !isOwnMessage ? `<span class="delete-btn" onclick="deleteMessage('${messageId}', '${username}', '${timestamp}')">Delete</span>` : ''}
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
// TODO Causes duplicate message to be sent. Simplify to just add messages from polling database.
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

// Delete message (moderator only)
async function deleteMessage(messageId, username, timestamp) {
    if (!confirm('Delete this message?')) return;
    
    // TODO placeholder garbage.
    alert('Message deletion endpoint not yet implemented. This would delete the message from the database.');
}

// Create new stream
async function createStream() {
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
                genreName: 'testGenre1' // Placeholder. Need genre selection UI
            })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Stream created successfully!');
            
            // Create chatroom for this stream
            const chatRoomID = newStreamID + 1000;
            const createDate = new Date().toISOString().slice(0, 10);
            
            const chatResponse = await fetch('/chatrooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chatRoomID: chatRoomID,
                    chatRules: 'Be respectful!',
                    createdDate: createDate,
                    streamID: newStreamID
                })
            });
            
            await chatResponse.json();
            
            // Refresh streams and join the new one
            await loadStreams();
            streamSelect.value = newStreamID;
            await joinStream();
        } else {
            alert('Failed to create stream');
        }
    } catch (error) {
        console.error('Failed to create stream:', error);
        alert('Error creating stream');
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
            
            // Reset UI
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
    messagePollingInterval = setInterval(loadChatMessages, 3000);
}

// Event listeners
joinStreamBtn.addEventListener('click', joinStream);
createStreamBtn.addEventListener('click', createStream);
refreshStreamsBtn.addEventListener('click', loadStreams);
endStreamBtn.addEventListener('click', endStream);
sendMessageBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// Initialize
loadStreams();
