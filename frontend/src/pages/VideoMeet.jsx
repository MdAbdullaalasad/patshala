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
    let screenStreamRef = useRef(null);

    const storedToken = localStorage.getItem("token");
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    const isGuestUser = !storedToken || !storedUser?.name;

    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);
    let [cameraErrorMsg, setCameraErrorMsg] = useState("");

    let [video, setVideo] = useState(true);
    let [audio, setAudio] = useState(true);
    let [screen, setScreen] = useState(false);

    let [focusedTarget, setFocusedTarget] = useState('self');

    let [xrayActive, setXrayActive] = useState(false);
    let [xrayMode, setXrayMode] = useState('skull');

    let [showModal, setModal] = useState(false);

    let [messages, setMessages] = useState([]);
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(0);

    let [isAudioRecording, setIsAudioRecording] = useState(false);
    const typedDialoguesRef = useRef([]);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    let [askForUsername, setAskForUsername] = useState(true);
    let [username, setUsername] = useState(isGuestUser ? "" : (storedUser.name || ""));
    let [meetingStartTime, setMeetingStartTime] = useState(null);

    const videoRef = useRef([]);
    let [videos, setVideos] = useState([]);

    const cleanupMediaAndSockets = () => {
        try {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                mediaRecorderRef.current.stop();
            }
        } catch (e) { }

        try {
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach(track => track.stop());
                screenStreamRef.current = null;
            }
        } catch (e) { }

        try {
            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop());
                window.localStream = null;
            }
        } catch (e) { }

        try {
            if (localVideoref.current && localVideoref.current.srcObject) {
                localVideoref.current.srcObject.getTracks().forEach(track => track.stop());
            }
        } catch (e) { }

        try {
            for (let id in connections) {
                if (connections[id]) {
                    connections[id].close();
                    delete connections[id];
                }
            }
        } catch (e) { }

        try {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        } catch (e) { }
    };

    useEffect(() => {
        if (!isGuestUser) return;

        sessionStorage.setItem("is_guest_meeting_user", "true");
        window.history.pushState({ guestMeetingGuard: true }, "", window.location.href);

        const handleGuestPopState = () => {
            cleanupMediaAndSockets();
            window.location.replace("/");
        };

        window.addEventListener("popstate", handleGuestPopState);
        return () => {
            window.removeEventListener("popstate", handleGuestPopState);
        };
    }, [isGuestUser]);

    const recordTypedDialogue = (speaker, text) => {
        const clean = (text || "").trim();
        const actor = (speaker || "Guest").trim();
        if (!clean) return;
        typedDialoguesRef.current = [...typedDialoguesRef.current, { sender: actor, data: clean }];
    };

    useEffect(() => {
        getPermissions();
        return () => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                try { mediaRecorderRef.current.stop(); } catch (e) { }
            }
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach((track) => {
                    try { track.stop(); } catch (e) { }
                });
            }
        };
    }, []);

    useEffect(() => {
        if (!screen && !xrayActive && videos.length > 0 && focusedTarget === 'self') {
            setFocusedTarget(videos[0].socketId);
        }
        if (focusedTarget !== 'self' && !videos.some(v => v.socketId === focusedTarget)) {
            setFocusedTarget('self');
        }
    }, [videos, screen, xrayActive, focusedTarget]);

    // লবি, মেইন স্টেজ বা PiP বক্স পরিবর্তন হলেই localVideoref-এ স্ট্রিম পুনরায় বাইন্ড করা
    useEffect(() => {
        if (localVideoref.current && window.localStream) {
            if (localVideoref.current.srcObject !== window.localStream) {
                localVideoref.current.srcObject = window.localStream;
            }
            localVideoref.current.play().catch(() => { });
        }
    }, [askForUsername, videos, screen, xrayActive, focusedTarget]);

    const acquireUserCameraStream = async () => {
        setCameraErrorMsg("");
        let videoTrack = null;
        let audioTrack = null;

        try {
            const combined = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user" },
                audio: true
            });
            setVideoAvailable(true);
            setAudioAvailable(true);
            return combined;
        } catch (err) {
            console.warn("Combined getUserMedia failed, trying separate tracks:", err?.name, err?.message);
        }

        try {
            const vStream = await navigator.mediaDevices.getUserMedia({ video: true });
            videoTrack = vStream.getVideoTracks()[0] || null;
            setVideoAvailable(Boolean(videoTrack));
        } catch (vErr) {
            console.error("Camera error:", vErr?.name, vErr?.message);
            setVideoAvailable(false);
            if (vErr?.name === "NotReadableError" || vErr?.name === "TrackStartError") {
                setCameraErrorMsg("ক্যামেরাটি অন্য ট্যাব বা অ্যাপে (যেমন DroidCam) চালু আছে! অন্য ট্যাব বন্ধ করুন।");
            } else if (vErr?.name === "NotAllowedError") {
                setCameraErrorMsg("ব্রাউজারে ক্যামেরা পারমিশন ব্লক করা আছে! Allow করুন।");
            } else {
                setCameraErrorMsg("ক্যামেরা পাওয়া যাচ্ছে না। ক্যামেরা কানেকশন চেক করুন।");
            }
        }

        try {
            const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioTrack = aStream.getAudioTracks()[0] || null;
            setAudioAvailable(Boolean(audioTrack));
        } catch (aErr) {
            setAudioAvailable(false);
        }

        const tracks = [];
        if (videoTrack) tracks.push(videoTrack);
        if (audioTrack) tracks.push(audioTrack);
        return tracks.length > 0 ? new MediaStream(tracks) : null;
    };

    const getPermissions = async () => {
        const userMediaStream = await acquireUserCameraStream();
        if (userMediaStream) {
            window.localStream = userMediaStream;
            if (localVideoref.current) {
                localVideoref.current.srcObject = userMediaStream;
                localVideoref.current.play().catch(() => { });
            }
        }
    };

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

    const replaceVideoTrackOnPeers = async (newVideoTrack) => {
        if (!newVideoTrack) return;

        for (let id in connections) {
            if (id === socketIdRef.current) continue;
            const pc = connections[id];
            if (!pc) continue;

            const videoSender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
            if (videoSender) {
                try {
                    await videoSender.replaceTrack(newVideoTrack);
                } catch (err) {
                    console.error("replaceTrack failed:", err);
                }
            } else {
                try {
                    pc.addTrack(newVideoTrack, window.localStream);
                } catch (err) {
                    console.error("addTrack failed:", err);
                }
            }

            try {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                if (socketRef.current && socketRef.current.connected) {
                    socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': pc.localDescription }));
                }
            } catch (err) {
                console.error("Renegotiation error:", err);
            }
        }
    };

    const stopScreenShareAndRestoreCamera = async () => {
        try {
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach((track) => {
                    track.onended = null;
                    try { track.stop(); } catch (e) { }
                });
                screenStreamRef.current = null;
            }
        } catch (e) { }

        setScreen(false);

        try {
            const camStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: audioAvailable ? true : false
            });

            if (window.localStream) {
                window.localStream.getTracks().forEach((track) => {
                    try { track.stop(); } catch (e) { }
                });
            }

            const audioTrack = camStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = audio;
            }

            const videoTrack = camStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = true;
            }

            window.localStream = camStream;
            setVideo(Boolean(videoTrack));

            if (localVideoref.current) {
                localVideoref.current.srcObject = camStream;
                localVideoref.current.play().catch(() => { });
            }

            if (videoTrack) {
                await replaceVideoTrackOnPeers(videoTrack);
            }
        } catch (err) {
            console.error("Camera restore failed:", err);
            setVideo(false);
        }
    };

    const startScreenShare = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
            alert("মোবাইল ফোনের ব্রাউজার সরাসরি স্ক্রিন শেয়ারিং সাপোর্ট করে না। স্ক্রিন শেয়ার করতে পিসি বা ল্যাপটপের Chrome/Edge ব্রাউজার ব্যবহার করুন।");
            setScreen(false);
            return;
        }

        try {
            const displayStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false
            });

            screenStreamRef.current = displayStream;
            const screenVideoTrack = displayStream.getVideoTracks()[0];

            if (!screenVideoTrack) {
                setScreen(false);
                return;
            }

            if (window.localStream) {
                window.localStream.getVideoTracks().forEach((track) => {
                    try { track.stop(); } catch (e) { }
                });
            }

            const existingAudioTracks = window.localStream ? window.localStream.getAudioTracks() : [];
            const combinedScreenStream = new MediaStream([
                screenVideoTrack,
                ...existingAudioTracks
            ]);

            window.localStream = combinedScreenStream;
            setScreen(true);
            setFocusedTarget('self');

            if (localVideoref.current) {
                localVideoref.current.srcObject = combinedScreenStream;
                localVideoref.current.play().catch(() => { });
            }

            await replaceVideoTrackOnPeers(screenVideoTrack);

            screenVideoTrack.onended = () => {
                stopScreenShareAndRestoreCamera();
            };
        } catch (err) {
            console.log("Screen share cancelled:", err);
            setScreen(false);
        }
    };

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message);

        if (fromId !== socketIdRef.current && connections[fromId]) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        const activeOutgoingStream = xrayStreamRef.current || window.localStream;
                        if (activeOutgoingStream) {
                            attachStreamTracks(connections[fromId], activeOutgoingStream);
                        }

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

    let connectToSocketServer = () => {
        if (socketRef.current) {
            try { socketRef.current.disconnect(); } catch (e) { }
        }

        socketRef.current = io.connect(server_url, { secure: false });
        socketRef.current.on('signal', gotMessageFromServer);

        socketRef.current.on('connect', () => {
            const pathParts = window.location.pathname.split("/").filter(Boolean);
            const normalizedRoom = pathParts[pathParts.length - 1] || "default-room";

            socketRef.current.emit('join-call', normalizedRoom);
            socketIdRef.current = socketRef.current.id;

            socketRef.current.on('chat-message', (data, sender, socketIdSender) => {
                if (socketIdSender === socketIdRef.current) return;
                addMessage(data, sender, socketIdSender);
                recordTypedDialogue(sender, data);
            });

            socketRef.current.on('user-left', (id) => {
                setVideos((prev) => {
                    const updated = prev.filter((v) => v.socketId !== id);
                    videoRef.current = updated;
                    return updated;
                });
                if (connections[id]) {
                    try { connections[id].close(); } catch (e) { }
                    delete connections[id];
                }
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
                            if (socketListId === socketIdRef.current) return;
                            const remoteStream = event.streams[0] || new MediaStream([event.track]);
                            if (!remoteStream) return;

                            setVideos((prevVideos) => {
                                const cleaned = prevVideos.filter(
                                    (v) => v.socketId !== socketIdRef.current && v.socketId !== socketListId
                                );
                                const updatedVideos = [
                                    ...cleaned,
                                    {
                                        socketId: socketListId,
                                        stream: remoteStream,
                                        autoplay: true,
                                        playsinline: true
                                    }
                                ];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        };

                        const activeOutgoingStream = xrayStreamRef.current || window.localStream;
                        if (activeOutgoingStream) {
                            attachStreamTracks(connections[socketListId], activeOutgoingStream);
                        } else {
                            let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
                            window.localStream = blackSilence();
                            attachStreamTracks(connections[socketListId], window.localStream);
                        }
                    } else {
                        const activeOutgoingStream = xrayStreamRef.current || window.localStream;
                        if (activeOutgoingStream) {
                            attachStreamTracks(connections[socketListId], activeOutgoingStream);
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

    // ১. সাউন্ড / মাইক অন-অফ বাটন (মোবাইল ও ডেস্কটপ উভয় ক্ষেত্রেই কাজ করবে)
    let handleAudio = async () => {
        try {
            if (window.localStream && window.localStream.getAudioTracks().length > 0) {
                const audioTrack = window.localStream.getAudioTracks()[0];
                if (audioTrack.readyState === 'live' && audioTrack.label !== '') {
                    const nextState = !audioTrack.enabled;
                    audioTrack.enabled = nextState;
                    setAudio(nextState);
                    return;
                }
            }

            // শুরুতে মাইক না থাকলে নতুন করে চালু করা
            const newAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const newAudioTrack = newAudioStream.getAudioTracks()[0];

            if (!window.localStream) {
                window.localStream = new MediaStream([newAudioTrack]);
            } else {
                window.localStream.getAudioTracks().forEach(t => t.stop());
                window.localStream.addTrack(newAudioTrack);
            }

            setAudioAvailable(true);
            setAudio(true);

            for (let id in connections) {
                if (id === socketIdRef.current) continue;
                const sender = connections[id].getSenders().find(s => s.track && s.track.kind === 'audio');
                if (sender) {
                    await sender.replaceTrack(newAudioTrack);
                } else {
                    connections[id].addTrack(newAudioTrack, window.localStream);
                }
            }
        } catch (err) {
            alert("মাইক্রোফোন চালু করা যাচ্ছে না। ব্রাউজার সেটিংস থেকে Microphone Allow করুন।");
            setAudio(false);
        }
    };

    // ২. ভিডিও ক্যামেরা অন-অফ বাটন (মোবাইল ও ডেস্কটপ উভয় ক্ষেত্রেই কাজ করবে)
    let handleVideo = async () => {
        try {
            const existingTracks = window.localStream ? window.localStream.getVideoTracks() : [];
            if (existingTracks.length > 0 && existingTracks[0].readyState === 'live' && existingTracks[0].label !== '') {
                const nextState = !existingTracks[0].enabled;
                existingTracks[0].enabled = nextState;
                setVideo(nextState);
                return;
            }

            const freshStream = await acquireUserCameraStream();
            if (freshStream) {
                const newVTrack = freshStream.getVideoTracks()[0];
                if (window.localStream && newVTrack) {
                    window.localStream.getVideoTracks().forEach(t => t.stop());
                    const oldAudioTracks = window.localStream.getAudioTracks();
                    window.localStream = new MediaStream([newVTrack, ...oldAudioTracks]);
                } else {
                    window.localStream = freshStream;
                }

                setVideo(Boolean(newVTrack));
                if (localVideoref.current) {
                    localVideoref.current.srcObject = window.localStream;
                    localVideoref.current.play().catch(() => { });
                }
                if (newVTrack) {
                    await replaceVideoTrackOnPeers(newVTrack);
                }
            }
        } catch (err) {
            alert("ক্যামেরা চালু করা যাচ্ছে না। ব্রাউজার সেটিংস থেকে Camera Allow করুন।");
            setVideo(false);
        }
    };

    // ৩. স্ক্রিন শেয়ার অন-অফ বাটন
    let handleScreen = async () => {
        if (!screen) {
            await startScreenShare();
        } else {
            await stopScreenShareAndRestoreCamera();
        }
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

    // ৪. AI X-Ray (মানুষের চিহ্ন) অন-অফ বাটন
    const toggleXRay = () => {
        if (xrayActive) {
            setXrayActive(false);
            xrayStreamRef.current = null;
            if (window.localStream) {
                const normalTrack = window.localStream.getVideoTracks()[0];
                broadcastVideoTrackToPeers(normalTrack);
            }
        } else {
            if (!video) {
                handleVideo();
            }
            setXrayActive(true);
            setFocusedTarget('self');
        }
    };

    const saveRecordAndRedirect = (audioDataUrl = "") => {
        if (isGuestUser) {
            cleanupMediaAndSockets();
            window.location.replace("/");
            return;
        }

        try {
            const endTime = new Date();
            const startTime = meetingStartTime || new Date();
            const durationMinutes = Math.round((endTime - startTime) / (1000 * 60));
            const formattedDuration = durationMinutes < 1 ? "1 min" : `${durationMinutes} mins`;

            const pathParts = window.location.pathname.split("/").filter(Boolean);
            const roomCode = pathParts[pathParts.length - 1] || "Meeting-Room";

            const myName = username.trim() !== "" ? username.trim() : "Host";
            const finalDialogues = typedDialoguesRef.current;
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
        } catch (e) {
            console.error("Failed to save meeting record:", e);
        }

        cleanupMediaAndSockets();
        window.location.href = "/history";
    };

    let handleEndCall = () => {
        if (isGuestUser) {
            cleanupMediaAndSockets();
            window.location.replace("/");
            return;
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            const recorder = mediaRecorderRef.current;
            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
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

    let sendMessage = () => {
        if (message.trim() !== "") {
            const cleanMsg = message.trim();
            const activeName = username.trim() !== "" ? username.trim() : (isGuestUser ? "Guest" : "Host");

            addMessage(cleanMsg, activeName, socketIdRef.current);
            recordTypedDialogue(activeName, cleanMsg);

            if (socketRef.current && socketRef.current.connected) {
                socketRef.current.emit('chat-message', cleanMsg, activeName);
            }

            setMessage("");
        }
    };

    let getMedia = async () => {
        const currentVideoTracks = window.localStream ? window.localStream.getVideoTracks() : [];
        if (currentVideoTracks.length === 0 || currentVideoTracks[0].readyState === 'ended') {
            const freshStream = await acquireUserCameraStream();
            if (freshStream) {
                window.localStream = freshStream;
            }
        }

        if (window.localStream) {
            const vTrack = window.localStream.getVideoTracks()[0];
            if (vTrack) {
                vTrack.enabled = true;
                setVideo(true);
            } else {
                setVideo(false);
            }

            const aTrack = window.localStream.getAudioTracks()[0];
            if (aTrack) {
                aTrack.enabled = true;
                setAudio(true);
            } else {
                setAudio(false);
            }

            if (localVideoref.current) {
                localVideoref.current.srcObject = window.localStream;
                localVideoref.current.play().catch(() => { });
            }
        }

        if (!isGuestUser) {
            startDirectAudioRecording();
        }
        connectToSocketServer();
    };

    let connect = () => {
        const activeName = username.trim() !== "" ? username.trim() : (isGuestUser ? "Guest" : "Participant");
        setUsername(activeName);
        setAskForUsername(false);
        setMeetingStartTime(new Date());

        getMedia();
    };

    const bindLocalVideoElement = (el) => {
        localVideoref.current = el;
        if (el && window.localStream && el.srcObject !== window.localStream) {
            el.srcObject = window.localStream;
            el.play().catch(() => { });
        }
    };

    const uniqueRemoteVideos = videos.filter(
        (v, index, self) =>
            v.socketId !== socketIdRef.current &&
            index === self.findIndex((item) => item.socketId === v.socketId || item.stream?.id === v.stream?.id)
    );

    const activeRemoteVideo =
        uniqueRemoteVideos.find((v) => v.socketId === focusedTarget) ||
        (uniqueRemoteVideos.length > 0 && focusedTarget !== 'self' ? uniqueRemoteVideos[0] : null);

    const isRemoteOnMainStage = Boolean(activeRemoteVideo && !screen && !xrayActive);

    const pipRemoteVideos = uniqueRemoteVideos.filter(
        (v) => !isRemoteOnMainStage || v.socketId !== activeRemoteVideo?.socketId
    );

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
                        <h2 style={{ marginBottom: "8px", fontWeight: "700" }}>
                            {isGuestUser ? "Join Meeting as Guest" : "Enter into Lobby"}
                        </h2>
                        {isGuestUser && (
                            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "18px" }}>
                                Guest mode • Exit or Back returns directly to Landing Page
                            </p>
                        )}
                        <div style={{ width: "100%", height: "240px", borderRadius: "16px", overflow: "hidden", marginBottom: "14px", background: "#000", position: "relative" }}>
                            <video
                                ref={bindLocalVideoElement}
                                autoPlay
                                muted
                                playsInline
                                style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
                            />
                        </div>
                        {cameraErrorMsg && (
                            <div style={{
                                background: "rgba(239, 68, 68, 0.15)",
                                border: "1px solid rgba(239, 68, 68, 0.5)",
                                color: "#fca5a5",
                                padding: "8px 12px",
                                borderRadius: "10px",
                                fontSize: "0.82rem",
                                marginBottom: "14px"
                            }}>
                                {cameraErrorMsg}
                                <Button
                                    size="small"
                                    onClick={getPermissions}
                                    sx={{ color: "#38bdf8", textTransform: "none", ml: 1, fontWeight: 700 }}
                                >
                                    Retry Camera
                                </Button>
                            </div>
                        )}
                        <TextField
                            fullWidth
                            label={isGuestUser ? "Your Name (Optional - defaults to Guest)" : "Username"}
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
                            {isGuestUser ? "Join as Guest" : "Connect"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className={styles.meetVideoContainer} style={{ display: 'block', position: 'relative' }}>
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
                        maxWidth: '520px',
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
                            backgroundColor: isGuestUser ? '#38bdf8' : (isAudioRecording ? '#22c55e' : '#f59e0b'),
                            display: 'inline-block',
                            flexShrink: 0
                        }} />
                        <span style={{ flex: 1 }}>
                            {isGuestUser
                                ? "Guest Session • Back দিলে Landing Page-এ ফিরবেন"
                                : (isAudioRecording ? "Audio Recording ON • চ্যাটবক্সে মেসেজ টাইপ করুন" : "Connecting Audio...")}
                        </span>
                        {!isGuestUser && (
                            <span style={{
                                background: 'rgba(34, 197, 94, 0.18)',
                                color: '#4ade80',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap'
                            }}>
                                Saved: {messages.length}
                            </span>
                        )}
                    </div>

                    {/* এক ভাগ (Single Main Stage) */}
                    <div
                        onClick={() => {
                            if (isRemoteOnMainStage && uniqueRemoteVideos.length > 0) {
                                setFocusedTarget('self');
                            }
                        }}
                        style={{
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                            overflow: 'hidden',
                            background: '#05070c',
                            cursor: isRemoteOnMainStage ? 'pointer' : 'default'
                        }}
                    >
                        {isRemoteOnMainStage ? (
                            <video
                                key={activeRemoteVideo.socketId}
                                data-socket={activeRemoteVideo.socketId}
                                ref={ref => {
                                    if (ref && activeRemoteVideo.stream && ref.srcObject !== activeRemoteVideo.stream) {
                                        ref.srcObject = activeRemoteVideo.stream;
                                        ref.onloadedmetadata = () => {
                                            ref.play().catch(e => console.error("Remote main video play error:", e));
                                        };
                                    }
                                }}
                                autoPlay
                                playsInline
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain',
                                    backgroundColor: '#05070c'
                                }}
                            />
                        ) : (
                            <video
                                ref={bindLocalVideoElement}
                                autoPlay
                                muted
                                playsInline
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: screen ? 'contain' : 'cover',
                                    transform: screen ? 'none' : 'scaleX(-1)',
                                    backgroundColor: '#05070c'
                                }}
                            />
                        )}

                        {!isRemoteOnMainStage && (
                            <XRayOverlay
                                isActive={xrayActive}
                                mode={xrayMode}
                                sourceVideoRef={localVideoref}
                                onCombinedStream={handleXRayStreamReady}
                            />
                        )}
                    </div>

                    {/* কোণার ছোট PiP ভিডিও */}
                    {isRemoteOnMainStage ? (
                        <div
                            onClick={() => setFocusedTarget('self')}
                            style={{
                                position: 'absolute',
                                bottom: '95px',
                                right: '25px',
                                width: '270px',
                                height: '170px',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                zIndex: 25,
                                border: '2px solid #FF9839',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
                                background: '#0f172a',
                                cursor: 'pointer'
                            }}
                        >
                            <video
                                ref={bindLocalVideoElement}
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
                        </div>
                    ) : (
                        pipRemoteVideos.map((v, idx) => (
                            <div
                                key={v.socketId}
                                onClick={() => {
                                    if (!screen && !xrayActive) {
                                        setFocusedTarget(v.socketId);
                                    }
                                }}
                                style={{
                                    position: 'absolute',
                                    bottom: `${95 + idx * 185}px`,
                                    right: '25px',
                                    width: '270px',
                                    height: '170px',
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    zIndex: 25,
                                    border: '2px solid #38bdf8',
                                    boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
                                    background: '#0f172a',
                                    cursor: !screen && !xrayActive ? 'pointer' : 'default'
                                }}
                            >
                                <video
                                    data-socket={v.socketId}
                                    ref={ref => {
                                        if (ref && v.stream && ref.srcObject !== v.stream) {
                                            ref.srcObject = v.stream;
                                            ref.onloadedmetadata = () => {
                                                ref.play().catch(e => console.error("Remote PiP play error:", e));
                                            };
                                        }
                                    }}
                                    autoPlay
                                    playsInline
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            </div>
                        ))
                    )}

                    {/* X-Ray মোড সুইচ বাটন */}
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

                    {/* চ্যাট উইন্ডো (মেসেজ বাটন চাপলে খুলবে, আবার চাপলে বা ✕ চাপলে বন্ধ হবে) */}
                    {showModal && (
                        <div className={styles.chatRoom}>
                            <div className={styles.chatContainer}>
                                <div className={styles.chatHeader}>
                                    <h2>In-Call Messages</h2>
                                    <IconButton
                                        type="button"
                                        size="small"
                                        onClick={() => setModal(false)}
                                        sx={{ color: "#9ca3af", '&:hover': { color: "#ffffff" } }}
                                    >
                                        ✕
                                    </IconButton>
                                </div>
                                <div className={styles.chattingDisplay}>
                                    {messages.length !== 0 ? messages.map((item, index) => (
                                        <div className={styles.messageItem} key={index}>
                                            <p className={styles.senderName}>{item.sender}</p>
                                            <p className={styles.messageText}>{item.data}</p>
                                        </div>
                                    )) : (
                                        <p className={styles.noMessages}>No messages yet.</p>
                                    )}
                                </div>

                                <div className={styles.chattingArea}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        placeholder="Enter your chat..."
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

                    {/* নিচের কন্ট্রোল বাটনবার (পিসি ও মোবাইল উভয়ের জন্য সব বাটন দৃশ্যমান ও অন/অফ সক্রিয়) */}
                    <div className={styles.buttonContainers}>
                        {/* ১. ভিডিও অন/অফ */}
                        <IconButton
                            type="button"
                            className={styles.controlBtn}
                            onClick={handleVideo}
                            sx={{ backgroundColor: !video ? "rgba(239, 68, 68, 0.22) !important" : undefined }}
                        >
                            {video ? <VideocamIcon /> : <VideocamOffIcon sx={{ color: "#ef4444" }} />}
                        </IconButton>

                        {/* ২. সাউন্ড / মাইক অন/অফ */}
                        <IconButton
                            type="button"
                            className={styles.controlBtn}
                            onClick={handleAudio}
                            sx={{ backgroundColor: !audio ? "rgba(239, 68, 68, 0.22) !important" : undefined }}
                        >
                            {audio ? <MicIcon /> : <MicOffIcon sx={{ color: "#ef4444" }} />}
                        </IconButton>

                        {/* ৩. স্ক্রিন শেয়ার বাটন (মোবাইলেও আর গায়েব হবে না) */}
                        <IconButton
                            type="button"
                            className={styles.controlBtn}
                            onClick={handleScreen}
                            sx={{ backgroundColor: screen ? "rgba(255, 152, 57, 0.22) !important" : undefined }}
                        >
                            {screen ? <StopScreenShareIcon sx={{ color: "#FF9839" }} /> : <ScreenShareIcon />}
                        </IconButton>

                        {/* ৪. AI X-Ray (মানুষের চিহ্ন) অন/অফ */}
                        <IconButton
                            type="button"
                            className={styles.controlBtn}
                            onClick={toggleXRay}
                            title="AI X-Ray Mirror"
                            sx={{ backgroundColor: xrayActive ? "rgba(56, 189, 248, 0.22) !important" : undefined }}
                        >
                            <AccessibilityNewIcon sx={{ color: xrayActive ? "#38bdf8" : "inherit" }} />
                        </IconButton>

                        {/* ৫. মেসেজ বক্স ওপেন/ক্লোজ */}
                        <Badge badgeContent={newMessages} color="primary">
                            <IconButton
                                type="button"
                                className={styles.controlBtn}
                                onClick={() => {
                                    setModal((prev) => !prev);
                                    setNewMessages(0);
                                }}
                                sx={{ backgroundColor: showModal ? "rgba(255, 152, 57, 0.22) !important" : undefined }}
                            >
                                <ChatIcon sx={{ color: showModal ? "#FF9839" : "inherit" }} />
                            </IconButton>
                        </Badge>

                        {/* ৬. কল এন্ড / শাটডাউন বাটন */}
                        <IconButton type="button" className={styles.endCallBtn} onClick={handleEndCall}>
                            <CallEndIcon />
                        </IconButton>
                    </div>
                </div>
            )}
        </div>
    );
}