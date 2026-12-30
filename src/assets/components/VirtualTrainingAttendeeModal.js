import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { Video, VideoOff, Mic, MicOff, MessageSquare, FileText, Award, X, Send, Download, Radio, Clock, ShieldCheck, Check, Hand, Printer, Monitor, Maximize2, Minimize2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { Room, RoomEvent, Track } from 'livekit-client';
export default function VirtualTrainingAttendeeModal({ training, onClose, onCompleted }) {
    const { activeSme, trainings, joinTraining, requestJoinLiveTraining, admitAttendee, toggleHandRaise, sendTrainingMessage } = useApp();
    // Find latest training state from context
    const currentTraining = trainings.find(t => t.id === training.id) || training;
    const attendees = currentTraining.attendees || [];
    const myAttendeeRecord = attendees.find(a => a.id === activeSme.id);
    const isAdmitted = myAttendeeRecord?.status === 'admitted';
    const chatMessages = currentTraining.chatMessages || [];
    // Screen Sharing & Video Stream State
    const [remoteStream, setRemoteStream] = useState(null);
    const [liveSnapshot, setLiveSnapshot] = useState(null);
    const [liveCameraSnapshot, setLiveCameraSnapshot] = useState(null);
    const [isHostScreenSharing, setIsHostScreenSharing] = useState(false);
    const [isVideoReceivingFrames, setIsVideoReceivingFrames] = useState(false);
    const [localAttendeeStream, setLocalAttendeeStream] = useState(null);
    const remoteVideoRef = useRef(null);
    const peerConnectionRef = useRef(null);
    const broadcastChannelRef = useRef(null);
    const livekitRoomRef = useRef(null);
    const [isLivekitConnected, setIsLivekitConnected] = useState(false);
    const [remoteScreenTrack, setRemoteScreenTrack] = useState(null);
    const [remoteTrainerCameraTrack, setRemoteTrainerCameraTrack] = useState(null);
    const trainerVideoRef = useRef(null);
    const screenVideoRef = useRef(null);
    // Attendee Media States
    const [isMicOn, setIsMicOn] = useState(false);
    const [isCamOn, setIsCamOn] = useState(true);
    const [isHandRaised, setIsHandRaised] = useState(false);
    // Tabs & Layout
    const [activeTab, setActiveTab] = useState('chat');
    const [chatInput, setChatInput] = useState('');
    const [sessionSeconds, setSessionSeconds] = useState(0);
    const [progress, setProgress] = useState(0);
    const [showCertificate, setShowCertificate] = useState(false);
    const [attendeeViewMode, setAttendeeViewMode] = useState('speaker');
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
                console.warn('[Attendee Stage] Fullscreen error, falling back to in-app maximize:', e);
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
                console.warn('[Attendee Stage] Exit fullscreen error:', e);
            }
            setIsFullscreen(false);
        }
    };
    // Attendee local camera stream
    useEffect(() => {
        let active = true;
        if (isCamOn) {
            navigator.mediaDevices?.getUserMedia?.({ video: true, audio: false })
                .then(stream => {
                if (active)
                    setLocalAttendeeStream(stream);
                else
                    stream.getTracks().forEach(t => t.stop());
            })
                .catch(() => {
                // Camera permission not granted or device in use
            });
        }
        else {
            if (localAttendeeStream) {
                localAttendeeStream.getTracks().forEach(t => t.stop());
                setLocalAttendeeStream(null);
            }
        }
        return () => {
            active = false;
        };
    }, [isCamOn]);
    useEffect(() => {
        return () => {
            if (localAttendeeStream) {
                localAttendeeStream.getTracks().forEach(t => t.stop());
            }
        };
    }, [localAttendeeStream]);
    // Request to join on mount
    useEffect(() => {
        requestJoinLiveTraining(training.id, {
            id: activeSme.id,
            name: activeSme.ownerName,
            businessName: activeSme.name,
            sector: activeSme.sector,
            avatar: activeSme.ownerName.split(' ').map(n => n[0]).join('')
        });
    }, [training.id, activeSme.id]);
    const requestStreamFromHost = () => {
        try {
            broadcastChannelRef.current?.postMessage({
                type: 'ATTENDEE_REQUEST_STREAM',
                attendeeId: activeSme.id
            });
        }
        catch (e) { }
        apiRequest(`/trainings/${training.id}/signal`, {
            method: 'POST',
            body: JSON.stringify({
                from: activeSme.id,
                to: 'host',
                signal: { type: 'request_stream' }
            })
        }).catch(() => { });
    };
    // Request stream immediately whenever admitted
    useEffect(() => {
        if (isAdmitted) {
            requestStreamFromHost();
            const pollReq = setInterval(() => {
                if (!remoteStream && !liveSnapshot && !liveCameraSnapshot) {
                    requestStreamFromHost();
                }
            }, 3500);
            return () => clearInterval(pollReq);
        }
    }, [isAdmitted, training.id, activeSme.id, remoteStream, liveSnapshot, liveCameraSnapshot]);
    // Connect to LiveKit Cloud Room as SME Attendee
    useEffect(() => {
        let active = true;
        const connectLiveKit = async () => {
            try {
                console.log('[LiveKit Attendee] Fetching attendee token for:', activeSme.id);
                const res = await apiRequest(`/trainings/${training.id}/livekit-token`, {
                    method: 'POST',
                    body: JSON.stringify({
                        participantId: activeSme.id,
                        participantName: `${activeSme.ownerName} (${activeSme.name})`,
                        isHost: false
                    })
                });
                if (res?.data?.enabled === false) {
                    console.info('[LiveKit Attendee] Using secure WebRTC fallback.');
                    return;
                }
                if (!active || !res || !res.success || !res.data?.token) {
                    console.warn('[LiveKit Attendee] Could not fetch token:', res);
                    return;
                }
                const { token, url } = res.data;
                const room = new Room({
                    adaptiveStream: true,
                    dynacast: true
                });
                livekitRoomRef.current = room;
                room.on(RoomEvent.Connected, () => {
                    console.log('[LiveKit Attendee] Connected to LiveKit room:', room.name);
                    if (active)
                        setIsLivekitConnected(true);
                });
                room.on(RoomEvent.Disconnected, () => {
                    console.log('[LiveKit Attendee] Disconnected from LiveKit room');
                    if (active)
                        setIsLivekitConnected(false);
                });
                const handleIncomingTrack = (track, publication, participant) => {
                    console.log('[LiveKit Attendee] Incoming track:', track.kind, publication.source, track.source, publication.trackName, participant.identity);
                    const trackName = publication.trackName || track.name || '';
                    const isScreen = publication.source === Track.Source.ScreenShare ||
                        track.source === Track.Source.ScreenShare ||
                        trackName.toLowerCase().includes('screen');
                    if (isScreen) {
                        console.log('[LiveKit Attendee] >> ScreenShare track identified and activated <<');
                        setRemoteScreenTrack(track);
                        setIsHostScreenSharing(true);
                        setAttendeeViewMode('presentation');
                        if (screenVideoRef.current) {
                            track.attach(screenVideoRef.current);
                        }
                    }
                    else if (publication.source === Track.Source.Camera ||
                        track.source === Track.Source.Camera ||
                        track.kind === Track.Kind.Video) {
                        console.log('[LiveKit Attendee] >> Trainer camera track identified and activated <<');
                        setRemoteTrainerCameraTrack(track);
                        if (trainerVideoRef.current) {
                            track.attach(trainerVideoRef.current);
                        }
                    }
                    else if (track.kind === Track.Kind.Audio) {
                        console.log('[LiveKit Attendee] >> Audio track identified and attached <<');
                        const el = track.attach();
                        el.autoplay = true;
                        el.play().catch(() => { });
                    }
                };
                room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
                    console.log('[LiveKit Attendee] Track subscribed event:', track.kind, publication.source, participant.identity);
                    handleIncomingTrack(track, publication, participant);
                });
                room.on(RoomEvent.TrackPublished, (publication, participant) => {
                    console.log('[LiveKit Attendee] Track published event from', participant.identity, publication.source);
                    if (publication.track && publication.isSubscribed) {
                        handleIncomingTrack(publication.track, publication, participant);
                    }
                });
                room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
                    console.log('[LiveKit Attendee] Track unsubscribed:', publication.source);
                    track.detach();
                    const trackName = publication.trackName || track.name || '';
                    const isScreen = publication.source === Track.Source.ScreenShare ||
                        track.source === Track.Source.ScreenShare ||
                        trackName.toLowerCase().includes('screen');
                    if (isScreen) {
                        setRemoteScreenTrack(null);
                        setIsHostScreenSharing(false);
                        setAttendeeViewMode('speaker');
                    }
                    else if (publication.source === Track.Source.Camera || track.source === Track.Source.Camera || track.kind === Track.Kind.Video) {
                        setRemoteTrainerCameraTrack(null);
                    }
                });
                room.on(RoomEvent.TrackMuted, (publication) => {
                    if (publication.source === Track.Source.ScreenShare) {
                        setIsHostScreenSharing(false);
                    }
                });
                room.on(RoomEvent.TrackUnmuted, (publication) => {
                    if (publication.source === Track.Source.ScreenShare) {
                        setIsHostScreenSharing(true);
                        setAttendeeViewMode('presentation');
                    }
                });
                await room.connect(url, token);
                // Process any tracks already published/subscribed by participants
                room.remoteParticipants.forEach((participant) => {
                    participant.trackPublications.forEach((publication) => {
                        if (publication.isSubscribed && publication.track) {
                            handleIncomingTrack(publication.track, publication, participant);
                        }
                    });
                });
            }
            catch (err) {
                console.warn('[LiveKit Attendee] LiveKit room initialization error:', err);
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
    }, [training.id, activeSme.id]);
    // Synchronize LiveKit track attachments with DOM elements
    useEffect(() => {
        if (remoteScreenTrack && screenVideoRef.current) {
            remoteScreenTrack.attach(screenVideoRef.current);
        }
    }, [remoteScreenTrack, attendeeViewMode, isHostScreenSharing]);
    useEffect(() => {
        if (remoteTrainerCameraTrack && trainerVideoRef.current) {
            remoteTrainerCameraTrack.attach(trainerVideoRef.current);
        }
    }, [remoteTrainerCameraTrack, attendeeViewMode]);
    // Session timer and live progression
    useEffect(() => {
        const timer = setInterval(() => {
            setSessionSeconds(prev => prev + 1);
            setProgress(prev => {
                if (prev >= 100)
                    return 100;
                return prev + 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);
    // Sync hand raise state
    useEffect(() => {
        if (myAttendeeRecord) {
            setIsHandRaised(!!myAttendeeRecord.handRaised);
        }
    }, [myAttendeeRecord?.handRaised]);
    // Sync with currentTraining.liveState from AppContext (polled every 2.5s)
    useEffect(() => {
        const live = currentTraining.liveState;
        if (live) {
            if (live.isScreenSharing !== undefined) {
                setIsHostScreenSharing(!!live.isScreenSharing);
                if (live.isScreenSharing && attendeeViewMode === 'speaker') {
                    setAttendeeViewMode('presentation');
                }
            }
            if (live.screenSnapshot) {
                setLiveSnapshot(live.screenSnapshot);
            }
            if (live.cameraSnapshot) {
                setLiveCameraSnapshot(live.cameraSnapshot);
            }
        }
    }, [currentTraining.liveState]);
    // BroadcastChannel and WebRTC listener for instant live streaming
    useEffect(() => {
        let ch = null;
        try {
            ch = new BroadcastChannel(`elevata_training_live_${training.id}`);
            broadcastChannelRef.current = ch;
            ch.onmessage = async (e) => {
                const msg = e.data;
                if (!msg)
                    return;
                if (msg.type === 'SCREEN_SHARE_STARTED') {
                    console.log("[SME] SCREEN_SHARE_STARTED received");
                    setIsHostScreenSharing(true);
                    setAttendeeViewMode('presentation');
                    requestStreamFromHost();
                }
                else if (msg.type === 'SCREEN_SHARE_STOPPED') {
                    console.log("[SME] SCREEN_SHARE_STOPPED received, returning to presenter camera stream");
                    setIsHostScreenSharing(false);
                    setLiveSnapshot(null);
                    setAttendeeViewMode('speaker');
                }
                else if (msg.type === 'SCREEN_FRAME' && msg.frame) {
                    setLiveSnapshot(msg.frame);
                    setIsHostScreenSharing(true);
                }
                else if (msg.type === 'CAMERA_FRAME' && msg.frame) {
                    setLiveCameraSnapshot(msg.frame);
                }
                else if (msg.type === 'OFFER' && (msg.to === activeSme.id || msg.to === 'all')) {
                    console.log("[SME] WebRTC offer received via BroadcastChannel");
                    handleWebRTCOffer(msg.offer);
                }
                else if (msg.type === 'ICE_CANDIDATE' && msg.to === activeSme.id && msg.candidate) {
                    console.log("[SME] ICE candidates exchanged from host");
                    if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
                        try {
                            await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
                        }
                        catch (e) {
                            console.warn("[SME] ICE candidate add error:", e);
                        }
                    }
                }
            };
            // Request stream on mount
            requestStreamFromHost();
        }
        catch (err) { }
        // Polling WebRTC signals for cross-device
        const signalPoll = setInterval(async () => {
            try {
                const res = await apiRequest(`/trainings/${training.id}/signal?peerId=${activeSme.id}`);
                if (res && res.success && Array.isArray(res.data)) {
                    for (const item of res.data) {
                        if (item.signal?.type === 'offer') {
                            console.log("[SME] WebRTC offer received via API polling");
                            handleWebRTCOffer(item.signal.offer);
                        }
                        else if (item.signal?.type === 'candidate' && item.signal.candidate) {
                            console.log("[SME] ICE candidates exchanged via API polling");
                            if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
                                try {
                                    await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(item.signal.candidate));
                                }
                                catch (e) {
                                    console.warn("[SME] ICE candidate add error:", e);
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
            clearInterval(signalPoll);
            if (peerConnectionRef.current) {
                peerConnectionRef.current.close();
                peerConnectionRef.current = null;
            }
        };
    }, [training.id, activeSme.id]);
    const handleWebRTCOffer = async (offer) => {
        try {
            let pc = peerConnectionRef.current;
            const isNew = !pc || pc.connectionState === 'closed' || pc.connectionState === 'failed';
            if (isNew) {
                if (pc) {
                    try {
                        pc.close();
                    }
                    catch (e) { }
                }
                pc = new RTCPeerConnection({
                    iceServers: [
                        { urls: 'stun:stun.l.google.com:19302' },
                        { urls: 'stun:stun1.l.google.com:19302' }
                    ]
                });
                peerConnectionRef.current = pc;
                pc.onconnectionstatechange = () => {
                    console.log("[SME] connection state:", pc.connectionState);
                };
                pc.oniceconnectionstatechange = () => {
                    console.log("[SME] ICE connection state:", pc.iceConnectionState);
                };
                pc.ontrack = (event) => {
                    console.log("[SME] remote track received:", event.track.id, event.track.kind);
                    const stream = (event.streams && event.streams[0]) ? event.streams[0] : new MediaStream([event.track]);
                    setRemoteStream(stream);
                    setIsVideoReceivingFrames(true);
                    if (remoteVideoRef.current) {
                        remoteVideoRef.current.srcObject = stream;
                        remoteVideoRef.current.play().catch(e => console.warn("[SME] video play error:", e));
                    }
                    event.track.onunmute = () => {
                        console.log("[SME] remote track unmuted:", event.track.id);
                        setIsVideoReceivingFrames(true);
                        if (remoteVideoRef.current) {
                            remoteVideoRef.current.srcObject = stream;
                            remoteVideoRef.current.play().catch(() => { });
                        }
                    };
                };
                pc.onicecandidate = (event) => {
                    if (event.candidate) {
                        console.log("[SME] ICE candidate generated:", event.candidate.candidate);
                        const serializedCandidate = event.candidate.toJSON();
                        broadcastChannelRef.current?.postMessage({
                            type: 'ICE_CANDIDATE',
                            from: activeSme.id,
                            to: 'host',
                            candidate: serializedCandidate
                        });
                        apiRequest(`/trainings/${training.id}/signal`, {
                            method: 'POST',
                            body: JSON.stringify({
                                from: activeSme.id,
                                to: 'host',
                                signal: { type: 'candidate', candidate: serializedCandidate }
                            })
                        }).catch(() => { });
                    }
                };
            }
            if (!pc)
                return;
            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            const serializedAnswer = { type: answer.type, sdp: answer.sdp };
            broadcastChannelRef.current?.postMessage({
                type: 'ANSWER',
                from: activeSme.id,
                to: 'host',
                answer: serializedAnswer
            });
            await apiRequest(`/trainings/${training.id}/signal`, {
                method: 'POST',
                body: JSON.stringify({
                    from: activeSme.id,
                    to: 'host',
                    signal: { type: 'answer', answer: serializedAnswer }
                })
            });
        }
        catch (err) {
            console.warn('[SME] Error handling WebRTC offer:', err);
        }
    };
    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
            remoteVideoRef.current.play().catch(() => { });
        }
    }, [remoteStream, isHostScreenSharing, attendeeViewMode]);
    const handleToggleHand = () => {
        toggleHandRaise(training.id, activeSme.id);
        setIsHandRaised(!isHandRaised);
    };
    const handleSendChat = (e) => {
        e.preventDefault();
        if (!chatInput.trim())
            return;
        sendTrainingMessage(training.id, {
            senderName: `${activeSme.ownerName} (${activeSme.name})`,
            senderRole: 'attendee',
            avatar: activeSme.ownerName.split(' ').map(n => n[0]).join(''),
            text: chatInput.trim()
        });
        setChatInput('');
    };
    const handleClaimCertificate = () => {
        joinTraining(training.id);
        setShowCertificate(true);
        if (onCompleted) {
            onCompleted();
        }
    };
    const formatTime = (secs) => {
        const mins = Math.floor(secs / 60);
        const s = secs % 60;
        return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };
    const handleToggleAttendeeMic = async () => {
        const nextState = !isMicOn;
        setIsMicOn(nextState);
        if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
            try {
                await livekitRoomRef.current.localParticipant.setMicrophoneEnabled(nextState);
            }
            catch (e) {
                console.warn('[LiveKit Attendee] Mic toggle error:', e);
            }
        }
    };
    const handleToggleAttendeeCam = async () => {
        const nextState = !isCamOn;
        setIsCamOn(nextState);
        if (livekitRoomRef.current && livekitRoomRef.current.state === 'connected') {
            try {
                await livekitRoomRef.current.localParticipant.setCameraEnabled(nextState);
            }
            catch (e) {
                console.warn('[LiveKit Attendee] Cam toggle error:', e);
            }
        }
    };
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex min-h-0 flex-col overflow-hidden bg-[#090d16] font-sans text-white", children: [_jsxs("header", { className: "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] bg-[#0f172a] px-3 py-2 select-none sm:px-6", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "flex items-center gap-2 px-2.5 py-1 bg-brand/10 border border-brand/30 rounded-full", children: [_jsx("span", { className: "w-2 h-2 rounded-full bg-[#38bdf8] animate-pulse" }), _jsxs("span", { className: "text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1 font-mono", children: [_jsx(Radio, { className: "w-3 h-3 text-sky-400" }), " VIRTUAL ACADEMY"] })] }), _jsx("div", { className: "h-4 w-px bg-slate-700 hidden sm:block" }), _jsxs("div", { children: [_jsx("h2", { className: "text-xs sm:text-sm font-bold text-slate-100 truncate max-w-[200px] sm:max-w-md", children: training.title }), _jsxs("p", { className: "text-xs text-slate-400 hidden sm:block", children: ["Trainer: ", _jsx("span", { className: "text-slate-200 font-semibold", children: training.speaker }), " \u00B7 ", training.speakerOrg || 'Elevata Partner Academy'] })] })] }), _jsx("div", { className: "hidden sm:flex items-center gap-3 text-xs", children: _jsxs("div", { className: "flex items-center gap-1.5 px-3 py-1 bg-[#1e293b] rounded-full border border-slate-700 text-slate-300 font-mono", children: [_jsx(Clock, { className: "w-3.5 h-3.5 text-slate-400" }), _jsx("span", { children: formatTime(sessionSeconds) })] }) }), _jsxs("div", { className: "flex items-center gap-2", children: [progress >= 30 && !showCertificate && (_jsxs("button", { type: "button", onClick: handleClaimCertificate, className: "px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer animate-pulse", children: [_jsx(Award, { className: "w-3.5 h-3.5" }), _jsx("span", { className: "hidden sm:inline", children: "Claim Certificate" })] })), _jsxs("button", { type: "button", onClick: onClose, className: "px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1", children: [_jsx("span", { children: "Leave" }), _jsx(X, { className: "w-4 h-4 ml-0.5" })] })] })] }), _jsxs("div", { className: "relative flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden", children: [_jsxs("main", { className: "flex min-h-[min(70dvh,44rem)] flex-1 flex-col justify-between overflow-hidden bg-[#060911] p-2.5 relative sm:p-4 lg:min-h-0", children: [_jsx("div", { ref: stageContainerRef, className: `${isFullscreen
                                    ? 'fixed inset-0 z-[100] flex h-screen w-screen flex-col overflow-hidden bg-black'
                                    : 'relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#1e293b] bg-[#0d1322] shadow-2xl'}`, children: !isAdmitted ? (_jsxs("div", { className: "w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#0e1628] to-[#070b14] space-y-6", children: [_jsxs("div", { className: "w-20 h-20 rounded-full bg-teal-500/10 border-2 border-teal-500/30 flex items-center justify-center relative", children: [_jsx(Clock, { className: "w-10 h-10 text-teal-300 animate-spin", style: { animationDuration: '6s' } }), _jsx("span", { className: "absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal-400 animate-ping" })] }), _jsxs("div", { className: "space-y-2 max-w-md", children: [_jsx("h2", { className: "text-xl sm:text-2xl font-bold text-white", children: "Waiting" }), _jsx("p", { className: "text-xs sm:text-sm text-slate-300 leading-relaxed", children: "Waiting for host to admit you." })] }), _jsxs("div", { className: "p-4 bg-[#131d33] border border-[#1f2e50] rounded-xl max-w-sm w-full text-left flex items-center gap-3", children: [_jsx("div", { className: "w-10 h-10 rounded-full bg-brand text-white font-bold flex items-center justify-center text-sm", children: activeSme.ownerName.split(' ').map(n => n[0]).join('') }), _jsxs("div", { children: [_jsx("strong", { className: "text-xs font-bold text-white block", children: activeSme.name }), _jsxs("span", { className: "text-xs text-slate-400 block", children: [activeSme.ownerName, " \u00B7 ", activeSme.sector] })] })] }), _jsxs("div", { className: "pt-2", children: [_jsx("p", { className: "text-xs text-slate-500 mb-2", children: "Test" }), _jsx("button", { type: "button", onClick: () => {
                                                        // Instantly admit self in context for testing and interactive demo
                                                        admitAttendee(training.id, activeSme.id);
                                                    }, className: "px-4 py-2 bg-slate-800 hover:bg-slate-700 text-[#5eead4] border border-slate-700 rounded-lg text-xs font-bold transition cursor-pointer", children: "Enter" })] })] })) : (
                                /* STATE 2: ADMITTED LIVE CLASSROOM VIEWPORT */
                                _jsxs("div", { className: "w-full h-full bg-[#060911] flex flex-col justify-between relative overflow-hidden", children: [_jsx("div", { className: "flex-1 w-full h-full relative flex items-center justify-center overflow-hidden bg-slate-950", children: attendeeViewMode === 'speaker' ? (
                                            /* VIEW MODE A: FULL STAGE TRAINER CAMERA BROADCAST */
                                            _jsx("div", { className: "w-full h-full relative flex items-center justify-center bg-slate-950", children: remoteTrainerCameraTrack ? (_jsx("video", { ref: (el) => {
                                                        if (el && remoteTrainerCameraTrack) {
                                                            remoteTrainerCameraTrack.attach(el);
                                                        }
                                                    }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" })) : liveCameraSnapshot ? (_jsx("img", { src: liveCameraSnapshot, alt: "Trainer Live Camera Feed", className: "w-full h-full object-cover" })) : remoteStream ? (_jsx("video", { ref: (el) => {
                                                        remoteVideoRef.current = el;
                                                        if (el && el.srcObject !== remoteStream) {
                                                            el.srcObject = remoteStream;
                                                            el.play().catch(() => { });
                                                        }
                                                    }, autoPlay: true, playsInline: true, muted: true, onPlaying: () => setIsVideoReceivingFrames(true), onLoadedMetadata: (e) => {
                                                        if (e.currentTarget.videoWidth > 0)
                                                            setIsVideoReceivingFrames(true);
                                                    }, className: "w-full h-full object-cover" })) : (
                                                /* Ultra-clean animated studio presenter stage */
                                                _jsxs("div", { className: "w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#0e1628] via-[#090d18] to-[#04060c] space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx("div", { className: "w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-brand to-[#1f85be] border-4 border-[#38bdf8] flex items-center justify-center shadow-2xl shadow-md/20", children: _jsx("span", { className: "text-3xl font-bold text-white tracking-wider", children: training.speaker?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'TR' }) }), _jsx("span", { className: "absolute bottom-1 right-1 w-6 h-6 rounded-full bg-brand border-2 border-slate-900 flex items-center justify-center shadow", children: _jsx(Mic, { className: "w-3.5 h-3.5 text-white" }) })] }), _jsxs("div", { className: "space-y-1 max-w-md", children: [_jsxs("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand/15 border border-brand/30 text-sky-400 text-xs font-bold font-mono uppercase tracking-wider", children: [_jsx("span", { className: "w-2 h-2 rounded-full bg-[#38bdf8] animate-pulse" }), "Presenter Live Audio & Video"] }), _jsx("h3", { className: "text-lg sm:text-xl font-bold text-white", children: training.speaker }), _jsxs("p", { className: "text-xs text-slate-400", children: [training.speakerRole || 'Lead Credit Instructor', " \u00B7 ", training.speakerOrg || 'Elevata Partner Academy'] })] })] })) })) : (
                                            /* VIEW MODE B: LIVE SCREEN SHARE VIEWPORT */
                                            _jsx("div", { className: "w-full h-full relative flex items-center justify-center bg-slate-950", children: remoteScreenTrack ? (_jsx("video", { ref: (el) => {
                                                        screenVideoRef.current = el;
                                                        if (el && remoteScreenTrack) {
                                                            remoteScreenTrack.attach(el);
                                                        }
                                                    }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-contain" })) : remoteStream ? (_jsxs("div", { className: "w-full h-full relative flex items-center justify-center", children: [_jsx("video", { ref: (el) => {
                                                                remoteVideoRef.current = el;
                                                                if (el && el.srcObject !== remoteStream) {
                                                                    el.srcObject = remoteStream;
                                                                    el.play().catch(() => { });
                                                                }
                                                            }, autoPlay: true, playsInline: true, muted: true, onPlaying: () => setIsVideoReceivingFrames(true), onLoadedMetadata: (e) => {
                                                                if (e.currentTarget.videoWidth > 0)
                                                                    setIsVideoReceivingFrames(true);
                                                            }, className: "w-full h-full object-contain" }), liveSnapshot && !isVideoReceivingFrames && (_jsx("img", { src: liveSnapshot, alt: "Host Live Screen Share", className: "absolute inset-0 w-full h-full object-contain select-none" }))] })) : liveSnapshot ? (_jsx("img", { src: liveSnapshot, alt: "Host Live Screen Share", className: "w-full h-full object-contain select-none" })) : (_jsxs("div", { className: "flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#0e1628] to-[#04060c] p-6 text-center", children: [_jsx(Monitor, { className: "h-10 w-10 text-slate-600" }), _jsxs("div", { children: [_jsx("h3", { className: "text-sm font-bold text-white", children: "Waiting for screen share" }), _jsx("p", { className: "mt-1 text-xs text-slate-400", children: "The trainer will share content here when ready." })] })] })) })) }), _jsxs("div", { className: "absolute top-3 left-3 right-3 flex justify-between items-center z-10 pointer-events-none", children: [_jsx("div", { className: "flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/80 shadow-lg pointer-events-auto", children: isHostScreenSharing ? (_jsxs(_Fragment, { children: [_jsx("span", { className: "w-2.5 h-2.5 rounded-full bg-teal-500 animate-ping" }), _jsxs("span", { className: "text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider", children: [_jsx(Radio, { className: "w-3.5 h-3.5 text-teal-300" }), " Live Screen Share"] }), _jsx("span", { className: "text-slate-600", children: "|" }), _jsxs("span", { className: "text-xs text-[#5eead4] font-medium truncate max-w-[180px] sm:max-w-xs", children: [training.speaker, " is presenting"] })] })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: "w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse" }), _jsxs("span", { className: "text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider", children: [_jsx(Radio, { className: "w-3.5 h-3.5 text-teal-300" }), " Live"] }), _jsx("span", { className: "text-slate-600", children: "|" }), _jsxs("span", { className: "text-xs text-[#5eead4] font-medium truncate max-w-[180px] sm:max-w-xs", children: [training.speaker, " is speaking"] })] })) }), _jsxs("div", { className: "flex items-center gap-2 pointer-events-auto", children: [_jsxs("div", { className: "flex items-center bg-slate-900/90 backdrop-blur-md border border-slate-700 p-0.5 rounded-lg shadow-lg", children: [_jsxs("button", { type: "button", onClick: () => setAttendeeViewMode('presentation'), className: `px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 cursor-pointer ${attendeeViewMode === 'presentation'
                                                                        ? 'bg-brand text-white'
                                                                        : 'text-slate-400 hover:text-white'}`, title: "Presentation / Screen View", children: [_jsx(Monitor, { className: "w-3.5 h-3.5" }), _jsx("span", { className: "hidden sm:inline", children: "Screen" })] }), _jsxs("button", { type: "button", onClick: () => setAttendeeViewMode('speaker'), className: `px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 cursor-pointer ${attendeeViewMode === 'speaker'
                                                                        ? 'bg-brand text-white'
                                                                        : 'text-slate-400 hover:text-white'}`, title: "Trainer Camera Full Stage", children: [_jsx(Video, { className: "w-3.5 h-3.5" }), _jsx("span", { className: "hidden sm:inline", children: "Trainer Camera" })] })] }), _jsx("span", { className: "px-2.5 py-1 bg-teal-950/80 border border-teal-500/40 text-teal-300 text-xs font-bold rounded-md uppercase tracking-wider shadow hidden sm:inline-block", children: isLivekitConnected ? 'LiveKit Cloud SFU' : remoteStream ? 'WebRTC HD P2P' : 'Live Snapshot HD' }), _jsx("button", { type: "button", onClick: toggleFullscreen, className: "px-2.5 py-1 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg", title: isFullscreen ? 'Minimise Full Screen (Esc)' : 'Maximise Full Screen', children: isFullscreen ? (_jsxs(_Fragment, { children: [_jsx(Minimize2, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Minimise" })] })) : (_jsxs(_Fragment, { children: [_jsx(Maximize2, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Full Screen" })] })) })] })] }), _jsxs("div", { className: "p-3 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent flex justify-between items-center text-xs text-slate-400 z-10", children: [_jsxs("span", { className: "flex items-center gap-1.5 text-xs", children: [_jsx(ShieldCheck, { className: "w-3.5 h-3.5 text-teal-300" }), " Elevata Encrypted Stream"] }), _jsx("span", { className: "text-xs text-slate-400", children: "Live Session \u00B7 Synced with Trainer" })] }), _jsxs("div", { className: "absolute bottom-4 right-4 flex flex-col gap-2 z-20", children: [_jsxs("div", { className: "w-40 sm:w-44 h-28 sm:h-32 bg-[#0a0f1d] border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl p-2 flex flex-col justify-between relative group", children: [_jsxs("div", { className: "flex justify-between items-center z-10", children: [_jsxs("span", { className: "text-xs font-bold text-slate-200 bg-black/70 px-1.5 py-0.5 rounded flex items-center gap-1", children: [_jsx(Radio, { className: "w-2.5 h-2.5 text-teal-300 animate-pulse" }), " Trainer"] }), _jsx("button", { type: "button", onClick: () => setAttendeeViewMode(attendeeViewMode === 'speaker' ? 'presentation' : 'speaker'), title: "Swap to full stage", className: "p-1 bg-black/60 hover:bg-slate-700 text-slate-300 hover:text-white rounded transition cursor-pointer", children: _jsx(Maximize2, { className: "w-3 h-3" }) })] }), _jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-slate-900", children: remoteTrainerCameraTrack ? (_jsx("video", { ref: (el) => {
                                                                    trainerVideoRef.current = el;
                                                                    if (el && remoteTrainerCameraTrack) {
                                                                        remoteTrainerCameraTrack.attach(el);
                                                                    }
                                                                }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" })) : liveCameraSnapshot ? (_jsx("img", { src: liveCameraSnapshot, alt: "Trainer Live Camera", className: "w-full h-full object-cover" })) : remoteStream ? (_jsx("video", { ref: (el) => {
                                                                    if (el && el.srcObject !== remoteStream) {
                                                                        el.srcObject = remoteStream;
                                                                        el.play().catch(() => { });
                                                                    }
                                                                }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" })) : (_jsxs("div", { className: "flex flex-col items-center", children: [_jsx("div", { className: "w-10 h-10 rounded-full bg-brand flex items-center justify-center text-sm font-bold text-white shadow-lg", children: training.speaker?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'TR' }), _jsx("span", { className: "text-xs text-sky-400 mt-1 font-semibold", children: "Live Camera" })] })) }), _jsxs("div", { className: "z-10 bg-slate-950/80 backdrop-blur-sm px-2 py-0.5 rounded text-xs text-slate-200 truncate font-semibold flex items-center justify-between", children: [_jsx("span", { className: "truncate", children: training.speaker }), _jsx(Mic, { className: "w-3 h-3 text-sky-400 shrink-0 ml-1" })] })] }), _jsxs("div", { className: "w-40 sm:w-44 h-24 sm:h-28 bg-[#0d1424] border border-slate-700 rounded-xl overflow-hidden shadow-xl p-2 flex flex-col justify-between relative", children: [_jsxs("div", { className: "flex justify-between items-center z-10", children: [_jsxs("span", { className: "text-xs font-bold text-slate-300 bg-black/70 px-1.5 py-0.5 rounded truncate max-w-[110px]", children: ["You (", activeSme.name, ")"] }), isMicOn ? _jsx(Mic, { className: "w-2.5 h-2.5 text-sky-400" }) : _jsx(MicOff, { className: "w-2.5 h-2.5 text-danger-line" })] }), _jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-slate-900", children: isCamOn && localAttendeeStream ? (_jsx("video", { ref: (el) => {
                                                                    if (el && el.srcObject !== localAttendeeStream) {
                                                                        el.srcObject = localAttendeeStream;
                                                                        el.play().catch(() => { });
                                                                    }
                                                                }, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover scale-x-[-1]" })) : isCamOn ? (_jsxs("div", { className: "text-center", children: [_jsx("div", { className: "w-8 h-8 rounded-full bg-brand/80 mx-auto flex items-center justify-center text-xs font-bold text-white shadow", children: activeSme.ownerName?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'ME' }), _jsx("span", { className: "text-xs text-sky-400 mt-1 block font-medium", children: "Camera Active" })] })) : (_jsx("div", { className: "text-xs text-slate-500 font-medium", children: "Camera Muted" })) }), _jsx("div", { className: "z-10 bg-slate-950/80 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs text-slate-300 truncate", children: activeSme.ownerName })] })] }), isFullscreen && (_jsxs("div", { className: "absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-950/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/80 shadow-2xl", children: [_jsxs("button", { type: "button", onClick: handleToggleAttendeeMic, className: `px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isMicOn ? 'bg-brand text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`, title: isMicOn ? 'Mute Microphone' : 'Unmute Microphone', children: [isMicOn ? _jsx(Mic, { className: "w-3.5 h-3.5" }) : _jsx(MicOff, { className: "w-3.5 h-3.5 text-slate-400" }), _jsx("span", { children: isMicOn ? 'Mute' : 'Unmute' })] }), _jsxs("button", { type: "button", onClick: handleToggleAttendeeCam, className: `px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isCamOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isCamOn ? 'Stop Camera' : 'Start Camera', children: [isCamOn ? _jsx(Video, { className: "w-3.5 h-3.5 text-sky-400" }) : _jsx(VideoOff, { className: "w-3.5 h-3.5 text-white" }), _jsx("span", { children: isCamOn ? 'Camera' : 'Start Video' })] }), _jsxs("button", { type: "button", onClick: handleToggleHand, className: `px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isHandRaised ? 'bg-brand text-white font-bold' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}`, title: isHandRaised ? 'Lower Hand' : 'Raise Hand', children: [_jsx(Hand, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { children: isHandRaised ? 'Hand Raised' : 'Raise Hand' })] }), _jsx("div", { className: "h-4 w-px bg-slate-700 mx-1" }), _jsxs("button", { type: "button", onClick: toggleFullscreen, className: "px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow", title: "Minimise Full Screen (Esc)", children: [_jsx(Minimize2, { className: "w-3.5 h-3.5" }), _jsx("span", { children: "Minimise" })] })] }))] })) }), _jsxs("div", { className: "mt-2 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1e293b] bg-[#0f172a] px-2.5 py-2 sm:mt-3 sm:min-h-16 sm:px-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { type: "button", onClick: handleToggleAttendeeMic, className: `px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isMicOn ? 'bg-brand text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`, title: isMicOn ? 'Mute Microphone' : 'Unmute Microphone', children: [isMicOn ? _jsx(Mic, { className: "w-3.5 h-3.5" }) : _jsx(MicOff, { className: "w-3.5 h-3.5 text-slate-400" }), _jsx("span", { className: "hidden sm:inline", children: isMicOn ? 'Mute' : 'Unmute' })] }), _jsxs("button", { type: "button", onClick: handleToggleAttendeeCam, className: `px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isCamOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-danger text-white'}`, title: isCamOn ? 'Stop Camera' : 'Start Camera', children: [isCamOn ? _jsx(Video, { className: "w-3.5 h-3.5 text-sky-400" }) : _jsx(VideoOff, { className: "w-3.5 h-3.5 text-white" }), _jsx("span", { className: "hidden sm:inline", children: isCamOn ? 'Camera' : 'Start Video' })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { type: "button", onClick: handleToggleHand, className: `px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm cursor-pointer ${isHandRaised
                                                    ? 'bg-brand hover:bg-brand-hover text-white font-bold'
                                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'}`, children: [_jsx(Hand, { className: `w-3.5 h-3.5 ${isHandRaised ? 'text-white' : 'text-sky-400'}` }), _jsx("span", { children: isHandRaised ? 'Hand Raised' : 'Hand' })] }), _jsx("button", { type: "button", onClick: toggleFullscreen, className: `px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${isFullscreen
                                                    ? 'bg-brand text-white font-bold'
                                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'}`, title: isFullscreen ? 'Minimise Presentation Screen (Esc)' : 'Maximise Presentation Screen', children: isFullscreen ? (_jsxs(_Fragment, { children: [_jsx(Minimize2, { className: "w-3.5 h-3.5 text-white" }), _jsx("span", { className: "hidden sm:inline", children: "Minimise" })] })) : (_jsxs(_Fragment, { children: [_jsx(Maximize2, { className: "w-3.5 h-3.5 text-sky-400" }), _jsx("span", { className: "hidden sm:inline", children: "Full Screen" })] })) })] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsxs("button", { type: "button", onClick: () => setActiveTab('chat'), className: `px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${activeTab === 'chat' ? 'bg-brand text-white font-bold' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`, children: [_jsx(MessageSquare, { className: "w-3.5 h-3.5" }), _jsx("span", { className: "hidden sm:inline", children: "Q&A" })] }), _jsxs("button", { type: "button", onClick: () => setActiveTab('materials'), className: `px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${activeTab === 'materials' ? 'bg-brand text-white font-bold' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`, children: [_jsx(FileText, { className: "w-3.5 h-3.5" }), _jsx("span", { className: "hidden sm:inline", children: "Materials" })] })] })] })] }), _jsxs("aside", { className: "flex max-h-[38dvh] min-h-64 w-full shrink-0 flex-col justify-between overflow-hidden border-t border-[#1e293b] bg-[#0c1222] lg:max-h-none lg:min-h-0 lg:w-96 lg:border-l lg:border-t-0", children: [_jsxs("div", { className: "p-3 bg-[#0f172a] border-b border-[#1e293b] flex items-center gap-1", children: [_jsxs("button", { type: "button", onClick: () => setActiveTab('chat'), className: `flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'chat'
                                            ? 'bg-brand text-white'
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'}`, children: [_jsx(MessageSquare, { className: "w-3.5 h-3.5" }), _jsx("span", { children: "Live Q&A Chat" })] }), _jsxs("button", { type: "button", onClick: () => setActiveTab('materials'), className: `flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'materials'
                                            ? 'bg-brand text-white'
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'}`, children: [_jsx(FileText, { className: "w-3.5 h-3.5" }), _jsx("span", { children: "Handouts & Files" })] })] }), activeTab === 'chat' && (_jsxs("div", { className: "flex-1 flex flex-col justify-between overflow-hidden", children: [_jsx("div", { className: "flex-1 p-4 overflow-y-auto space-y-3", children: chatMessages.length === 0 ? (_jsxs("div", { className: "h-full flex flex-col items-center justify-center text-center p-6 text-slate-500", children: [_jsx(MessageSquare, { className: "w-8 h-8 mb-2 opacity-50" }), _jsx("p", { className: "text-xs", children: "No questions yet." }), _jsx("span", { className: "text-xs text-slate-600 mt-1", children: "Type your question below to ask the trainer." })] })) : (chatMessages.map((msg) => (_jsxs("div", { className: `p-3 rounded-lg text-xs space-y-1 ${msg.senderRole === 'host'
                                                ? 'bg-brand/20 border border-brand/40 text-slate-100 mr-4'
                                                : 'bg-[#131b2e] border border-[#1e293b] text-slate-200 ml-4'}`, children: [_jsxs("div", { className: "flex justify-between items-center text-xs", children: [_jsx("strong", { className: msg.senderRole === 'host' ? 'text-sky-400 font-bold' : 'text-slate-300 font-bold', children: msg.senderName }), _jsx("span", { className: "text-slate-500 font-mono", children: msg.timestamp })] }), _jsx("p", { className: "leading-relaxed", children: msg.text })] }, msg.id)))) }), _jsxs("form", { onSubmit: handleSendChat, className: "p-3 bg-[#0f172a] border-t border-[#1e293b] flex gap-2", children: [_jsx("input", { type: "text", value: chatInput, onChange: (e) => setChatInput(e.target.value), placeholder: "Ask a question to the trainer...", className: "flex-1 bg-[#131b2e] border border-[#233358] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#38bdf8]" }), _jsx("button", { type: "submit", disabled: !chatInput.trim(), className: "px-3 py-2 bg-brand hover:bg-brand-hover disabled:opacity-40 text-white rounded-lg transition cursor-pointer shrink-0", children: _jsx(Send, { className: "w-4 h-4" }) })] })] })), activeTab === 'materials' && (_jsxs("div", { className: "flex-1 p-4 overflow-y-auto space-y-4", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("h4", { className: "text-xs font-bold text-slate-300 uppercase tracking-wider", children: "Session Handouts & Guides" }), _jsx("p", { className: "text-xs text-slate-400", children: "Download materials provided for this program." })] }), _jsx("div", { className: "space-y-2", children: (training.materials || [
                                            { title: 'SME Tax Clearance Checklist.pdf', size: '1.2 MB' },
                                            { title: 'Credit Readiness Evaluation Sheet.xlsx', size: '850 KB' }
                                        ]).map((mat, i) => (_jsxs("div", { className: "p-3 bg-[#111827] border border-slate-800 rounded-xl flex items-center justify-between gap-3", children: [_jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [_jsx(FileText, { className: "w-4 h-4 text-[#5eead4] shrink-0" }), _jsxs("div", { className: "min-w-0", children: [_jsx("strong", { className: "text-xs font-bold text-white block truncate", children: mat.title }), _jsx("span", { className: "text-xs text-slate-400", children: mat.size })] })] }), _jsx("button", { type: "button", onClick: () => alert(`Downloading ${mat.title}...`), className: "p-1.5 bg-slate-800 hover:bg-slate-700 text-[#5eead4] rounded-lg transition cursor-pointer", title: "Download File", children: _jsx(Download, { className: "w-4 h-4" }) })] }, i))) })] })), _jsxs("div", { className: "p-3.5 bg-[#090d16] border-t border-[#1e293b] flex items-center justify-between text-xs text-slate-400", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx(ShieldCheck, { className: "w-4 h-4 text-teal-300" }), _jsx("span", { children: "Accredited Academy" })] }), _jsx("span", { className: "font-mono text-teal-300 font-bold", children: "+12% Readiness Boost" })] })] })] }), showCertificate && (_jsx("div", { className: "fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4", children: _jsxs("div", { className: "bg-[#0f172a] border border-teal-500/40 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200", children: [_jsxs("div", { className: "border-4 border-double border-teal-500/40 bg-gradient-to-b from-[#0b1324] to-[#080d19] rounded-xl p-6 sm:p-8 text-center space-y-4 relative overflow-hidden", children: [_jsxs("div", { className: "flex justify-between items-start", children: [_jsxs("div", { className: "text-left", children: [_jsx("span", { className: "text-xs font-bold text-teal-300 uppercase tracking-widest font-mono", children: "ELEVATA NATIONAL CREDIT RAILS" }), _jsx("p", { className: "text-xs text-slate-400", children: "Certificate of Accreditation" })] }), _jsx("div", { className: "w-10 h-10 rounded-full bg-brand/20 text-sky-400 flex items-center justify-center", children: _jsx(Award, { className: "w-6 h-6" }) })] }), _jsxs("div", { className: "space-y-1 pt-2", children: [_jsx("h2", { className: "text-lg sm:text-2xl font-bold text-white tracking-wide font-heading uppercase", children: "Certificate of Completion" }), _jsx("p", { className: "text-xs text-slate-400", children: "This certifies that" }), _jsx("h3", { className: "text-xl sm:text-2xl font-bold text-sky-400 font-heading pt-1", children: activeSme.name }), _jsxs("p", { className: "text-xs text-slate-300 font-medium", children: ["Represented by ", _jsx("span", { className: "text-white font-semibold", children: activeSme.ownerName }), " (", activeSme.sector, " Sector)"] })] }), _jsx("p", { className: "text-xs text-slate-300 max-w-md mx-auto leading-relaxed", children: "has successfully attended and qualified in the accredited capacity-building masterclass:" }), _jsxs("div", { className: "p-3 bg-[#131d33] border border-teal-500/30 rounded-lg max-w-md mx-auto", children: [_jsx("strong", { className: "text-xs font-bold text-white block", children: training.title }), _jsxs("span", { className: "text-xs text-slate-400", children: [training.speaker, " \u00B7 ", training.speakerOrg || 'Elevata Partner Academy'] })] }), _jsxs("div", { className: "pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-left text-xs", children: [_jsxs("div", { children: [_jsx("span", { className: "text-slate-500 block", children: "Verified Serial No:" }), _jsxs("span", { className: "font-mono text-slate-300 font-bold", children: ["ELV-ACAD-", Date.now().toString().slice(-6)] })] }), _jsxs("div", { className: "text-center sm:text-right", children: [_jsx("span", { className: "text-slate-500 block", children: "Approved & Certified by:" }), _jsxs("span", { className: "font-bold text-white", children: [training.speakerOrg || 'Financial Partner Bank', " & Elevata"] })] })] })] }), _jsxs("div", { className: "flex flex-col sm:flex-row items-center justify-between gap-3 pt-2", children: [_jsxs("div", { className: "flex items-center gap-2 text-xs text-teal-300 font-medium", children: [_jsx(Check, { className: "w-4 h-4 stroke-[3]" }), _jsx("span", { children: "+12% Readiness Points applied to your business profile" })] }), _jsxs("div", { className: "flex items-center gap-2 w-full sm:w-auto", children: [_jsxs("button", { type: "button", onClick: () => window.print(), className: "flex-1 sm:flex-none px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer", children: [_jsx(Printer, { className: "w-4 h-4" }), _jsx("span", { children: "Print Certificate" })] }), _jsx("button", { type: "button", onClick: onClose, className: "flex-1 sm:flex-none px-5 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition shadow-md cursor-pointer", children: "Return to Dashboard" })] })] })] }) }))] }));
}
