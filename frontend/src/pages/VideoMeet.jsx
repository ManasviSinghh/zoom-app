import React, { useEffect, useRef, useState, useCallback } from 'react'
import io from "socket.io-client";
import { Badge, IconButton, TextField, Typography, Box } from '@mui/material';
import { Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import ChatIcon from '@mui/icons-material/Chat'
import CloseIcon from '@mui/icons-material/Close'
import SendIcon from '@mui/icons-material/Send'
import server from '../environment';

const server_url = server;

var connections = {};

const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" }
    ]
}

export default function VideoMeetComponent() {
    var socketRef = useRef();
    let socketIdRef = useRef();
    let localVideoref = useRef();

    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);
    let [video, setVideo] = useState(false);
    let [audio, setAudio] = useState(false);
    let [screen, setScreen] = useState(false);
    let [showModal, setModal] = useState(false);
    let [screenAvailable, setScreenAvailable] = useState(false);
    let [messages, setMessages] = useState([])
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(0);
    let [askForUsername, setAskForUsername] = useState(true);
    let [username, setUsername] = useState("");
    let [isConnected, setIsConnected] = useState(false);

    const videoRef = useRef([])
    let [videos, setVideos] = useState([])

    const getPermissions = useCallback(async () => {
        try {
            const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoPermission) {
                setVideoAvailable(true);
                console.log('Video permission granted');
                videoPermission.getTracks().forEach(track => track.stop());
            }
        } catch (error) {
            setVideoAvailable(false);
            console.log('Video permission denied');
        }

        try {
            const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (audioPermission) {
                setAudioAvailable(true);
                console.log('Audio permission granted');
                audioPermission.getTracks().forEach(track => track.stop());
            }
        } catch (error) {
            setAudioAvailable(false);
            console.log('Audio permission denied');
        }

        if (navigator.mediaDevices.getDisplayMedia) {
            setScreenAvailable(true);
        } else {
            setScreenAvailable(false);
        }
    }, []);

    useEffect(() => {
        console.log("Initializing VideoMeet component");
        getPermissions();
    }, [getPermissions]);

    const silence = useCallback(() => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }, []);
    
    const black = useCallback(({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }, []);

    const getUserMediaSuccess = useCallback((stream) => {
        try {
            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop())
            }
        } catch (e) { 
            console.log("Error stopping tracks:", e) 
        }

        window.localStream = stream
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream
        }

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log("Error setting local description:", e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setVideo(false);
            setAudio(false);

            try {
                if (localVideoref.current && localVideoref.current.srcObject) {
                    let tracks = localVideoref.current.srcObject.getTracks()
                    tracks.forEach(track => track.stop())
                }
            } catch (e) { 
                console.log("Error stopping video tracks:", e) 
            }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            if (localVideoref.current) {
                localVideoref.current.srcObject = window.localStream
            }

            for (let id in connections) {
                connections[id].addStream(window.localStream)

                connections[id].createOffer().then((description) => {
                    connections[id].setLocalDescription(description)
                        .then(() => {
                            socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                        })
                        .catch(e => console.log("Error in offer creation:", e))
                })
            }
        })
    }, [black, silence]);

    const getUserMedia = useCallback(() => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .catch((e) => console.log("Error getting user media:", e))
        } else {
            try {
                if (localVideoref.current && localVideoref.current.srcObject) {
                    let tracks = localVideoref.current.srcObject.getTracks()
                    tracks.forEach(track => track.stop())
                }
            } catch (e) { 
                console.log("Error stopping tracks:", e)
            }
        }
    }, [video, audio, videoAvailable, audioAvailable, getUserMediaSuccess]);

    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();
        }
    }, [video, audio, getUserMedia]);

    const getDislayMediaSuccess = useCallback((stream) => {
        try {
            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop())
            }
        } catch (e) { 
            console.log("Error stopping display tracks:", e) 
        }

        window.localStream = stream
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream
        }

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log("Error in screen share offer:", e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false)

            try {
                if (localVideoref.current && localVideoref.current.srcObject) {
                    let tracks = localVideoref.current.srcObject.getTracks()
                    tracks.forEach(track => track.stop())
                }
            } catch (e) { 
                console.log("Error stopping screen tracks:", e)
            }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            if (localVideoref.current) {
                localVideoref.current.srcObject = window.localStream
            }

            getUserMedia()
        })
    }, [black, silence, getUserMedia]);

    const getDislayMedia = useCallback(() => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDislayMediaSuccess)
                    .catch((e) => console.log("Screen share error:", e))
            }
        }
    }, [screen, getDislayMediaSuccess]);

    useEffect(() => {
        if (screen !== undefined) {
            getDislayMedia();
        }
    }, [screen, getDislayMedia]);

    const gotMessageFromServer = useCallback((fromId, message) => {
        try {
            var signal = JSON.parse(message)

            if (fromId !== socketIdRef.current) {
                if (signal.sdp) {
                    connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                        if (signal.sdp.type === 'offer') {
                            connections[fromId].createAnswer().then((description) => {
                                connections[fromId].setLocalDescription(description).then(() => {
                                    socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                                }).catch(e => console.log("Error setting local description in answer:", e))
                            }).catch(e => console.log("Error creating answer:", e))
                        }
                    }).catch(e => console.log("Error setting remote description:", e))
                }

                if (signal.ice) {
                    connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log("Error adding ice candidate:", e))
                }
            }
        } catch (error) {
            console.log("Error parsing message from server:", error)
        }
    }, []);

    const addMessage = useCallback((data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data, timestamp: new Date() }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    }, []);

    const connectToSocketServer = useCallback(() => {
        socketRef.current = io.connect(server_url, { 
            secure: false,
            transports: ['websocket', 'polling']
        })

        socketRef.current.on('connect', () => {
            console.log('Connected to server:', socketRef.current.id);
            setIsConnected(true);
            socketRef.current.emit('join-call', window.location.href)
            socketIdRef.current = socketRef.current.id
        });

        socketRef.current.on('disconnect', () => {
            console.log('Disconnected from server');
            setIsConnected(false);
        });

        socketRef.current.on('signal', gotMessageFromServer)
        socketRef.current.on('chat-message', addMessage)

        socketRef.current.on('user-left', (id) => {
            console.log('User left:', id);
            setVideos((videos) => videos.filter((video) => video.socketId !== id))
        })

        socketRef.current.on('user-joined', (id, clients) => {
            console.log('User joined:', id, 'Total clients:', clients.length);
            
            clients.forEach((socketListId) => {
                connections[socketListId] = new RTCPeerConnection(peerConfigConnections)
                
                connections[socketListId].onicecandidate = function (event) {
                    if (event.candidate != null) {
                        socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                    }
                }

                connections[socketListId].onaddstream = (event) => {
                    console.log('Received stream from:', socketListId);
                    let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                    if (videoExists) {
                        setVideos(videos => {
                            const updatedVideos = videos.map(video =>
                                video.socketId === socketListId ? { ...video, stream: event.stream } : video
                            );
                            videoRef.current = updatedVideos;
                            return updatedVideos;
                        });
                    } else {
                        let newVideo = {
                            socketId: socketListId,
                            stream: event.stream,
                            autoplay: true,
                            playsinline: true
                        };

                        setVideos(videos => {
                            const updatedVideos = [...videos, newVideo];
                            videoRef.current = updatedVideos;
                            return updatedVideos;
                        });
                    }
                };

                if (window.localStream !== undefined && window.localStream !== null) {
                    connections[socketListId].addStream(window.localStream)
                } else {
                    let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                    window.localStream = blackSilence()
                    connections[socketListId].addStream(window.localStream)
                }
            })

            if (id === socketIdRef.current) {
                for (let id2 in connections) {
                    if (id2 === socketIdRef.current) continue

                    try {
                        connections[id2].addStream(window.localStream)
                    } catch (e) { 
                        console.log("Error adding stream:", e)
                    }

                    connections[id2].createOffer().then((description) => {
                        connections[id2].setLocalDescription(description)
                            .then(() => {
                                socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                            })
                            .catch(e => console.log("Error in connection offer:", e))
                    })
                }
            }
        })
    }, [gotMessageFromServer, addMessage, black, silence]);

    const getMedia = useCallback(() => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        connectToSocketServer();
    }, [videoAvailable, audioAvailable, connectToSocketServer]);

    const handleVideo = () => {
        setVideo(!video);
    }
    
    const handleAudio = () => {
        setAudio(!audio)
    }
    
    const handleScreen = () => {
        setScreen(!screen);
    }

    const handleEndCall = () => {
        try {
            if (localVideoref.current && localVideoref.current.srcObject) {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        } catch (e) { 
            console.log("Error stopping tracks on end call:", e)
        }
        window.location.href = "/"
    }

    const sendMessage = () => {
        if (socketRef.current && message.trim() && username.trim()) {
            socketRef.current.emit('chat-message', message.trim(), username)
            setMessage("");
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    }

    const connect = () => {
        if (username.trim()) {
            setAskForUsername(false);
            getMedia();
        }
    }

    if (askForUsername) {
        return (
            <Box sx={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center',
                minHeight: '100vh',
                padding: 3,
                backgroundColor: '#f5f5f5'
            }}>
                <Box sx={{ 
                    backgroundColor: 'white',
                    padding: 4,
                    borderRadius: 2,
                    boxShadow: 3,
                    minWidth: 400
                }}>
                    <Typography variant="h4" component="h1" gutterBottom align="center">
                        Join Meeting
                    </Typography>
                    
                    <TextField 
                        fullWidth
                        id="username-input" 
                        label="Enter your name" 
                        value={username} 
                        onChange={e => setUsername(e.target.value)} 
                        variant="outlined"
                        margin="normal"
                        onKeyPress={(e) => e.key === 'Enter' && connect()}
                    />
                    
                    <Button 
                        fullWidth
                        variant="contained" 
                        onClick={connect}
                        disabled={!username.trim()}
                        sx={{ mt: 2, py: 1.5 }}
                    >
                        Connect to Meeting
                    </Button>

                    <Box sx={{ mt: 3 }}>
                        <Typography variant="body2" color="text.secondary" align="center">
                            Camera and microphone access will be requested
                        </Typography>
                        <video 
                            ref={localVideoref} 
                            autoPlay 
                            muted 
                            style={{ 
                                width: '100%', 
                                height: '200px', 
                                backgroundColor: '#000',
                                borderRadius: '8px',
                                marginTop: '16px'
                            }}
                        />
                    </Box>
                </Box>
            </Box>
        );
    }

    return (
        <div className={styles.meetVideoContainer}>
            {/* Connection status indicator */}
            <Box sx={{ 
                position: 'absolute',
                top: 10,
                left: 10,
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                backgroundColor: isConnected ? 'green' : 'red',
                color: 'white',
                padding: '4px 12px',
                borderRadius: '12px',
                fontSize: '12px'
            }}>
                <span style={{ 
                    width: '8px', 
                    height: '8px', 
                    backgroundColor: 'white', 
                    borderRadius: '50%', 
                    marginRight: '8px' 
                }} />
                {isConnected ? 'Connected' : 'Connecting...'}
            </Box>

            {/* Chat Modal */}
            {showModal && (
                <div className={styles.chatRoom}>
                    <div className={styles.chatContainer}>
                        <Box sx={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            mb: 2
                        }}>
                            <Typography variant="h6">Chat</Typography>
                            <IconButton onClick={() => setModal(false)} size="small">
                                <CloseIcon />
                            </IconButton>
                        </Box>

                        <div className={styles.chattingDisplay}>
                            {messages.length > 0 ? messages.map((item, index) => (
                                <Box key={index} sx={{ mb: 2 }}>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                                        {item.sender}
                                    </Typography>
                                    <Typography variant="body2">
                                        {item.data}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {item.timestamp?.toLocaleTimeString()}
                                    </Typography>
                                </Box>
                            )) : (
                                <Typography color="text.secondary" align="center">
                                    No messages yet. Start the conversation!
                                </Typography>
                            )}
                        </div>

                        <Box className={styles.chattingArea} sx={{ display: 'flex', gap: 1 }}>
                            <TextField 
                                value={message} 
                                onChange={(e) => setMessage(e.target.value)} 
                                placeholder="Type a message..." 
                                variant="outlined"
                                size="small"
                                fullWidth
                                onKeyPress={handleKeyPress}
                            />
                            <IconButton 
                                onClick={sendMessage} 
                                color="primary"
                                disabled={!message.trim()}
                            >
                                <SendIcon />
                            </IconButton>
                        </Box>
                    </div>
                </div>
            )}

            {/* Control Buttons */}
            <div className={styles.buttonContainers}>
                <IconButton onClick={handleVideo} style={{ color: "white" }}>
                    {video ? <VideocamIcon /> : <VideocamOffIcon />}
                </IconButton>
                
                <IconButton onClick={handleAudio} style={{ color: "white" }}>
                    {audio ? <MicIcon /> : <MicOffIcon />}
                </IconButton>

                {screenAvailable && (
                    <IconButton onClick={handleScreen} style={{ color: "white" }}>
                        {screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}
                    </IconButton>
                )}

                <IconButton onClick={handleEndCall} style={{ color: "red" }}>
                    <CallEndIcon />
                </IconButton>

                <Badge badgeContent={newMessages} max={99} color='error'>
                    <IconButton 
                        onClick={() => {
                            setModal(!showModal);
                            if (!showModal) setNewMessages(0);
                        }} 
                        style={{ color: "white" }}
                    >
                        <ChatIcon />
                    </IconButton>
                </Badge>
            </div>

            {/* Local Video */}
            <video 
                className={styles.meetUserVideo} 
                ref={localVideoref} 
                autoPlay 
                muted
            />

            {/* Remote Videos */}
            <div className={styles.conferenceView}>
                {videos.map((video) => (
                    <div key={video.socketId} className={styles.videoContainer}>
                        <video
                            data-socket={video.socketId}
                            ref={ref => {
                                if (ref && video.stream) {
                                    ref.srcObject = video.stream;
                                }
                            }}
                            autoPlay
                            style={{ width: '100%', height: '100%' }}
                        />
                        <Typography 
                            variant="caption" 
                            sx={{ 
                                position: 'absolute',
                                bottom: 8,
                                left: 8,
                                backgroundColor: 'rgba(0,0,0,0.7)',
                                color: 'white',
                                padding: '2px 8px',
                                borderRadius: '4px'
                            }}
                        >
                            User {video.socketId.substring(0, 6)}
                        </Typography>
                    </div>
                ))}
            </div>
        </div>
    )
}