// WebRTC Streaming Helper
class StreamingHelper {
    constructor() {
        this.socket = null;
        this.peer = null;
        this.localStream = null;
        this.isBroadcaster = false;
        this.currentStreamID = null;
        this.viewers = new Map();
    }

    // Initialize socket connection
    init() {
        console.log('Initializing streaming helper...');
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to streaming server');
        });

        this.socket.on('broadcaster-ready-confirm', () => {
            console.log('Broadcaster registered successfully');
            if (window.onBroadcasterReady) window.onBroadcasterReady();
        });

        this.socket.on('viewer-request', (viewerId) => {
            console.log('Received viewer request from:', viewerId);
            this.handleViewerRequest(viewerId);
        });

        this.socket.on('offer', async (data) => {
            console.log('Received offer');
            await this.handleOffer(data);
        });

        this.socket.on('answer', (data) => {
            console.log('Received answer');
            this.handleAnswer(data);
        });

        this.socket.on('ice-candidate', (data) => {
            console.log('Received ICE candidate');
            this.handleIceCandidate(data);
        });

        this.socket.on('stream-ended', () => {
            console.log('Stream ended');
            this.stopWatching();
            if (window.onStreamEnded) window.onStreamEnded();
        });

        this.socket.on('viewer-left', (viewerId) => {
            console.log('Viewer left:', viewerId);
            this.viewers.delete(viewerId);
            if (window.onViewerCount) window.onViewerCount(this.viewers.size);
        });
        
        this.socket.on('viewer-count', (count) => {
            console.log('Viewer count updated:', count);
            if (window.onViewerCount) window.onViewerCount(count);
        });
        
        this.socket.on('stream-offline', (message) => {
            console.error('Stream offline:', message);
            if (window.onStreamOffline) window.onStreamOffline(message);
        });
    }

    // Start broadcasting with screen share
    async startBroadcast(streamID) {
        console.log('Starting broadcast for stream:', streamID);
        
        try {
            this.isBroadcaster = true;
            this.currentStreamID = streamID;
            
            // Use getDisplayMedia for screen sharing instead of getUserMedia
            this.localStream = await navigator.mediaDevices.getDisplayMedia({ 
                video: true,
                audio: true  // This will share system audio if supported
            });
            
            // Show local video
            if (window.onLocalStream) {
                window.onLocalStream(this.localStream);
            }
            
            // Join as broadcaster
            if (!this.socket) {
                console.error('Socket not initialized');
                return false;
            }
            
            this.socket.emit('broadcaster-join', streamID);
            console.log('Emitted broadcaster-join for stream:', streamID);
            
            // Handle when user stops screen sharing via browser UI
            this.localStream.getVideoTracks()[0].onended = () => {
                console.log('Screen sharing was stopped by user');
                this.stopBroadcast();
                if (window.onStreamEnded) window.onStreamEnded();
            };
            
            return true;
        } catch (error) {
            console.error('Failed to start broadcast:', error);
            if (error.name === 'NotAllowedError') {
                alert('Please allow screen sharing to stream.');
            } else if (error.name === 'NotFoundError') {
                alert('No screen sharing source found.');
            } else {
                alert('Could not start screen sharing. Please check permissions.\n\nError: ' + error.message);
            }
            return false;
        }
    }

    // Watch a stream (for viewer)
    async watchStream(streamID) {
        console.log('Watching stream:', streamID);
        try {
            this.isBroadcaster = false;
            this.currentStreamID = streamID;
            
            // Join as viewer
            if (!this.socket) {
                console.error('Socket not initialized');
                return false;
            }
            
            this.socket.emit('viewer-join', streamID);
            console.log('Emitted viewer-join for stream:', streamID);
            
            return true;
        } catch (error) {
            console.error('Failed to watch stream:', error);
            return false;
        }
    }

    // Handle viewer request (broadcaster side)
    async handleViewerRequest(viewerId) {
        console.log('Handling viewer request from:', viewerId);
        if (!this.localStream) {
            console.error('No local stream available');
            return;
        }
        
        // Create peer connection for this viewer
        const peer = new SimplePeer({
            initiator: true,
            trickle: false,
            stream: this.localStream
        });
        
        peer.on('signal', (data) => {
            console.log('Sending offer to viewer:', viewerId);
            this.socket.emit('offer', {
                target: viewerId,
                offer: data,
                streamID: this.currentStreamID
            });
        });
        
        peer.on('connect', () => {
            console.log('Connected to viewer:', viewerId);
        });
        
        peer.on('error', (err) => {
            console.error('Peer error with viewer', viewerId, ':', err);
        });
        
        this.viewers.set(viewerId, peer);
    }

    // Handle offer (viewer side)
    async handleOffer(data) {
        console.log('Handling offer from broadcaster');
        if (this.isBroadcaster) return;
        
        this.peer = new SimplePeer({
            initiator: false,
            trickle: false
        });
        
        this.peer.on('signal', (signalData) => {
            console.log('Sending answer to broadcaster');
            this.socket.emit('offer', {
                target: data.broadcasterId,
                answer: signalData,
                streamID: this.currentStreamID
            });
        });
        
        this.peer.on('stream', (remoteStream) => {
            console.log('Received remote stream!', remoteStream);
            console.log('Stream tracks:', remoteStream.getTracks());
            
            // Show remote video
            if (window.onRemoteStream) {
                window.onRemoteStream(remoteStream);
            } else {
                // Fallback: try to attach directly
                const remoteVideo = document.getElementById('remoteVideo');
                if (remoteVideo) {
                    remoteVideo.srcObject = remoteStream;
                    remoteVideo.style.display = 'block';
                    remoteVideo.play().catch(e => console.error('Error playing video:', e));
                    console.log('Attached remote stream to video element');
                }
            }
        });
        
        this.peer.on('error', (err) => {
            console.error('Peer error:', err);
        });
        
        this.peer.signal(data.offer);
    }

    // Handle answer (broadcaster side)
    handleAnswer(data) {
        console.log('Handling answer from viewer');
        for (const [viewerId, peer] of this.viewers.entries()) {
            if (peer) {
                peer.signal(data.answer);
                break;
            }
        }
    }

    // Handle ICE candidate
    handleIceCandidate(data) {
        console.log('Handling ICE candidate');
        if (this.peer && !this.isBroadcaster) {
            this.peer.signal(data.candidate);
        } else {
            for (const [viewerId, peer] of this.viewers.entries()) {
                if (peer) {
                    peer.signal(data.candidate);
                    break;
                }
            }
        }
    }

    // Stop broadcasting
    stopBroadcast() {
        console.log('Stopping broadcast');
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }
        
        for (const [viewerId, peer] of this.viewers.entries()) {
            peer.destroy();
        }
        this.viewers.clear();
        
        this.isBroadcaster = false;
        this.currentStreamID = null;
    }

    // Stop watching
    stopWatching() {
        console.log('Stopping watch');
        if (this.peer) {
            this.peer.destroy();
            this.peer = null;
        }
        
        this.isBroadcaster = false;
        this.currentStreamID = null;
    }
}

// Initialize global streaming helper
var streamingHelper = new StreamingHelper();