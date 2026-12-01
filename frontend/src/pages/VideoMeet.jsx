import React, { useEffect, useRef, useState } from 'react';
import io from "socket.io-client";
import { Badge, IconButton, TextField, Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';
import AccessibilityNewIcon from '@mui/icons-material/AccessibilityNew';
import styles from "../styles/videoComponent.module.css";
import server from '../environment';
import XRayOverlay from '../components/XRayOverlay';

const server_url = server;
var connections = {};

const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" },
        { "urls": "stun:stun1.l.google.com:19302" },
        {
            "urls": "turn:openrelay.metered.ca:80",
            "username": "openrelayproject",
            "credential": "openrelayproject"
        },
        {
            "urls": "turn:openrelay.metered.ca:443",
            "username": "openrelayproject",
            "credential": "openrelayproject"
        },
        {
            "urls": "turn:openrelay.metered.ca:443?transport=tcp",
            "username": "openrelayproject",
            "credential": "openrelayproject"
        }
    ]
};

export default function VideoMeetComponent() {
    var socketRef = useRef();
    let socketIdRef = useRef();
    let localVideoref = useRef();
    let xrayStreamRef = useRef(null);

    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState(true);
    let [audio, setAudio] = useState(true);
    let [screen, setScreen] = useState(false);

    // AI X-Ray Mirror States
    let [xrayActive, setXrayActive] = useState(false);
    let [xrayMode, setXrayMode] = useState('skull');

    let [showModal, setModal] = useState(false);
    let [screenAvailable, setScreenAvailable] = useState(false);

    let [messages, setMessages] = useState([]);
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(0);

    // ডায়ালগ ও অডিও রেকর্ডিং স্টেট (API Key ছাড়া)
    let [spokenDialogues, setSpokenDialogues] = useState([]);
    let [liveCaption, setLiveCaption] = useState("");
    let [isAudioRecording, setIsAudioRecording] = useState(false);
    let [speechLang, setSpeechLang] = useState("bn-BD");

    const spokenDialoguesRef = useRef([]);
    const recognitionRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    let [askForUsername, setAskForUsername] = useState(true);
    let [username, setUsername] = useState(storedUser.name || "");
    let [meetingStartTime, setMeetingStartTime] = useState(null);

    const videoRef = useRef([]);
    let [videos, setVideos] = useState([]);

    // ডায়ালগ সেভ করার সেন্ট্রাল ফাংশন
    const appendDialogueEntry = (speaker, text) => {
        const clean = (text || "").trim();
        if (!clean) return;

        const last = spokenDialoguesRef.current[spokenDialoguesRef.current.length - 1];
        if (last && last.sender === speaker && last.data === clean) return;

        const updated = [...spokenDialoguesRef.current, { sender: speaker, data: clean }];
        spokenDialoguesRef.current = updated;
        setSpokenDialogues(updated);
        setLiveCaption(`${speaker}: ${clean}`);
    };

    useEffect(() => {
        getPermissions();
        return () => {
            if (recognitionRef.current) {
                const rec = recognitionRef.current;
                recognitionRef.current = null;
                try { rec.stop(); } catch (e) { }
            }
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                try { mediaRecorderRef.current.stop(); } catch (e) { }
            }
        };
    }, []);

    useEffect(() => {
        if (screen) {
            getDislayMedia();
        }
    }, [screen]);

    const getPermissions = async () => {
        let hasVideo = false;
        let hasAudio = false;

        try {
            const vStream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (vStream) {
                hasVideo = true;
                vStream.getTracks().forEach(t => t.stop());
            }
        } catch (e) { }

        try {
            const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (aStream) {
                hasAudio = true;
                aStream.getTracks().forEach(t => t.stop());
            }
        } catch (e) { }

        setVideoAvailable(hasVideo);
        setAudioAvailable(hasAudio);

        if (hasVideo || hasAudio) {
            try {
                const userMediaStream = await navigator.mediaDevices.getUserMedia({
                    video: hasVideo,
                    audio: hasAudio
                });
                if (userMediaStream) {
                    window.localStream = userMediaStream;
                    if (localVideoref.current) {
                        localVideoref.current.srcObject = userMediaStream;
                    }
                }
            } catch (error) {
                console.error("Failed to acquire combined stream:", error);
            }
        }

        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            setScreenAvailable(true);
        } else {
            setScreenAvailable(false);
        }
    };

    // সরাসরি মাইক্রোফোনের ভয়েস অডিও রেকর্ড শুরু করা (API Key ছাড়া ১০০% কাজ করে)
    const startDirectAudioRecording = () => {
        try {
            if (!window.localStream) return;
            const audioTracks = window.localStream.getAudioTracks();
            if (!audioTracks || audioTracks.length === 0) return;

            const audioOnlyStream = new MediaStream(audioTracks);
            const recorder = new MediaRecorder(audioOnlyStream);
            audioChunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            recorder.onstart = () => {
                setIsAudioRecording(true);
            };

            recorder.start(1000);
            mediaRecorderRef.current = recorder;
        } catch (err) {
            console.error("Audio recording error:", err);
        }
    };

    const attachStreamTracks = (pc, stream) => {
        if (!pc || !stream) return;
        const senders = pc.getSenders();
        stream.getTracks().forEach((track) => {
            const existingSender = senders.find(s => s.track && s.track.kind === track.kind);
            if (existingSender) {
                existingSender.replaceTrack(track).catch(e => console.log("replaceTrack error:", e));
            } else {
                pc.addTrack(track, stream);
            }
        });
    };

    let getDislayMedia = () => {
        if (navigator.mediaDevices.getDisplayMedia) {
            navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                .then(getDislayMediaSuccess)
                .catch(() => setScreen(false));
        }
    };

    let getUserMediaSuccess = (stream) => {
        try {
            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop());
            }
        } catch (e) { }

        window.localStream = stream;
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream;
        }

        for (let id in connections) {
            if (id === socketIdRef.current) continue;
            attachStreamTracks(connections[id], window.localStream);
            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }));
                    })
                    .catch(e => console.log(e));
            });
        }
    };

    let getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .catch((e) => console.log(e));
        }
    };

    let getDislayMediaSuccess = (stream) => {
        try {
            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop());
            }
        } catch (e) { }

        window.localStream = stream;
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream;
        }

        for (let id in connections) {
            if (id === socketIdRef.current) continue;
            attachStreamTracks(connections[id], window.localStream);
            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }));
                    })
                    .catch(e => console.log(e));
            });
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false);
            getUserMedia();
        });
    };

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message);

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }));
                            }).catch(e => console.log(e));
                        }).catch(e => console.log(e));
                    }
                }).catch(e => console.log(e));
            }

            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e));
            }
        }
    };

    // ব্রাউজার স্পিচ-টু-টেক্সট (যদি ব্রাউজারে সাপোর্ট করে তবে অটো ধরবে)
    const startLiveVoiceTranscription = (speakerName, langCode = "bn-BD") => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (e) { }
            recognitionRef.current = null;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = langCode;

        recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    const cleanText = transcript.trim();
                    if (cleanText) {
                        appendDialogueEntry(speakerName, cleanText);
                        if (socketRef.current && socketRef.current.connected) {
                            socketRef.current.emit('voice-transcript', cleanText, speakerName);
                        }
                    }
                }
            }
        };

        recognition.onerror = (event) => {
            if (event.error === 'language-not-supported' && langCode === 'bn-BD') {
                setSpeechLang("en-US");
                startLiveVoiceTranscription(speakerName, "en-US");
            }
        };

        recognition.onend = () => {
            if (recognitionRef.current === recognition) {
                try { recognition.start(); } catch (e) { }
            }
        };

        recognitionRef.current = recognition;
        try { recognition.start(); } catch (e) { }
    };

    const toggleSpeechLanguage = () => {
        const nextLang = speechLang === "bn-BD" ? "en-US" : "bn-BD";
        setSpeechLang(nextLang);
        const activeName = username.trim() !== "" ? username.trim() : "Participant";
        startLiveVoiceTranscription(activeName, nextLang);
    };

    let connectToSocketServer = (activeSpeakerName) => {
        socketRef.current = io.connect(server_url, { secure: false });
        socketRef.current.on('signal', gotMessageFromServer);

        socketRef.current.on('connect', () => {
            const pathParts = window.location.pathname.split("/").filter(Boolean);
            const normalizedRoom = pathParts[pathParts.length - 1] || "default-room";

            socketRef.current.emit('join-call', normalizedRoom);
            socketIdRef.current = socketRef.current.id;

            // রিসিভ করা চ্যাট মেসেজ সরাসরি ডায়ালগ লিস্টে যোগ করা
            socketRef.current.on('chat-message', (data, sender, socketIdSender) => {
                if (socketIdSender === socketIdRef.current) return; // নিজের পাঠানোটা আগেই সেভ হয়েছে
                addMessage(data, sender, socketIdSender);
                appendDialogueEntry(sender, data);
            });

            // অপোনেন্টের ভয়েস ট্রান্সক্রিপ্ট রিসিভ করা
            socketRef.current.on('voice-transcript', (spokenText, speakerName, senderSocketId) => {
                if (senderSocketId && senderSocketId === socketIdRef.current) return;
                appendDialogueEntry(speakerName, spokenText);
            });

            socketRef.current.on('user-left', (id) => {
                setVideos((videos) => videos.filter((v) => v.socketId !== id));
                videoRef.current = videoRef.current.filter((v) => v.socketId !== id);
            });

            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {
                    if (socketListId === socketIdRef.current) return;

                    if (!connections[socketListId]) {
                        connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

                        connections[socketListId].onicecandidate = function (event) {
                            if (event.candidate != null) {
                                socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }));
                            }
                        };

                        connections[socketListId].ontrack = (event) => {
                            const remoteStream = event.streams[0];
                            if (!remoteStream) return;

                            let videoExists = videoRef.current.find(v => v.socketId === socketListId);

                            if (videoExists) {
                                setVideos(videos => {
                                    const updatedVideos = videos.map(v =>
                                        v.socketId === socketListId ? { ...v, stream: remoteStream } : v
                                    );
                                    videoRef.current = updatedVideos;
                                    return updatedVideos;
                                });
                            } else {
                                let newVideo = {
                                    socketId: socketListId,
                                    stream: remoteStream,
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

                        const activeOutgoingStream = xrayStreamRef.current || window.localStream;
                        if (activeOutgoingStream) {
                            attachStreamTracks(connections[socketListId], activeOutgoingStream);
                        } else {
                            let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
                            window.localStream = blackSilence();
                            attachStreamTracks(connections[socketListId], window.localStream);
                        }
                    }
                });

                if (id === socketIdRef.current) {
                    const activeOutgoingStream = xrayStreamRef.current || window.localStream;
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue;
                        attachStreamTracks(connections[id2], activeOutgoingStream);

                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }));
                                });
                        }).catch(e => console.log(e));
                    }
                }
            });
        });
    };

    let silence = () => {
        let ctx = new AudioContext();
        let oscillator = ctx.createOscillator();
        let dst = oscillator.connect(ctx.createMediaStreamDestination());
        oscillator.start();
        ctx.resume();
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
    };

    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height });
        canvas.getContext('2d').fillRect(0, 0, width, height);
        let stream = canvas.captureStream();
        return Object.assign(stream.getVideoTracks()[0], { enabled: false });
    };

    let handleAudio = () => {
        if (window.localStream) {
            const audioTrack = window.localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setAudio(audioTrack.enabled);
            }
        }
    };

    let handleVideo = () => {
        if (window.localStream) {
            const videoTrack = window.localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setVideo(videoTrack.enabled);
            }
        }
    };

    let handleScreen = () => {
        setScreen(!screen);
    };

    const broadcastVideoTrackToPeers = (newTrack) => {
        if (!newTrack) return;
        for (let id in connections) {
            if (id === socketIdRef.current) continue;
            const pc = connections[id];
            const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
            if (sender) {
                sender.replaceTrack(newTrack).catch((err) => console.error("Track replace error:", err));
            }
        }
    };

    const handleXRayStreamReady = (combinedStream) => {
        xrayStreamRef.current = combinedStream;
        const xrayVideoTrack = combinedStream.getVideoTracks()[0];
        broadcastVideoTrackToPeers(xrayVideoTrack);
    };

    const toggleXRay = () => {
        if (xrayActive) {
            setXrayActive(false);
            xrayStreamRef.current = null;
            if (window.localStream) {
                const normalTrack = window.localStream.getVideoTracks()[0];
                broadcastVideoTrackToPeers(normalTrack);
            }
        } else {
            setXrayActive(true);
        }
    };

    // অডিও ব্লবকে Base64 DataURL-এ রূপান্তর করে সেভ করা
    const saveRecordAndRedirect = (audioDataUrl = "") => {
        try {
            const endTime = new Date();
            const startTime = meetingStartTime || new Date();
            const durationMinutes = Math.round((endTime - startTime) / (1000 * 60));
            const formattedDuration = durationMinutes < 1 ? "1 min" : `${durationMinutes} mins`;

            const pathParts = window.location.pathname.split("/").filter(Boolean);
            const roomCode = pathParts[pathParts.length - 1] || "Meeting-Room";

            const myName = username.trim() !== "" ? username.trim() : "Host";
            const finalDialogues = spokenDialoguesRef.current;
            const senderNames = finalDialogues.map(m => m.sender).filter(Boolean);
            const uniqueParticipants = Array.from(new Set([myName, ...senderNames]));

            const newMeetingRecord = {
                id: `meeting-${roomCode}-${Date.now()}`,
                meetingCode: roomCode,
                date: startTime.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
                startTime: startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                endTime: endTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                duration: formattedDuration,
                currentUser: myName,
                participants: uniqueParticipants,
                dialogues: finalDialogues,
                audioRecording: audioDataUrl
            };

            const existingHistory = JSON.parse(localStorage.getItem("meeting_history") || "[]");
            const filteredHistory = existingHistory.filter(item => item.meetingCode !== roomCode);
            filteredHistory.unshift(newMeetingRecord);
            localStorage.setItem("meeting_history", JSON.stringify(filteredHistory));

            if (localVideoref.current && localVideoref.current.srcObject) {
                let tracks = localVideoref.current.srcObject.getTracks();
                tracks.forEach(track => track.stop());
            }
        } catch (e) {
            console.error("Failed to save meeting record:", e);
        }

        window.location.href = "/history";
    };

    let handleEndCall = () => {
        if (recognitionRef.current) {
            const rec = recognitionRef.current;
            recognitionRef.current = null;
            try { rec.stop(); } catch (e) { }
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            const recorder = mediaRecorderRef.current;
            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
                // ছোট অডিও হলে (৫ মেগাবাইটের নিচে) localStorage-এ সেভ করবে
                if (audioBlob.size > 0 && audioBlob.size < 4500000) {
                    const reader = new FileReader();
                    reader.onloadend = () => saveRecordAndRedirect(reader.result);
                    reader.readAsDataURL(audioBlob);
                } else {
                    saveRecordAndRedirect("");
                }
            };
            try {
                recorder.stop();
                return;
            } catch (e) { }
        }

        saveRecordAndRedirect("");
    };

    let handleMessage = (e) => setMessage(e.target.value);

    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [...prevMessages, { sender, data }]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prev) => prev + 1);
        }
    };

    // Send চাপার সাথে সাথেই সকেট ছাড়াই লোকাল স্টেট + ডায়ালগ লিস্টে সেভ হবে!
    let sendMessage = () => {
        if (message.trim() !== "") {
            const cleanMsg = message.trim();
            const activeName = username.trim() !== "" ? username.trim() : "Host";

            // ১. সাথে সাথে নিজের স্ক্রিনে ও ডায়ালগ লিস্টে সেভ করা
            addMessage(cleanMsg, activeName, socketIdRef.current);
            appendDialogueEntry(activeName, cleanMsg);

            // ২. অপোনেন্টের কাছে পাঠানো
            if (socketRef.current && socketRef.current.connected) {
                socketRef.current.emit('chat-message', cleanMsg, activeName);
            }

            setMessage("");
        }
    };

    let getMedia = (activeSpeakerName) => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        startDirectAudioRecording();
        startLiveVoiceTranscription(activeSpeakerName, speechLang);
        connectToSocketServer(activeSpeakerName);
    };

    let connect = () => {
        const activeName = username.trim() !== "" ? username.trim() : "Participant";
        setAskForUsername(false);
        setMeetingStartTime(new Date());

        setTimeout(() => {
            if (localVideoref.current && window.localStream) {
                localVideoref.current.srcObject = window.localStream;
            }
        }, 150);

        getMedia(activeName);
    };

    const isCallerMainStage = videos.length === 0 || xrayActive;

    return (
        <div>
            {askForUsername === true ? (
                <div style={{
                    minHeight: "100vh",
                    background: "radial-gradient(circle at center, #111827 0%, #030712 100%)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "white"
                }}>
                    <div style={{
                        background: "rgba(255, 255, 255, 0.04)",
                        backdropFilter: "blur(20px)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        padding: "40px",
                        borderRadius: "24px",
                        textAlign: "center",
                        maxWidth: "460px",
                        width: "90%",
                        boxShadow: "0 20px 40px rgba(0,0,0,0.5)"
                    }}>
                        <h2 style={{ marginBottom: "20px", fontWeight: "700" }}>Enter into Lobby</h2>
                        <div style={{ width: "100%", height: "240px", borderRadius: "16px", overflow: "hidden", marginBottom: "20px", background: "#000" }}>
                            <video
                                ref={localVideoref}
                                autoPlay
                                muted
                                playsInline
                                style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
                            />
                        </div>
                        <TextField
                            fullWidth
                            label="Username"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            variant="outlined"
                            sx={{
                                mb: 2,
                                input: { color: 'white' },
                                label: { color: '#9ca3af' },
                                '& .MuiOutlinedInput-root': {
                                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                    '&:hover fieldset': { borderColor: '#FF9839' },
                                    '&.Mui-focused fieldset': { borderColor: '#FF9839' }
                                }
                            }}
                        />
                        <Button
                            fullWidth
                            variant="contained"
                            onClick={connect}
                            sx={{
                                bgcolor: "#FF9839",
                                py: 1.4,
                                borderRadius: "12px",
                                fontWeight: "700",
                                fontSize: "1rem",
                                textTransform: "none",
                                '&:hover': { bgcolor: "#e0852e" }
                            }}
                        >
                            Connect
                        </Button>
                    </div>
                </div>
            ) : (
                <div className={styles.meetVideoContainer}>
                    {/* লাইভ ভয়েস রেকর্ডিং ও ডায়ালগ কাউন্টার ব্যানার */}
                    <div style={{
                        position: 'absolute',
                        top: '20px',
                        left: '24px',
                        zIndex: 40,
                        background: 'rgba(9, 13, 26, 0.88)',
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(56, 189, 248, 0.45)',
                        borderRadius: '12px',
                        padding: '8px 14px',
                        maxWidth: '600px',
                        color: '#e2e8f0',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                    }}>
                        <span style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            backgroundColor: isAudioRecording ? '#22c55e' : '#f59e0b',
                            display: 'inline-block',
                            flexShrink: 0
                        }} />
                        <span style={{ flex: 1 }}>
                            {liveCaption
                                ? liveCaption
                                : (isAudioRecording ? "Audio Recording ON • চ্যাটবক্সে মূল পয়েন্ট লিখুন..." : "Connecting Audio...")}
                        </span>
                        <span style={{
                            background: 'rgba(34, 197, 94, 0.18)',
                            color: '#4ade80',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap'
                        }}>
                            Saved: {spokenDialogues.length}
                        </span>
                        <Button
                            size="small"
                            onClick={toggleSpeechLanguage}
                            sx={{
                                minWidth: 'auto',
                                px: 1,
                                py: 0.2,
                                fontSize: '11px',
                                color: '#38bdf8',
                                border: '1px solid rgba(56,189,248,0.4)',
                                textTransform: 'none'
                            }}
                        >
                            {speechLang === "bn-BD" ? "বাংলা" : "EN"}
                        </Button>
                    </div>

                    {/* অপোনেন্টের ভিডিও */}
                    {videos.length > 0 && (
                        <div
                            className={isCallerMainStage ? undefined : styles.conferenceView}
                            style={isCallerMainStage ? {
                                position: 'absolute',
                                bottom: '95px',
                                right: '25px',
                                width: '260px',
                                height: '165px',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                zIndex: 25,
                                border: '2px solid #38bdf8',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
                                background: '#0f172a'
                            } : undefined}
                        >
                            {videos.map((v) => (
                                <div key={v.socketId} style={{ width: '100%', height: '100%' }}>
                                    <video
                                        data-socket={v.socketId}
                                        ref={ref => {
                                            if (ref && v.stream && ref.srcObject !== v.stream) {
                                                ref.srcObject = v.stream;
                                                ref.onloadedmetadata = () => {
                                                    ref.play().catch(e => console.error("Remote video play error:", e));
                                                };
                                            }
                                        }}
                                        autoPlay
                                        playsInline
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    {/* নিজের (কলারের) ভিডিও + AI X-Ray কন্টেইনার */}
                    <div
                        style={isCallerMainStage ? {
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                            overflow: 'hidden'
                        } : {
                            position: 'absolute',
                            bottom: '95px',
                            right: '25px',
                            width: '280px',
                            height: '175px',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            zIndex: 20,
                            border: '2px solid #FF9839'
                        }}
                    >
                        <video
                            ref={localVideoref}
                            autoPlay
                            muted
                            playsInline
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                transform: 'scaleX(-1)'
                            }}
                        />

                        <XRayOverlay
                            isActive={xrayActive}
                            mode={xrayMode}
                            sourceVideoRef={localVideoref}
                            onCombinedStream={handleXRayStreamReady}
                        />
                    </div>

                    {/* X-Ray চালু থাকলে Skull / Hand / Full Body মোড সুইচ বাটন */}
                    {xrayActive && (
                        <div style={{
                            position: 'absolute', top: '24px', right: showModal ? '400px' : '25px', zIndex: 35,
                            display: 'flex', gap: '8px', background: 'rgba(9, 13, 26, 0.88)',
                            backdropFilter: 'blur(12px)', padding: '8px 12px', borderRadius: '12px',
                            border: '1px solid rgba(56, 189, 248, 0.45)', transition: 'right 0.3s ease'
                        }}>
                            <Button
                                size="small"
                                variant={xrayMode === 'skull' ? 'contained' : 'outlined'}
                                onClick={() => setXrayMode('skull')}
                                sx={{ fontSize: '12px', textTransform: 'none', fontWeight: 600 }}
                            >
                                Skull X-Ray
                            </Button>
                            <Button
                                size="small"
                                variant={xrayMode === 'hand' ? 'contained' : 'outlined'}
                                onClick={() => setXrayMode('hand')}
                                sx={{ fontSize: '12px', textTransform: 'none', fontWeight: 600 }}
                            >
                                Hand X-Ray
                            </Button>
                            <Button
                                size="small"
                                variant={xrayMode === 'body' ? 'contained' : 'outlined'}
                                onClick={() => setXrayMode('body')}
                                sx={{ fontSize: '12px', textTransform: 'none', fontWeight: 600 }}
                            >
                                Full Body Skeleton
                            </Button>
                        </div>
                    )}

                    {/* চ্যাট উইন্ডো */}
                    {showModal && (
                        <div className={styles.chatRoom}>
                            <div className={styles.chatContainer}>
                                <div className={styles.chatHeader}>
                                    <h2>Dialogue & Notes</h2>
                                </div>
                                <div className={styles.chattingDisplay}>
                                    {messages.length !== 0 ? messages.map((item, index) => (
                                        <div className={styles.messageItem} key={index}>
                                            <p className={styles.senderName}>{item.sender}</p>
                                            <p className={styles.messageText}>{item.data}</p>
                                        </div>
                                    )) : (
                                        <p className={styles.noMessages}>এখানে যা লিখবেন তা ডায়ালগ ও PDF সারসংক্ষেপে সেভ হবে।</p>
                                    )}
                                </div>

                                <div className={styles.chattingArea}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        placeholder="কথোপকথনের পয়েন্ট লিখুন..."
                                        value={message}
                                        onChange={handleMessage}
                                        onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
                                        sx={{
                                            input: { color: 'white', fontSize: "0.9rem" },
                                            '& .MuiOutlinedInput-root': {
                                                bgcolor: 'rgba(255,255,255,0.05)',
                                                borderRadius: '10px',
                                                '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.15)' },
                                                '&:hover fieldset': { borderColor: '#FF9839' },
                                                '&.Mui-focused fieldset': { borderColor: '#FF9839' }
                                            }
                                        }}
                                    />
                                    <Button className={styles.sendBtn} onClick={sendMessage}>
                                        Send
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* নিচের কন্ট্রোল বাটনবার */}
                    <div className={styles.buttonContainers}>
                        <IconButton className={styles.controlBtn} onClick={handleVideo}>
                            {video ? <VideocamIcon /> : <VideocamOffIcon sx={{ color: "#ef4444" }} />}
                        </IconButton>

                        <IconButton className={styles.controlBtn} onClick={handleAudio}>
                            {audio ? <MicIcon /> : <MicOffIcon sx={{ color: "#ef4444" }} />}
                        </IconButton>

                        {screenAvailable && (
                            <IconButton className={styles.controlBtn} onClick={handleScreen}>
                                {screen ? <StopScreenShareIcon sx={{ color: "#FF9839" }} /> : <ScreenShareIcon />}
                            </IconButton>
                        )}

                        <IconButton className={styles.controlBtn} onClick={toggleXRay} title="AI X-Ray Mirror">
                            <AccessibilityNewIcon sx={{ color: xrayActive ? "#38bdf8" : "inherit" }} />
                        </IconButton>

                        <Badge badgeContent={newMessages} color="primary">
                            <IconButton className={styles.controlBtn} onClick={() => { setModal(!showModal); setNewMessages(0); }}>
                                <ChatIcon />
                            </IconButton>
                        </Badge>

                        <IconButton className={styles.endCallBtn} onClick={handleEndCall}>
                            <CallEndIcon />
                        </IconButton>
                    </div>
                </div>
            )}
        </div>
    );
}