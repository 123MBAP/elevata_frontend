import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { Video, VideoOff, Mic, MicOff, Monitor, Users, MessageSquare, Award, X, Send, UserCheck, Radio, Clock, ShieldCheck, Hand, Maximize2, Minimize2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { Room, RoomEvent, VideoPresets, Track } from 'livekit-client';
// Fallback high-performance canvas stream to ensure camera track always exists and actively emits frames across WebRTC
const createVirtualCameraStream = (speakerName, orgName) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    canvas.style.position = 'fixed';
    canvas.style.left = '-9999px';
    canvas.style.top = '-9999px';
    canvas.style.width = '640px';
    canvas.style.height = '360px';
    canvas.style.opacity = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '-9999';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let frame = 0;
    const draw = () => {
        if (!ctx)
            return;
        frame++;
        // High-tech dark gradient studio background
        const grad = ctx.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#090d18');
        grad.addColorStop(0.5, '#0d1527');
        grad.addColorStop(1, '#060910');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 360);
        // Subtle background glow
        ctx.save();
        const glow = ctx.createRadialGradient(320, 130, 20, 320, 130, 140);
        glow.addColorStop(0, 'rgba(10, 102, 194, 0.35)');
        glow.addColorStop(1, 'rgba(10, 102, 194, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 640, 360);
        ctx.restore();
        // Pulsing outer ring
        const pulseRadius = 55 + Math.sin(frame * 0.08) * 3;
        ctx.beginPath();
        ctx.arc(320, 130, pulseRadius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Inner avatar circle
        ctx.beginPath();
        ctx.arc(320, 130, 52, 0, Math.PI * 2);
        const circleGrad = ctx.createLinearGradient(270, 80, 370, 180);
        circleGrad.addColorStop(0, '#2998d6');
        circleGrad.addColorStop(1, '#1f85be');
        ctx.fillStyle = circleGrad;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();
        // Speaker Initials
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const initials = speakerName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'TR';
        ctx.fillText(initials, 320, 130);
        // Animated voice wave bars below avatar
        const barCount = 11;
        const barWidth = 4;
        const barSpacing = 4;
        const startX = 320 - ((barCount * (barWidth + barSpacing)) / 2);
        for (let i = 0; i < barCount; i++) {
            const wave = Math.sin(frame * 0.15 + i * 0.6);
            const height = Math.max(6, Math.abs(wave) * 22);
            ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#5eead4';
            ctx.fillRect(startX + i * (barWidth + barSpacing), 195 - height / 2, barWidth, height);
        }
        // Speaker Name
        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(speakerName, 320, 226);
        // Speaker Org / Role
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(orgName || 'Financial Institution Host', 320, 248);
        // Live On-Air Pill
        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(220, 272, 200, 24, 12) : ctx.rect(220, 272, 200, 24);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(238, 284, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#10b981';
        ctx.fillText('PRESENTER LIVE HD', 324, 284);
    };
    draw();
    const interval = setInterval(draw, 1000 / 25);
    const stream = canvas.captureStream ? canvas.captureStream(25) : canvas.mozCaptureStream(25);
    const vTrack = stream.getVideoTracks()[0];
    if (vTrack) {
        vTrack.addEventListener('ended', () => {
            clearInterval(interval);
            try {
                if (canvas.parentNode)
                    canvas.parentNode.removeChild(canvas);
            }
            catch (e) { }
        });
    }
    return stream;
};
export default function VirtualTrainingDeliveryModal({ training, onClose, onComplete }) {
    const { trainings, startLiveTraining, endLiveTraining, admitAttendee, admitAllAttendees, toggleHandRaise, sendTrainingMessage, updateTrainingLiveState } = useApp();
    // Find latest training state from context
    const currentTraining = trainings.find(t => t.id === training.id) || training;
    const attendees = currentTraining.attendees || [];
    const waitingAttendees = attendees.filter(a => a.status === 'waiting');
    const admittedAttendees = attendees.filter(a => a.status === 'admitted');
    const chatMessages = currentTraining.chatMessages || [];
    // Media states
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCamOn, setIsCamOn] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [screenStream, setScreenStream] = useState(null);
    const screenVideoRef = useRef(null);
    // Layout & Tabs
    const [activeSideTab, setActiveSideTab] = useState('attendees');
    const [chatInput, setChatInput] = useState('');
    const [sessionSeconds, setSessionSeconds] = useState(0);
    const [isEnded, setIsEnded] = useState(false);
    const [showEndConfirm, setShowEndConfirm] = useState(false);
    // Fullscreen Stage State
    const [isFullscreen, setIsFullscreen] = useState(false);
    const stageContainerRef = useRef(null);
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNowFullscreen = !!(document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.mozFullScreenElement ||
                document.msFullscreenElement);
            setIsFullscreen(isNowFullscreen);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isFullscreen) {
                if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => { });
                }
                setIsFullscreen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isFullscreen]);
    const toggleFullscreen = async () => {
        const container = stageContainerRef.current;
        if (!container)
            return;
        const isCurrentlyFullscreen = !!(document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement ||
            isFullscreen);
        if (!isCurrentlyFullscreen) {
            try {
                if (container.requestFullscreen) {
                    await container.requestFullscreen();
                }
                else if (container.webkitRequestFullscreen) {
                    await container.webkitRequestFullscreen();
                }
                else if (container.mozRequestFullScreen) {
                    await container.mozRequestFullScreen();
                }
                else if (container.msRequestFullscreen) {
                    await container.msRequestFullscreen();
                }
            }
            catch (e) {
                console.warn('[Presenter Stage] Fullscreen request error, using CSS fallback:', e);
            }
            setIsFullscreen(true);
        }
        else {
            try {
                if (document.exitFullscreen && document.fullscreenElement) {
                    await document.exitFullscreen();
                }
                else if (document.webkitExitFullscreen && document.webkitFullscreenElement) {
                    await document.webkitExitFullscreen();
                }
                else if (document.mozCancelFullScreen && document.mozFullScreenElement) {
                    await document.mozCancelFullScreen();
                }
                else if (document.msExitFullscreen && document.msFullscreenElement) {
                    await document.msExitFullscreen();
                }
            }
            catch (e) {
                console.warn('[Presenter Stage] Exit fullscreen error:', e);
            }
            setIsFullscreen(false);
        }
    };
    // Initialize session timer
    useEffect(() => {
        startLiveTraining(training.id);
        const interval = setInterval(() => {
            setSessionSeconds(prev => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [training.id]);
    // Format timer
    const formatTime = (secs) => {
        const mins = Math.floor(secs / 60);
        const s = secs % 60;
        return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };
    const snapshotIntervalRef = useRef(null);
    const cameraSnapshotIntervalRef = useRef(null);
    const broadcastChannelRef = useRef(null);
    const peerConnectionsRef = useRef(new Map());
    const screenStreamRef = useRef(null);
    const hiddenVideoRef = useRef(null);
    const cameraStreamRef = useRef(null);
    const cameraTrackRef = useRef(null);
    const presenterCameraVideoRef = useRef(null);
    const livekitRoomRef = useRef(null);
    const [isLivekitConnected, setIsLivekitConnected] = useState(false);
    // Keep screenStreamRef synchronized
    useEffect(() => {
        screenStreamRef.current = screenStream;
    }, [screenStream]);
    const startCameraSnapshotLoop = (stream) => {
        if (cameraSnapshotIntervalRef.current)
            clearInterval(cameraSnapshotIntervalRef.current);
        const hiddenCamVideo = document.createElement('video');
        hiddenCamVideo.srcObject = stream;
        hiddenCamVideo.muted = true;
        hiddenCamVideo.playsInline = true;
        hiddenCamVideo.play().catch(() => { });
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const captureCamFrame = () => {
            const vid = (presenterCameraVideoRef.current && presenterCameraVideoRef.current.videoWidth > 0)
                ? presenterCameraVideoRef.current
                : hiddenCamVideo;
            if (!vid || !vid.videoWidth || !vid.videoHeight)
                return;
            const targetWidth = 480;
            const targetHeight = Math.round((vid.videoHeight / vid.videoWidth) * targetWidth);
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            ctx?.drawImage(vid, 0, 0, targetWidth, targetHeight);
            try {
                const frameData = canvas.toDataURL('image/jpeg', 0.65);
                broadcastChannelRef.current?.postMessage({
                    type: 'CAMERA_FRAME',
                    frame: frameData,
                    trainingId: training.id
                });
                updateTrainingLiveState(training.id, {
                    cameraSnapshot: frameData,
                    hostCamOn: true,
                    hostMicOn: true
                });
            }
            catch (e) { }
        };
        hiddenCamVideo.onloadedmetadata = () => {
            setTimeout(captureCamFrame, 150);
        };
        setTimeout(captureCamFrame, 200);
        setTimeout(captureCamFrame, 600);
        cameraSnapshotIntervalRef.current = setInterval(captureCamFrame, 1800);
    };
    const stopCameraSnapshotLoop = () => {
        if (cameraSnapshotIntervalRef.current) {
            clearInterval(cameraSnapshotIntervalRef.current);
            cameraSnapshotIntervalRef.current = null;
        }
    };
    // Initialize Presenter Camera Stream (real webcam with canvas fallback)
    useEffect(() => {
        let active = true;
        const initCamera = async () => {
            let stream;
            try {
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: { width: 1280, height: 720 },
                        audio: false
                    });
                }
                else {
                    stream = createVirtualCameraStream(training.speaker || 'Trainer', training.speakerOrg);
                }
            }
            catch (err) {
                console.warn('[Presenter] Physical webcam unavailable, initializing virtual presenter camera:', err);
                stream = createVirtualCameraStream(training.speaker || 'Trainer', training.speakerOrg);
            }
            if (!active)
                return;
            cameraStreamRef.current = stream;
            const vTrack = stream.getVideoTracks()[0];
            if (vTrack) {
                cameraTrackRef.current = vTrack;
            }
            if (presenterCameraVideoRef.current) {
                presenterCameraVideoRef.current.srcObject = stream;
                presenterCameraVideoRef.current.play().catch(() => { });
            }
            startCameraSnapshotLoop(stream);
            // Immediately connect to all already admitted attendees!
            const currentAttendees = (training.attendees || []).filter(a => a.status === 'admitted');
            currentAttendees.forEach(att => {
                initiatePeerConnection(att.id, stream);
            });
        };
        initCamera();
        return () => {
            active = false;
            stopCameraSnapshotLoop();
            if (cameraStreamRef.current) {
                cameraStreamRef.current.getTracks().forEach(t => t.stop());
            }
        };
    }, [training.speaker]);
    // Connect to LiveKit Cloud Room as Presenter / Host
    useEffect(() => {
        let active = true;
        const connectLiveKit = async () => {
            try {
                console.log('[LiveKit Host] Requesting presenter token for training:', training.id);
                const res = await apiRequest(`/trainings/${training.id}/livekit-token`, {
                    method: 'POST',
                    body: JSON.stringify({
                        participantId: 'host',
                        participantName: training.speaker || 'Lead Credit Trainer',
                        isHost: true
                    })
                });
                if (res?.data?.enabled === false) {
                    console.info('[LiveKit Host] Using secure WebRTC fallback.');
                    return;
                }
                if (!active || !res || !res.success || !res.data?.token) {
                    console.warn('[LiveKit Host] Token response error:', res);
                    return;
                }
                const { token, url } = res.data;
                const room = new Room({
                    adaptiveStream: true,
                    dynacast: true,
                    videoCaptureDefaults: {
                        resolution: VideoPresets.h720.resolution
                    }
                });
                livekitRoomRef.current = room;
                room.on(RoomEvent.Connected, () => {
                    console.log('[LiveKit Host] Successfully connected to LiveKit room:', room.name);
                    if (active)
                        setIsLivekitConnected(true);
                });
                room.on(RoomEvent.Disconnected, () => {
                    console.log('[LiveKit Host] Disconnected from LiveKit room');
                    if (active)
                        setIsLivekitConnected(false);
                });
                // When local tracks are published, attach them to our preview elements
                room.on(RoomEvent.LocalTrackPublished, (publication) => {
                    if (publication.source === Track.Source.Camera && publication.track && presenterCameraVideoRef.current) {
                        publication.track.attach(presenterCameraVideoRef.current);
                    }
                    if (publication.source === Track.Source.ScreenShare && publication.track && screenVideoRef.current) {
                        publication.track.attach(screenVideoRef.current);
                    }
                });
                await room.connect(url, token);
                // Publish presenter camera and mic if enabled
                try {
                    await room.localParticipant.setCameraEnabled(isCamOn);
                    await room.localParticipant.setMicrophoneEnabled(isMicOn);
                }
                catch (mediaErr) {
                    console.warn('[LiveKit Host] Physical webcam initial publish error, trying virtual stream:', mediaErr);
                    if (cameraStreamRef.current && cameraStreamRef.current.getVideoTracks()[0]) {
                        try {
                            await room.localParticipant.publishTrack(cameraStreamRef.current.getVideoTracks()[0], {
                                name: 'camera',
                                source: Track.Source.Camera
                            });
                            console.log('[LiveKit Host] Published virtual canvas camera track to LiveKit SFU');
                        }
                        catch (canvasErr) {
                            console.warn('[LiveKit Host] Canvas publish error:', canvasErr);
                        }
                    }
                }
            }
            catch (err) {
                console.warn('[LiveKit Host] LiveKit room initialization failed:', err);
            }
        };
        connectLiveKit();
        return () => {
            active = false;
            if (livekitRoomRef.current) {
                livekitRoomRef.current.disconnect();
                livekitRoomRef.current = null;
            }
        };
    }, [training.id]);
    // Establish or update WebRTC peer connection with an SME attendee
    const initiatePeerConnection = async (attendeeId, customStream) => {
        try {
            let pc = peerConnectionsRef.current.get(attendeeId);
            const isNew = !pc || pc.connectionState === 'closed' || pc.connectionState === 'failed';
            if (isNew) {
                pc = new RTCPeerConnection({
                    iceServers: [
                        { urls: 'stun:stun.l.google.com:19302' },
                        { urls: 'stun:stun1.l.google.com:19302' }
                    ]
                });
                peerConnectionsRef.current.set(attendeeId, pc);
                pc.onconnectionstatechange = () => {
                    console.log(`[Presenter] connection state for ${attendeeId}:`, pc.connectionState);
                };
                pc.oniceconnectionstatechange = () => {
                    console.log(`[Presenter] ICE connection state for ${attendeeId}:`, pc.iceConnectionState);
                };
                pc.onicecandidate = (event) => {
                    if (event.candidate) {
                        console.log(`[Presenter] ICE candidates exchanged for ${attendeeId}:`, event.candidate.candidate);
                        const serializedCandidate = event.candidate.toJSON();
                        broadcastChannelRef.current?.postMessage({
                            type: 'ICE_CANDIDATE',
                            from: 'host',
                            to: attendeeId,
                            candidate: serializedCandidate
                        });
                        apiRequest(`/trainings/${training.id}/signal`, {
                            method: 'POST',
                            body: JSON.stringify({
                                from: 'host',
                                to: attendeeId,
                                signal: { type: 'candidate', candidate: serializedCandidate }
                            })
                        }).catch(() => { });
                    }
                };
            }
            // Ensure a media stream is ready to transmit
            if (!cameraStreamRef.current && !screenStreamRef.current && !customStream) {
                cameraStreamRef.current = createVirtualCameraStream(training.speaker || 'Trainer', training.speakerOrg);
                startCameraSnapshotLoop(cameraStreamRef.current);
            }
            // Determine active stream to transmit (screen share if active, else camera)
            const streamToSend = customStream || screenStreamRef.current || cameraStreamRef.current;
            if (!streamToSend) {
                console.warn(`[Presenter] No media stream ready to transmit to ${attendeeId}`);
                return;
            }
            const videoTrack = streamToSend.getVideoTracks()[0];
            if (videoTrack) {
                const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
                if (videoSender) {
                    console.log(`[Presenter] screen track added/replaced on existing sender for ${attendeeId}`);
                    await videoSender.replaceTrack(videoTrack);
                }
                else {
                    console.log(`[Presenter] adding track to peer connection for ${attendeeId}`);
                    pc.addTrack(videoTrack, streamToSend);
                }
            }
            // Create and send WebRTC Offer if connection is in stable state
            if (pc.signalingState === 'stable') {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                const serializedOffer = { type: offer.type, sdp: offer.sdp };
                console.log(`[Presenter] offer created for ${attendeeId}`);
                broadcastChannelRef.current?.postMessage({
                    type: 'OFFER',
                    from: 'host',
                    to: attendeeId,
                    offer: serializedOffer
                });
                await apiRequest(`/trainings/${training.id}/signal`, {
                    method: 'POST',
                    body: JSON.stringify({
                        from: 'host',
                        to: attendeeId,
                        signal: { type: 'offer', offer: serializedOffer }
                    })
                });
                console.log(`[Presenter] offer sent to ${attendeeId}`);
            }
        }
        catch (err) {
            console.warn(`[Presenter] Error initiating WebRTC with ${attendeeId}:`, err);
        }
    };
    // WebRTC Signaling Listener & Polling (persists throughout training)
    useEffect(() => {
        let ch = null;
        try {
            ch = new BroadcastChannel(`elevata_training_live_${training.id}`);
            broadcastChannelRef.current = ch;
            ch.onmessage = async (e) => {
                const msg = e.data;
                if (!msg)
                    return;
                if (msg.type === 'ATTENDEE_REQUEST_STREAM') {
                    console.log(`[Presenter] ATTENDEE_REQUEST_STREAM received from ${msg.attendeeId}`);
                    initiatePeerConnection(msg.attendeeId);
                }
                else if (msg.type === 'ANSWER' && msg.to === 'host') {
                    console.log(`[Presenter] answer received from ${msg.from}`);
                    const pc = peerConnectionsRef.current.get(msg.from);
                    if (pc && pc.signalingState !== 'stable') {
                        await pc.setRemoteDescription(new RTCSessionDescription(msg.answer));
                    }
                }
                else if (msg.type === 'ICE_CANDIDATE' && msg.to === 'host') {
                    console.log(`[Presenter] ICE candidate received from ${msg.from}`);
                    const pc = peerConnectionsRef.current.get(msg.from);
                    if (pc && pc.remoteDescription && msg.candidate) {
                        try {
                            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
                        }
                        catch (e) {
                            console.warn(`[Presenter] ICE candidate add error for ${msg.from}:`, e);
                        }
                    }
                }
            };
        }
        catch (err) { }
        // Polling backend for WebRTC signals from cross-device attendees
        const signalInterval = setInterval(async () => {
            try {
                const res = await apiRequest(`/trainings/${training.id}/signal?peerId=host`);
                if (res && res.success && Array.isArray(res.data)) {
                    for (const item of res.data) {
                        if (item.signal?.type === 'request_stream') {
                            console.log(`[Presenter] request_stream received from ${item.from}`);
                            initiatePeerConnection(item.from);
                        }
                        else if (item.signal?.type === 'answer') {
                            console.log(`[Presenter] answer received from ${item.from}`);
                            const pc = peerConnectionsRef.current.get(item.from);
                            if (pc && pc.signalingState !== 'stable') {
                                await pc.setRemoteDescription(new RTCSessionDescription(item.signal.answer));
                            }
                        }
                        else if (item.signal?.type === 'candidate' && item.signal.candidate) {
                            const pc = peerConnectionsRef.current.get(item.from);
                            if (pc && pc.remoteDescription) {
                                try {
                                    await pc.addIceCandidate(new RTCIceCandidate(item.signal.candidate));
                                }
                                catch (e) {
                                    console.warn(`[Presenter] ICE candidate add error for ${item.from}:`, e);
                                }
                            }
                        }
                    }
                }
            }
            catch (e) { }
        }, 2000);
        return () => {
            ch?.close();
            clearInterval(signalInterval);
            stopSnapshotLoop();
            peerConnectionsRef.current.forEach(pc => pc.close());
            peerConnectionsRef.current.clear();
        };
    }, [training.id]);
    const startSnapshotLoop = (stream) => {
        if (snapshotIntervalRef.current)
            clearInterval(snapshotIntervalRef.current);
        // Create a video element attached to the DOM inside the viewport so Chromium actively decodes frames
        const hiddenVideo = document.createElement('video');
        hiddenVideo.srcObject = stream;
        hiddenVideo.muted = true;
        hiddenVideo.playsInline = true;
        hiddenVideo.style.position = 'fixed';
        hiddenVideo.style.bottom = '0px';
        hiddenVideo.style.right = '0px';
        hiddenVideo.style.width = '160px';
        hiddenVideo.style.height = '90px';
        hiddenVideo.style.opacity = '0.01';
        hiddenVideo.style.pointerEvents = 'none';
        hiddenVideo.style.zIndex = '99999';
        document.body.appendChild(hiddenVideo);
        hiddenVideo.play().catch(() => { });
        hiddenVideoRef.current = hiddenVideo;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const captureFrame = () => {
            const vid = (screenVideoRef.current && screenVideoRef.current.videoWidth > 0)
                ? screenVideoRef.current
                : (hiddenVideoRef.current && hiddenVideoRef.current.videoWidth > 0)
                    ? hiddenVideoRef.current
                    : null;
            if (!vid || !vid.videoWidth || !vid.videoHeight)
                return;
            const targetWidth = 1024;
            const targetHeight = Math.round((vid.videoHeight / vid.videoWidth) * targetWidth);
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            ctx?.drawImage(vid, 0, 0, targetWidth, targetHeight);
            try {
                const frameData = canvas.toDataURL('image/jpeg', 0.7);
                broadcastChannelRef.current?.postMessage({
                    type: 'SCREEN_FRAME',
                    frame: frameData,
                    trainingId: training.id
                });
                updateTrainingLiveState(training.id, {
                    isScreenSharing: true,
                    shareType: 'screen',
                    screenSnapshot: frameData
                });
            }
            catch (e) { }
        };
        hiddenVideo.onloadedmetadata = () => {
            hiddenVideo.play().catch(() => { });
            captureFrame();
            setTimeout(captureFrame, 100);
        };
        hiddenVideo.onloadeddata = () => {
            captureFrame();
        };
        captureFrame();
        setTimeout(captureFrame, 100);
        setTimeout(captureFrame, 300);
        setTimeout(captureFrame, 600);
        setTimeout(captureFrame, 1200);
        snapshotIntervalRef.current = setInterval(captureFrame, 800);
    };
    const stopSnapshotLoop = () => {
        if (snapshotIntervalRef.current) {
            clearInterval(snapshotIntervalRef.current);
            snapshotIntervalRef.current = null;
        }
        if (hiddenVideoRef.current) {
            try {
                if (hiddenVideoRef.current.parentNode) {
                    hiddenVideoRef.current.parentNode.removeChild(hiddenVideoRef.current);
                }
            }
            catch (e) { }
            hiddenVideoRef.current = null;
        }
    };
    const handleAdmitAttendee = (attendeeId) => {
        admitAttendee(training.id, attendeeId);
        initiatePeerConnection(attendeeId);
    };
    const handleAdmitAll = () => {
        admitAllAttendees(training.id);
        waitingAttendees.forEach(att => {
            initiatePeerConnection(att.id);
        });
    };
    const handleToggleCamera = async () => {
        const nextState = !isCamOn;
        setIsCamOn(nextState);
        if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
            try {
                await livekitRoomRef.current.localParticipant.setCameraEnabled(nextState);
            }
            catch (e) {
                console.warn('[LiveKit Host] toggle camera error:', e);
            }
        }
        if (cameraTrackRef.current) {
            cameraTrackRef.current.enabled = nextState;
        }
        updateTrainingLiveState(training.id, {
            hostCamOn: nextState
        });
        broadcastChannelRef.current?.postMessage({
            type: 'HOST_CAMERA_TOGGLED',
            enabled: nextState,
            trainingId: training.id
        });
    };
    const handleToggleMic = async () => {
        const nextState = !isMicOn;
        setIsMicOn(nextState);
        if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
            try {
                await livekitRoomRef.current.localParticipant.setMicrophoneEnabled(nextState);
            }
            catch (e) {
                console.warn('[LiveKit Host] toggle mic error:', e);
            }
        }
        updateTrainingLiveState(training.id, {
            hostMicOn: nextState
        });
        broadcastChannelRef.current?.postMessage({
            type: 'HOST_MIC_TOGGLED',
            enabled: nextState,
            trainingId: training.id
        });
    };
    const handleToggleScreenShare = async () => {
        if (isScreenSharing) {
            await handleStopScreenShare();
        }
        else {
            try {
                console.log("[Presenter] Starting screen sharing...");
                let stream = null;
                let screenTrack = null;
                let localLkTrack = null;
                // 1. Prioritize LiveKit SFU Screen Share
                if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
                    console.log("[Presenter] Publishing screen via LiveKit SFU 1080p...");
                    const pub = await livekitRoomRef.current.localParticipant.setScreenShareEnabled(true, {
                        audio: false,
                        resolution: VideoPresets.h1080.resolution
                    });
                    if (pub) {
                        localLkTrack = pub.track || pub.videoTrack || livekitRoomRef.current.localParticipant.getTrackPublication(Track.Source.ScreenShare)?.track;
                        if (localLkTrack) {
                            screenTrack = localLkTrack.mediaStreamTrack || localLkTrack.track;
                            if (screenTrack) {
                                stream = new MediaStream([screenTrack]);
                            }
                        }
                    }
                }
                // 2. Direct browser fallback if LiveKit did not produce a local MediaStream
                if (!stream && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
                    console.log("[Presenter] Using browser getDisplayMedia fallback...");
                    stream = await navigator.mediaDevices.getDisplayMedia({
                        video: true,
                        audio: false
                    });
                    screenTrack = stream.getVideoTracks()[0];
                }
                const isLkSharing = !!(livekitRoomRef.current?.localParticipant?.isScreenShareEnabled);
                if (stream || isLkSharing) {
                    if (screenTrack) {
                        console.log("[Presenter] screen track active:", screenTrack.id, screenTrack.label);
                        screenTrack.onended = async () => {
                            console.log("[Presenter] screen sharing stopped via onended");
                            await handleStopScreenShare();
                        };
                    }
                    if (localLkTrack) {
                        localLkTrack.on('ended', () => {
                            handleStopScreenShare();
                        });
                    }
                    if (stream) {
                        setScreenStream(stream);
                        screenStreamRef.current = stream;
                        startSnapshotLoop(stream);
                        if (screenVideoRef.current) {
                            screenVideoRef.current.srcObject = stream;
                            screenVideoRef.current.play().catch(() => { });
                        }
                        // WebRTC renegotiation for P2P fallback attendees
                        for (const [attendeeId] of peerConnectionsRef.current.entries()) {
                            await initiatePeerConnection(attendeeId, stream);
                        }
                    }
                    setIsScreenSharing(true);
                    broadcastChannelRef.current?.postMessage({
                        type: 'SCREEN_SHARE_STARTED',
                        trainingId: training.id
                    });
                    updateTrainingLiveState(training.id, {
                        isScreenSharing: true,
                        shareType: 'screen'
                    });
                }
            }
            catch (err) {
                console.warn('[Presenter] Error starting screen share:', err);
            }
        }
    };
    const handleStopScreenShare = async () => {
        console.log("[Presenter] screen sharing stopped");
        // 1. Stop LiveKit Screen Share
        if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
            try {
                await livekitRoomRef.current.localParticipant.setScreenShareEnabled(false);
            }
            catch (e) {
                console.warn('[LiveKit Host] Error stopping screen share:', e);
            }
        }
        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach(track => track.stop());
            screenStreamRef.current = null;
        }
        setScreenStream(null);
        setIsScreenSharing(false);
        stopSnapshotLoop();
        // Restore presenter's camera track using the same RTCRtpSender for P2P
        const cameraTrack = cameraTrackRef.current;
        if (cameraTrack) {
            for (const [attendeeId, pc] of peerConnectionsRef.current.entries()) {
                try {
                    const sender = pc.getSenders().find(s => s.track?.kind === "video");
                    if (sender) {
                        await sender.replaceTrack(cameraTrack);
                    }
                }
                catch (e) {
                    console.warn(`[Presenter] Error restoring camera track for ${attendeeId}:`, e);
                }
            }
        }
        // Restore local video display
        if (presenterCameraVideoRef.current && cameraStreamRef.current) {
            presenterCameraVideoRef.current.srcObject = cameraStreamRef.current;
        }
        broadcastChannelRef.current?.postMessage({
            type: 'SCREEN_SHARE_STOPPED',
            trainingId: training.id
        });
        updateTrainingLiveState(training.id, {
            isScreenSharing: false,
            shareType: undefined,
            screenSnapshot: ''
        });
    };
    // Connect video stream to video element when screenStream updates
    useEffect(() => {
        if (screenVideoRef.current && screenStream) {
            screenVideoRef.current.srcObject = screenStream;
        }
    }, [screenStream, isScreenSharing]);
    // Handle Send Chat
    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!chatInput.trim())
            return;
        sendTrainingMessage(training.id, {
            senderName: training.speaker ? `${training.speaker} (Host)` : 'Trainer (Host)',
            senderRole: 'host',
            text: chatInput.trim()
        });
        setChatInput('');
    };
    // End Training
    const handleEndSession = () => {
        endLiveTraining(training.id);
        setIsEnded(true);
        setShowEndConfirm(false);
        if (screenStream) {
            screenStream.getTracks().forEach(track => track.stop());
        }
        if (onComplete) {
            onComplete();
        }
    };
    return (_jsxs("div", { className: "delivery-cells fixed inset-0 z-50 flex min-h-0 flex-col overflow-hidden bg-[#090d16] font-sans text-white", children: [_jsxs("header", { className: "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] bg-[#0f172a] px-3 py-2 select-none sm:px-6", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "flex items-center gap-2 px-2.5 py-1 bg-teal-500/10 border border-teal-500/30 rounded-full", children: [_jsx("span", { className: "w-2 h-2 rounded-full bg-teal-500 animate-ping" }), _jsxs("span", { className: "text-xs font-bold text-teal-300 uppercase tracking-wider flex items-center gap-1 font-mono", children: [_jsx(Radio, { className: "w-3 h-3 text-teal-300" }), " Live"] })] }), _jsx("div", { className: "h-4 w-px bg-slate-700 hidden sm:block" }), _jsxs("div", { children: [_jsx("h2", { className: "text-xs sm:text-sm font-bold text-slate-100 truncate max-w-[200px] sm:max-w-md", children: training.title }), _jsx("p", { className: "text-xs text-slate-400 hidden sm:block", children: training.speaker })] })] }), _jsxs("div", { className: "flex items-center gap-3 text-xs", children: [_jsxs("div", { className: "flex items-center gap-1.5 px-3 py-1 bg-[#1e293b] rounded-full border border-slate-700 text-slate-300 font-mono", children: [_jsx(Clock, { className: "w-3.5 h-3.5 text-slate-400" }), _jsx("span", { children: formatTime(sessionSeconds) })] }), _jsxs("div", { className: "hidden md:flex items-center gap-1.5 px-3 py-1 bg-brand/10 border border-brand/20 rounded-full text-sky-400 font-medium text-xs", children: [_jsx(Users, { className: "w-3.5 h-3.5" }), _jsx("span", { children: admittedAttendees.length }), waitingAttendees.length > 0 && (_jsxs("span", { className: "ml-1 px-1.5 py-0.2 bg-brand text-white font-bold text-xs rounded-full", children: [waitingAttendees.length, " waiting"] }))] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { type: "button", onClick: () => setShowEndConfirm(true), className: "px-3.5 py-1.5 bg-danger hover:bg-danger-hover text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer flex items-center gap-1.5", children: _jsx("span", { children: "End" }) }), _jsx("button", { type: "button", onClick: onClose, className: "p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer", title: "Minimize / Close", children: _jsx(X, { className: "w-5 h-5" }) })] })] }), _jsxs("div", { className: "relative flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden", children: [_jsxs("main", { className: "flex min-h-[min(70dvh,44rem)] flex-1 flex-col justify-between overflow-hidden bg-[#060911] p-2.5 relative sm:p-4 lg:min-h-0", children: [_jsxs("div", { ref: stageContainerRef, className: `${isFullscreen
                                    ? 'fixed inset-0 z-[100] flex h-screen w-screen flex-col overflow-hidden bg-black'
                                    : 'relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#1e293b] bg-[#0d1322] shadow-2xl'}`, children: [_jsx("div", { className: "absolute top-3 right-3 z-30 flex items-center gap-2", children: _jsx("button", { type: "button", onClick: toggleFullscreen, className: "px-2.5 py-1.5 bg-slate-950/85 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700/80 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-lg backdrop-blur-md", title: isFullscreen ? 'Minimise Full Screen (Esc)' : 'Maximise Full Screen', children: isFullscreen ? (_jsxs(_Fragment, { children: [_jsx(Minimize2, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Minimise" })] })) : (_jsxs(_Fragment, { children: [_jsx(Maximize2, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Full Screen" })] })) }) }), isScreenSharing && screenStream ? (_jsxs("div", { className: "w-full h-full relative bg-black flex items-center justify-center", children: [_jsx("video", { ref: (el) => {
                                                    screenVideoRef.current = el;
                                                    if (el && screenStream && el.srcObject !== screenStream) {
                                                        el.srcObject = screenStream;
                                                        el.play().catch(() => { });
                                                    }
                                                }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-contain" }), _jsxs("div", { className: "absolute top-4 left-4 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 text-xs flex items-center gap-2", children: [_jsx(Monitor, { className: "w-4 h-4 text-teal-300" }), _jsx("span", { className: "font-semibold text-slate-200", children: "Sharing Your Screen to Attendees" })] })] })) : (
                                    /* Case C: Trainer Stage Grid View */
                                    _jsxs("div", { className: "w-full h-full flex flex-col items-center justify-center p-6 text-center relative bg-slate-950", children: [_jsxs("div", { className: "w-64 sm:w-80 h-44 sm:h-56 rounded-2xl bg-slate-900 border-2 border-slate-700/80 overflow-hidden shadow-2xl relative flex items-center justify-center", children: [_jsx("video", { ref: (el) => {
                                                            presenterCameraVideoRef.current = el;
                                                            if (el && cameraStreamRef.current && el.srcObject !== cameraStreamRef.current) {
                                                                el.srcObject = cameraStreamRef.current;
                                                                el.play().catch(() => { });
                                                            }
                                                        }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" }), _jsxs("div", { className: "absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/70 backdrop-blur-md rounded text-xs font-bold text-white flex items-center gap-1.5", children: [_jsx("span", { className: "w-2 h-2 rounded-full bg-teal-400 animate-pulse" }), "Presenter Live Video"] }), isMicOn && (_jsx("span", { className: "absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-brand flex items-center justify-center shadow", children: _jsx(Mic, { className: "w-3.5 h-3.5 text-white" }) }))] }), _jsxs("div", { className: "mt-4 space-y-1 max-w-md", children: [_jsx("h3", { className: "text-base font-bold text-white", children: training.speaker }), _jsxs("p", { className: "text-xs text-slate-400", children: [training.speakerRole || 'Lead Trainer', " \u00B7 ", training.speakerOrg || 'Elevata Partner Academy'] })] }), _jsx("div", { className: "mt-6 flex flex-wrap justify-center gap-2 text-xs", children: _jsxs("button", { type: "button", onClick: handleToggleScreenShare, className: "px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg font-bold flex items-center gap-2 shadow-lg transition cursor-pointer", children: [_jsx(Monitor, { className: "w-4 h-4" }), _jsx("span", { children: "Share" })] }) })] })), isScreenSharing && (_jsxs("div", { className: "absolute bottom-4 right-4 w-44 h-32 bg-[#0a0f1d] border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between p-2 z-20", children: [_jsxs("div", { className: "flex justify-between items-center z-10", children: [_jsx("span", { className: "text-xs font-bold text-slate-300 bg-black/60 px-2 py-0.5 rounded", children: "Host (You)" }), _jsx("div", { className: "flex items-center gap-1", children: isMicOn ? _jsx(Mic, { className: "w-3 h-3 text-teal-300" }) : _jsx(MicOff, { className: "w-3 h-3 text-danger-line" }) })] }), _jsx("div", { className: "absolute inset-0 flex items-center justify-center", children: _jsx("video", { ref: (el) => {
                                                        if (el && cameraStreamRef.current && el.srcObject !== cameraStreamRef.current) {
                                                            el.srcObject = cameraStreamRef.current;
                                                            el.play().catch(() => { });
                                                        }
                                                    }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" }) }), _jsx("div", { className: "z-10 text-xs text-slate-300 truncate text-center font-semibold bg-black/60 py-0.5 rounded", children: training.speaker })] })), isFullscreen && (_jsxs("div", { className: "absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-950/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/80 shadow-2xl", children: [_jsxs("button", { type: "button", onClick: handleToggleMic, className: `px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${isMicOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isMicOn ? 'Mute Microphone' : 'Unmute Microphone', children: [isMicOn ? _jsx(Mic, { className: "w-3.5 h-3.5 text-teal-300" }) : _jsx(MicOff, { className: "w-3.5 h-3.5 text-white" }), _jsx("span", { children: isMicOn ? 'Mute' : 'Unmuted' })] }), _jsxs("button", { type: "button", onClick: handleToggleCamera, className: `px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${isCamOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isCamOn ? 'Stop Video' : 'Start Video', children: [isCamOn ? _jsx(Video, { className: "w-3.5 h-3.5 text-[#5eead4]" }) : _jsx(VideoOff, { className: "w-3.5 h-3.5 text-white" }), _jsx("span", { children: isCamOn ? 'Video' : 'Start Video' })] }), _jsxs("button", { type: "button", onClick: handleToggleScreenShare, className: `px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow ${isScreenSharing ? 'bg-danger hover:bg-danger-hover text-white' : 'bg-brand hover:bg-brand-hover text-white'}`, title: isScreenSharing ? 'Stop Screen Share' : 'Start Screen Share', children: [_jsx(Monitor, { className: "w-3.5 h-3.5" }), _jsx("span", { children: isScreenSharing ? 'Stop Share' : 'Share' })] }), _jsx("div", { className: "h-4 w-px bg-slate-700 mx-1" }), _jsxs("button", { type: "button", onClick: toggleFullscreen, className: "px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow", title: "Minimise Full Screen (Esc)", children: [_jsx(Minimize2, { className: "w-3.5 h-3.5" }), _jsx("span", { children: "Minimise" })] })] }))] }), _jsxs("div", { className: "mt-2 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1e293b] bg-[#0f172a] px-2.5 py-2 sm:mt-3 sm:min-h-16 sm:px-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { type: "button", onClick: handleToggleMic, className: `px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition cursor-pointer ${isMicOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isMicOn ? 'Mute Microphone' : 'Unmute Microphone', children: [isMicOn ? _jsx(Mic, { className: "w-4 h-4 text-teal-300" }) : _jsx(MicOff, { className: "w-4 h-4 text-white" }), _jsx("span", { className: "hidden sm:inline", children: isMicOn ? 'Mute' : 'Unmuted' })] }), _jsxs("button", { type: "button", onClick: handleToggleCamera, className: `px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition cursor-pointer ${isCamOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isCamOn ? 'Stop Camera' : 'Start Camera', children: [isCamOn ? _jsx(Video, { className: "w-4 h-4 text-[#5eead4]" }) : _jsx(VideoOff, { className: "w-4 h-4 text-white" }), _jsx("span", { className: "hidden sm:inline", children: isCamOn ? 'Stop Video' : 'Start Video' })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { type: "button", onClick: handleToggleScreenShare, className: `px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition shadow cursor-pointer ${isScreenSharing
                                                    ? 'bg-brand hover:bg-brand-hover text-white'
                                                    : 'bg-brand hover:bg-brand-hover text-white'}`, children: [_jsx(Monitor, { className: "w-4 h-4" }), _jsx("span", { children: isScreenSharing ? 'Stop Screen Share' : 'Share' })] }), _jsx("button", { type: "button", onClick: toggleFullscreen, className: `px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${isFullscreen
                                                    ? 'bg-brand text-white font-bold'
                                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'}`, title: isFullscreen ? 'Minimise Presentation Screen (Esc)' : 'Maximise Presentation Screen', children: isFullscreen ? (_jsxs(_Fragment, { children: [_jsx(Minimize2, { className: "w-4 h-4 text-white" }), _jsx("span", { className: "hidden sm:inline", children: "Minimise" })] })) : (_jsxs(_Fragment, { children: [_jsx(Maximize2, { className: "w-4 h-4 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Full Screen" })] })) })] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsxs("button", { type: "button", onClick: () => setActiveSideTab('attendees'), className: `p-2 rounded-lg relative transition cursor-pointer ${activeSideTab === 'attendees' ? 'bg-brand text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`, title: "Attendees", children: [_jsx(Users, { className: "w-4 h-4" }), waitingAttendees.length > 0 && (_jsx("span", { className: "absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand text-white font-bold text-xs flex items-center justify-center", children: waitingAttendees.length }))] }), _jsxs("button", { type: "button", onClick: () => setActiveSideTab('chat'), className: `p-2 rounded-lg relative transition cursor-pointer ${activeSideTab === 'chat' ? 'bg-brand text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`, title: "Live Chat & Q&A", children: [_jsx(MessageSquare, { className: "w-4 h-4" }), chatMessages.length > 0 && (_jsx("span", { className: "absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#38bdf8] text-slate-950 font-bold text-xs flex items-center justify-center", children: chatMessages.length }))] })] })] })] }), _jsxs("aside", { className: "flex max-h-[38dvh] min-h-64 w-full shrink-0 flex-col justify-between overflow-hidden border-t border-[#1e293b] bg-[#0c1222] lg:max-h-none lg:min-h-0 lg:w-96 lg:border-l lg:border-t-0", children: [_jsxs("div", { className: "p-3 bg-[#0f172a] border-b border-[#1e293b] flex items-center gap-1", children: [_jsxs("button", { type: "button", onClick: () => setActiveSideTab('attendees'), className: `flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeSideTab === 'attendees'
                                            ? 'bg-brand text-white shadow-sm'
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'}`, children: [_jsx(Users, { className: "w-3.5 h-3.5" }), _jsxs("span", { children: ["Attendees (", admittedAttendees.length, ")"] }), waitingAttendees.length > 0 && (_jsx("span", { className: "px-1.5 py-0.2 bg-brand text-white rounded-full text-xs font-bold", children: waitingAttendees.length }))] }), _jsxs("button", { type: "button", onClick: () => setActiveSideTab('chat'), className: `flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeSideTab === 'chat'
                                            ? 'bg-brand text-white shadow-sm'
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'}`, children: [_jsx(MessageSquare, { className: "w-3.5 h-3.5" }), _jsx("span", { children: "Live Q&A" })] })] }), activeSideTab === 'attendees' && (_jsxs("div", { className: "flex-1 p-4 overflow-y-auto space-y-5", children: [_jsxs("div", { className: "space-y-2.5", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "w-2 h-2 rounded-full bg-teal-400 animate-pulse" }), _jsxs("h3", { className: "text-xs font-bold text-teal-300 uppercase tracking-wider", children: ["Waiting (", waitingAttendees.length, ")"] })] }), waitingAttendees.length > 0 && (_jsxs("button", { type: "button", onClick: handleAdmitAll, className: "text-xs font-bold text-[#5eead4] hover:underline cursor-pointer flex items-center gap-1", children: [_jsx(UserCheck, { className: "w-3.5 h-3.5" }), " Admit All"] }))] }), waitingAttendees.length === 0 ? (_jsx("div", { className: "p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-center text-xs text-slate-500", children: "No participants waiting in queue." })) : (_jsx("div", { className: "space-y-2", children: waitingAttendees.map((att) => (_jsxs("div", { className: "p-3 bg-[#131b2e] border border-teal-500/30 rounded-lg flex items-center justify-between gap-2 shadow-sm", children: [_jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [_jsx("div", { className: "w-8 h-8 rounded-full bg-teal-500/20 text-teal-300 font-bold text-xs flex items-center justify-center shrink-0", children: att.avatar || att.name.charAt(0) }), _jsxs("div", { className: "min-w-0", children: [_jsx("strong", { className: "text-xs font-bold text-white block truncate", children: att.name }), _jsxs("span", { className: "text-xs text-slate-400 block truncate", children: [att.businessName, " \u00B7 ", _jsx("span", { className: "text-slate-300 font-medium", children: att.sector })] })] })] }), _jsx("div", { className: "flex items-center gap-1.5 shrink-0", children: _jsxs("button", { type: "button", onClick: () => handleAdmitAttendee(att.id), className: "px-2.5 py-1 bg-brand hover:bg-brand-hover text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer", children: [_jsx(UserCheck, { className: "w-3 h-3" }), " Admit"] }) })] }, att.id))) }))] }), _jsxs("div", { className: "space-y-2.5 pt-2 border-t border-slate-800", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("h3", { className: "text-xs font-bold text-slate-300 uppercase tracking-wider", children: ["In Session (", admittedAttendees.length, ")"] }), _jsx("span", { className: "text-xs text-slate-500", children: "Live Active" })] }), _jsx("div", { className: "space-y-2", children: admittedAttendees.map((att) => (_jsxs("div", { className: `p-3 rounded-lg border transition flex items-center justify-between gap-2 ${att.handRaised
                                                        ? 'bg-teal-500/10 border-teal-500/40 shadow-sm'
                                                        : 'bg-[#111827] border-slate-800 hover:border-slate-700'}`, children: [_jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [_jsxs("div", { className: "w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center shrink-0 relative", children: [att.avatar || att.name.charAt(0), att.handRaised && (_jsx("span", { className: "absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand text-white flex items-center justify-center text-xs font-bold animate-bounce", children: _jsx(Hand, { className: "w-2.5 h-2.5 text-white" }) }))] }), _jsxs("div", { className: "min-w-0", children: [_jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("strong", { className: "text-xs font-bold text-white truncate", children: att.name }), att.handRaised && (_jsx("span", { className: "px-1.5 py-0.2 bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-bold rounded", children: "Hand Raised" }))] }), _jsxs("span", { className: "text-xs text-slate-400 block truncate", children: [att.businessName, " \u00B7 ", att.sector] })] })] }), _jsx("div", { className: "flex items-center gap-1 shrink-0", children: att.handRaised && (_jsx("button", { type: "button", onClick: () => toggleHandRaise(training.id, att.id), className: "px-2 py-1 bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-xs font-bold rounded border border-teal-500/30 transition cursor-pointer", title: "Lower", children: "Lower" })) })] }, att.id))) })] })] })), activeSideTab === 'chat' && (_jsxs("div", { className: "flex-1 flex flex-col justify-between overflow-hidden", children: [_jsx("div", { className: "flex-1 p-4 overflow-y-auto space-y-3", children: chatMessages.length === 0 ? (_jsxs("div", { className: "h-full flex flex-col items-center justify-center text-center p-6 text-slate-500", children: [_jsx(MessageSquare, { className: "w-8 h-8 mb-2 opacity-50" }), _jsx("p", { className: "text-xs", children: "No questions yet." }), _jsx("span", { className: "text-xs text-slate-600 mt-1", children: "Post an announcement or encourage attendees to ask questions." })] })) : (chatMessages.map((msg) => (_jsxs("div", { className: `p-3 rounded-lg text-xs space-y-1 ${msg.senderRole === 'host'
                                                ? 'bg-brand/20 border border-brand/40 text-slate-100 ml-4'
                                                : 'bg-[#131b2e] border border-[#1e293b] text-slate-200 mr-4'}`, children: [_jsxs("div", { className: "flex justify-between items-center text-xs", children: [_jsx("strong", { className: msg.senderRole === 'host' ? 'text-sky-400 font-bold' : 'text-slate-300 font-bold', children: msg.senderName }), _jsx("span", { className: "text-slate-500 font-mono", children: msg.timestamp })] }), _jsx("p", { className: "leading-relaxed", children: msg.text })] }, msg.id)))) }), _jsxs("form", { onSubmit: handleSendMessage, className: "p-3 bg-[#0f172a] border-t border-[#1e293b] flex gap-2", children: [_jsx("input", { type: "text", value: chatInput, onChange: (e) => setChatInput(e.target.value), placeholder: "Post announcement or reply to Q&A...", className: "flex-1 bg-[#131b2e] border border-[#233358] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#5eead4]" }), _jsx("button", { type: "submit", disabled: !chatInput.trim(), className: "px-3 py-2 bg-brand hover:bg-brand-hover disabled:opacity-40 text-white rounded-lg transition cursor-pointer shrink-0", children: _jsx(Send, { className: "w-4 h-4" }) })] })] })), _jsxs("div", { className: "p-3.5 bg-[#090d16] border-t border-[#1e293b] flex items-center justify-between text-xs text-slate-400", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx(ShieldCheck, { className: "w-4 h-4 text-teal-300" }), _jsx("span", { children: "Accredited Session" })] }), _jsx("span", { className: "font-mono text-slate-300", children: training.opportunityTitle || 'Elevata Academy' })] })] })] }), showEndConfirm && (_jsx("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4", children: _jsxs("div", { className: "bg-[#0f172a] border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-150", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-10 h-10 rounded-full bg-brand/20 text-sky-400 flex items-center justify-center shrink-0", children: _jsx(Award, { className: "w-6 h-6" }) }), _jsxs("div", { children: [_jsx("h3", { className: "text-base font-bold text-white", children: "End Session & Grant Certificates?" }), _jsx("p", { className: "text-xs text-slate-400 mt-0.5", children: "Conclude live training and certify all admitted SME participants." })] })] }), _jsxs("div", { className: "p-4 bg-[#141f38] border border-[#233358] rounded-xl space-y-2 text-xs text-slate-300", children: [_jsxs("div", { className: "flex justify-between", children: [_jsx("span", { children: "Total Admitted SMEs:" }), _jsxs("strong", { className: "text-white font-mono", children: [admittedAttendees.length, " Participants"] })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { children: "Readiness Score Bonus:" }), _jsx("strong", { className: "text-teal-300 font-mono", children: "+12% Points Each" })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { children: "Digital Credentials Issued:" }), _jsx("strong", { className: "text-sky-400 font-mono", children: "Accredited Certificate" })] })] }), _jsxs("div", { className: "flex justify-end gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: () => setShowEndConfirm(false), className: "px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer", children: "Cancel" }), _jsxs("button", { type: "button", onClick: handleEndSession, className: "px-5 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition shadow-md cursor-pointer flex items-center gap-1.5", children: [_jsx(Award, { className: "w-4 h-4" }), _jsx("span", { children: "Confirm & Issue Certificates" })] })] })] }) })), isEnded && (_jsx("div", { className: "fixed inset-0 z-50 bg-[#060911]/95 backdrop-blur-lg flex items-center justify-center p-4", children: _jsxs("div", { className: "bg-[#0f172a] border border-teal-500/40 rounded-2xl max-w-md w-full p-8 text-center space-y-6 shadow-2xl animate-in zoom-in-95 duration-200", children: [_jsx("div", { className: "w-16 h-16 rounded-full bg-brand/20 text-sky-400 mx-auto flex items-center justify-center shadow-lg", children: _jsx(Award, { className: "w-8 h-8" }) }), _jsxs("div", { className: "space-y-1.5", children: [_jsx("h2", { className: "text-xl font-bold text-white", children: "Training Successfully Delivered!" }), _jsxs("p", { className: "text-xs text-slate-300 leading-relaxed max-w-xs mx-auto", children: ["All ", _jsxs("strong", { className: "text-sky-400 font-bold", children: [admittedAttendees.length, " admitted SMEs"] }), " have been issued accredited certificates of completion with readiness points added."] })] }), _jsxs("div", { className: "p-4 bg-[#141f38] border border-slate-800 rounded-xl text-left text-xs space-y-2 font-mono", children: [_jsxs("div", { className: "flex justify-between text-slate-300", children: [_jsx("span", { children: "Session Duration:" }), _jsx("span", { className: "text-white font-bold", children: formatTime(sessionSeconds) })] }), _jsxs("div", { className: "flex justify-between text-slate-300", children: [_jsx("span", { children: "Certified Alumni:" }), _jsx("span", { className: "text-sky-400 font-bold", children: admittedAttendees.map(a => a.name).join(', ') || 'Attended SMEs' })] })] }), _jsx("button", { type: "button", onClick: onClose, className: "w-full py-3 bg-brand hover:bg-brand-hover text-white font-bold text-xs rounded-xl shadow-lg transition cursor-pointer", children: "Return to Opportunities Dashboard" })] }) }))] }));
}
