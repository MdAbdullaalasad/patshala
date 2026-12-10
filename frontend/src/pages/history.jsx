import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Container,
    Typography,
    Card,
    CardContent,
    Button,
    Divider,
    Grid,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar,
    Alert,
    TextField,
    InputAdornment,
    IconButton
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ChatIcon from '@mui/icons-material/Chat';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PeopleIcon from '@mui/icons-material/People';
import GraphicEqIcon from '@mui/icons-material/GraphicEq';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CloseIcon from '@mui/icons-material/Close';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { AuthContext } from '../contexts/AuthContext';
import "../App.css";

export default function History() {
    const navigate = useNavigate();
    const { getHistoryOfUser } = useContext(AuthContext) || {};

    const [historyList, setHistoryList] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [meetingToDelete, setMeetingToDelete] = useState(null);
    const [toastOpen, setToastOpen] = useState(false);

    // মোবাইল নেভবার থ্রি-ডট মেনু স্টেট
    const [isMobile, setIsMobile] = useState(
        typeof window !== "undefined" ? window.innerWidth <= 768 : false
    );
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (!mobile) setMobileMenuOpen(false);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
    const currentUserName = currentUser.name || "User";

    // গেস্ট ইউজার হলে (টোকেন না থাকলে বা গেস্ট ফ্ল্যাগ থাকলে) ল্যান্ডিং পেজে (/) ফিরিয়ে নেবে
    const isGuestSession =
        !localStorage.getItem("token") ||
        sessionStorage.getItem("is_guest_meeting_user") === "true";

    const handleExitNavigation = () => {
        setMobileMenuOpen(false);
        if (isGuestSession) {
            sessionStorage.removeItem("is_guest_meeting_user");
            navigate("/");
        } else {
            navigate("/home");
        }
    };

    useEffect(() => {
        const loadHistory = async () => {
            const localHistory = localStorage.getItem("meeting_history");

            if (localHistory !== null) {
                setHistoryList(JSON.parse(localHistory));
                return;
            }

            try {
                if (getHistoryOfUser && !isGuestSession) {
                    const serverHistory = await getHistoryOfUser();
                    if (Array.isArray(serverHistory) && serverHistory.length > 0) {
                        setHistoryList(serverHistory);
                        return;
                    }
                }
            } catch (err) {
                console.error("Error fetching server history:", err);
            }

            setHistoryList([]);
        };

        loadHistory();
    }, [getHistoryOfUser, isGuestSession]);

    // অংশগ্রহণকারীদের আসল নাম বের করার হেল্পার ফাংশন
    const getParticipants = (meeting) => {
        if (meeting.participants && meeting.participants.length > 0) {
            return meeting.participants;
        }
        const senders = (meeting.dialogues || []).map(d => d.sender).filter(Boolean);
        const baseUser = meeting.currentUser || currentUserName;
        return Array.from(new Set([baseUser, ...senders]));
    };

    // কথোপকথন থেকে সংক্ষিপ্ত সারসংক্ষেপ তৈরি
    const generateExecutiveSummary = (meeting) => {
        const participants = getParticipants(meeting);
        const participantText = participants.length > 1
            ? `${participants.join(" এবং ")}`
            : `${participants[0] || "Participant"}`;

        const dialogues = meeting.dialogues || [];
        if (dialogues.length === 0) {
            return `${participantText}-এর মধ্যে "${meeting.meetingCode}" রুমে (${meeting.duration || "Completed"}) ভিডিও কল সম্পন্ন হয়েছে। এই সেশনে কোনো লিখিত ডায়ালগ রেকর্ড করা হয়নি${meeting.audioRecording ? ", তবে ভয়েস অডিও রেকর্ড সংরক্ষিত আছে" : ""}।`;
        }

        const firstTopic = dialogues[0]?.data?.slice(0, 80) || "";
        const lastMessage = dialogues[dialogues.length - 1]?.data?.slice(0, 80) || "";

        return `${participantText}-এর মধ্যে "${meeting.meetingCode}" রুমে মোট ${dialogues.length}টি সংলাপের মাধ্যমে আলোচনা অনুষ্ঠিত হয়েছে। আলোচনার শুরুতে বলা হয়েছিল: "${firstTopic}${dialogues[0]?.data?.length > 80 ? '...' : ''}" এবং শেষ পর্যায়ে আলোচিত হয়েছে: "${lastMessage}${dialogues[dialogues.length - 1]?.data?.length > 80 ? '...' : ''}"।`;
    };

    // মিটিং ডিলিট হ্যান্ডলার
    const confirmDelete = (meeting) => {
        setMeetingToDelete(meeting);
        setDeleteModalOpen(true);
    };

    const handleDeleteMeeting = () => {
        if (!meetingToDelete) return;

        const updatedList = historyList.filter((m) => {
            if (meetingToDelete.id && m.id) {
                return m.id !== meetingToDelete.id;
            }
            return (m.meetingCode || m) !== (meetingToDelete.meetingCode || meetingToDelete);
        });

        setHistoryList(updatedList);
        localStorage.setItem("meeting_history", JSON.stringify(updatedList));

        if (selectedMeeting && (selectedMeeting.id === meetingToDelete.id || selectedMeeting.meetingCode === meetingToDelete.meetingCode)) {
            setDialogOpen(false);
            setSelectedMeeting(null);
        }

        setDeleteModalOpen(false);
        setMeetingToDelete(null);
        setToastOpen(true);
    };

    // বাংলা ও ইংরেজি সাপোর্টেড ডায়ালগ ও সামারি PDF ডাউনলোড
    const downloadMeetingPDF = (meeting) => {
        const participants = getParticipants(meeting);
        const participantsLabel = participants.join(" & ");
        const summaryText = generateExecutiveSummary(meeting);
        const dialogues = meeting.dialogues || [];

        const dialogueRowsHTML = dialogues.length > 0
            ? dialogues.map((item, idx) => {
                const isHost = item.sender === (meeting.currentUser || currentUserName);
                return `
                    <div class="dialogue-card ${isHost ? 'host-msg' : 'guest-msg'}">
                        <div class="speaker">
                            <span>${idx + 1}. ${item.sender || "Participant"}</span>
                            <span class="badge">${isHost ? "Host / You" : "Opponent"}</span>
                        </div>
                        <div class="text">${item.data || ""}</div>
                    </div>
                `;
            }).join("")
            : `<p class="empty-note">এই মিটিং সেশনে কোনো লিখিত কথোপকথন বা মেসেজ রেকর্ড করা হয়নি।</p>`;

        const printWindow = window.open("", "_blank", "width=900,height=700");
        if (!printWindow) {
            alert("অনুগ্রহ করে ব্রাউজারের Pop-up ব্লক অফ করে আবার চেষ্টা করুন।");
            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="bn">
            <head>
                <meta charset="UTF-8" />
                <title>PATSHALA - ${meeting.meetingCode || 'Meeting'} Summary</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&family=Inter:wght@400;600;700&display=swap');
                    body {
                        font-family: 'Hind Siliguri', 'Inter', sans-serif;
                        margin: 0;
                        padding: 36px;
                        color: #0f172a;
                        background: #ffffff;
                        line-height: 1.6;
                    }
                    .banner {
                        background: linear-gradient(135deg, #0E71EB 0%, #0B5CFF 100%);
                        color: #ffffff;
                        padding: 22px 26px;
                        border-radius: 12px;
                        margin-bottom: 22px;
                    }
                    .banner h1 {
                        margin: 0;
                        font-size: 22px;
                        letter-spacing: 0.3px;
                    }
                    .banner p {
                        margin: 4px 0 0 0;
                        font-size: 13px;
                        opacity: 0.9;
                    }
                    .meta-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 10px 20px;
                        background: #f8fafc;
                        border: 1px solid #e2e8f0;
                        padding: 16px 20px;
                        border-radius: 10px;
                        font-size: 13.5px;
                        margin-bottom: 22px;
                    }
                    .meta-grid strong {
                        color: #334155;
                    }
                    .summary-box {
                        background: #eff6ff;
                        border-left: 5px solid #0E71EB;
                        padding: 16px 20px;
                        border-radius: 8px;
                        margin-bottom: 26px;
                    }
                    .summary-box h3 {
                        margin: 0 0 6px 0;
                        color: #1d4ed8;
                        font-size: 15px;
                    }
                    .summary-box p {
                        margin: 0;
                        font-size: 14px;
                        color: #1e293b;
                    }
                    .section-title {
                        font-size: 16px;
                        font-weight: 700;
                        color: #0f172a;
                        border-bottom: 2px solid #e2e8f0;
                        padding-bottom: 6px;
                        margin-bottom: 14px;
                    }
                    .dialogue-card {
                        padding: 12px 16px;
                        border-radius: 8px;
                        margin-bottom: 10px;
                        page-break-inside: avoid;
                    }
                    .host-msg {
                        background: #fff7ed;
                        border-left: 4px solid #FF9839;
                    }
                    .guest-msg {
                        background: #f0f9ff;
                        border-left: 4px solid #0284c7;
                    }
                    .speaker {
                        display: flex;
                        justify-content: space-between;
                        font-weight: 700;
                        font-size: 13.5px;
                        margin-bottom: 4px;
                    }
                    .host-msg .speaker { color: #c2410c; }
                    .guest-msg .speaker { color: #0369a1; }
                    .badge {
                        font-size: 11px;
                        padding: 1px 8px;
                        border-radius: 12px;
                        background: rgba(0,0,0,0.06);
                        color: #475569;
                    }
                    .text {
                        font-size: 14px;
                        color: #1e293b;
                        white-space: pre-wrap;
                    }
                    .footer {
                        margin-top: 30px;
                        padding-top: 12px;
                        border-top: 1px solid #e2e8f0;
                        font-size: 12px;
                        color: #64748b;
                        text-align: center;
                    }
                    @media print {
                        body { padding: 15px; }
                    }
                </style>
            </head>
            <body>
                <div class="banner">
                    <h1>PATSHALA — কথোপকথনের সারসংক্ষেপ ও ডায়ালগ রিপোর্ট</h1>
                    <p>Official Meeting Summary & Speaker-wise Dialogue Transcript</p>
                </div>

                <div class="meta-grid">
                    <div><strong>Room Code:</strong> ${meeting.meetingCode || "N/A"}</div>
                    <div><strong>Date:</strong> ${meeting.date || "N/A"}</div>
                    <div><strong>Time & Duration:</strong> ${meeting.startTime || "N/A"} - ${meeting.endTime || "N/A"} (${meeting.duration || "N/A"})</div>
                    <div><strong>Participants:</strong> ${participantsLabel}</div>
                </div>

                <div class="summary-box">
                    <h3>সংক্ষিপ্ত সারসংক্ষেপ (Executive Summary)</h3>
                    <p>${summaryText}</p>
                </div>

                <div class="section-title">কথোপকথন — ডায়ালগ আকারে (${dialogues.length}টি বার্তা)</div>
                ${dialogueRowsHTML}

                <div class="footer">
                    Generated by PATSHALA Video Collaboration Platform • ${new Date().toLocaleDateString()}
                </div>

                <script>
                    window.onload = function() {
                        setTimeout(function() {
                            window.print();
                        }, 400);
                    };
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    const handleOpenDialogues = (meeting) => {
        setSelectedMeeting(meeting);
        setDialogOpen(true);
    };

    // সার্চ ফিল্টার লজিক
    const filteredHistory = historyList.filter((item) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const code = String(item.meetingCode || item).toLowerCase();
        const parts = getParticipants(item).join(" ").toLowerCase();
        const dateStr = String(item.date || "").toLowerCase();
        return code.includes(q) || parts.includes(q) || dateStr.includes(q);
    });

    const totalAudioCount = historyList.filter((m) => Boolean(m.audioRecording)).length;
    const totalMessagesCount = historyList.reduce((sum, m) => sum + (m.dialogues?.length || 0), 0);

    return (
        <Box sx={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at 15% 10%, #131c31 0%, #090d16 55%, #05070c 100%)',
            color: '#ffffff',
            pb: 8,
            overflowX: 'hidden'
        }}>
            {/* প্রিমিয়াম রেসপন্সিভ নেভিগেশন বার */}
            <Box sx={{
                px: { xs: 2, sm: 4, md: 6 },
                py: 1.8,
                backgroundColor: 'rgba(9, 13, 22, 0.88)',
                backdropFilter: 'blur(18px)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 100
            }}>
                {/* বাম পাশে Patshala ব্র্যান্ড লোগো (ক্লিক করলে ল্যান্ডিং পেজে যাবে) */}
                <Box
                    onClick={() => navigate("/")}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.2, cursor: 'pointer' }}
                    title="Go to Landing Page"
                >
                    <img
                        src="/icon1.png"
                        alt="Patshala Logo"
                        style={{ width: '32px', height: '32px', objectFit: 'contain' }}
                    />
                    <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '0.5px', color: '#ffffff' }}>
                        Patshala
                    </Typography>
                </Box>

                {/* ডেস্কটপে ডানপাশের অ্যাকশন বাটন, মোবাইলে থ্রি-ডট (⋮) মেনু */}
                {!isMobile ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Button
                            startIcon={<ArrowBackIcon />}
                            onClick={handleExitNavigation}
                            sx={{
                                color: '#e2e8f0',
                                bgcolor: 'rgba(255, 255, 255, 0.05)',
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                borderRadius: '10px',
                                px: 2,
                                py: 0.8,
                                textTransform: 'none',
                                fontWeight: 600,
                                '&:hover': { borderColor: '#FF9839', color: '#FF9839' }
                            }}
                        >
                            {isGuestSession ? "Back to Landing Page" : "Back to Home"}
                        </Button>

                        <Button
                            variant="contained"
                            startIcon={<VideoCallIcon />}
                            onClick={handleExitNavigation}
                            sx={{
                                bgcolor: '#FF9839',
                                color: '#fff',
                                borderRadius: '10px',
                                px: 2.4,
                                py: 0.85,
                                textTransform: 'none',
                                fontWeight: 700,
                                boxShadow: '0 6px 18px rgba(255, 152, 57, 0.35)',
                                '&:hover': { bgcolor: '#e07b18' }
                            }}
                        >
                            {isGuestSession ? "Landing Page" : "New Call"}
                        </Button>
                    </Box>
                ) : (
                    <Box sx={{ position: 'relative' }}>
                        <IconButton
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            sx={{
                                color: '#ffffff',
                                bgcolor: mobileMenuOpen ? 'rgba(255, 152, 57, 0.22)' : 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid rgba(255, 255, 255, 0.16)',
                                borderRadius: '12px',
                                p: 1
                            }}
                        >
                            {mobileMenuOpen ? <CloseIcon /> : <MoreVertIcon />}
                        </IconButton>

                        {mobileMenuOpen && (
                            <Box sx={{
                                position: 'fixed',
                                top: '66px',
                                left: '14px',
                                right: '14px',
                                bgcolor: 'rgba(13, 17, 23, 0.97)',
                                backdropFilter: 'blur(20px)',
                                border: '1px solid rgba(255, 152, 57, 0.35)',
                                borderRadius: '16px',
                                p: 1.5,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 1,
                                zIndex: 9999,
                                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.85)'
                            }}>
                                <Button
                                    fullWidth
                                    startIcon={<ArrowBackIcon sx={{ color: '#FF9839' }} />}
                                    onClick={handleExitNavigation}
                                    sx={{
                                        justifyContent: 'flex-start',
                                        color: '#f8fafc',
                                        bgcolor: 'rgba(255, 255, 255, 0.06)',
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        borderRadius: '10px',
                                        py: 1.1
                                    }}
                                >
                                    {isGuestSession ? "Back to Landing Page" : "Back to Home"}
                                </Button>

                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<VideoCallIcon />}
                                    onClick={handleExitNavigation}
                                    sx={{
                                        justifyContent: 'flex-start',
                                        bgcolor: '#FF9839',
                                        color: '#fff',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderRadius: '10px',
                                        py: 1.1
                                    }}
                                >
                                    {isGuestSession ? "Landing Page" : "New Call"}
                                </Button>
                            </Box>
                        )}
                    </Box>
                )}
            </Box>

            <Container maxWidth="md" sx={{ mt: { xs: 3, md: 5 }, px: { xs: 2, sm: 3 } }}>
                {/* হিরো হেডার ও স্ট্যাটিসটিক্স কার্ড */}
                <Box sx={{
                    p: { xs: 2.5, sm: 3.5 },
                    mb: 3.5,
                    borderRadius: '22px',
                    background: 'linear-gradient(135deg, rgba(255, 152, 57, 0.12) 0%, rgba(56, 189, 248, 0.08) 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 15px 35px rgba(0, 0, 0, 0.35)'
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <AutoAwesomeIcon sx={{ color: '#FF9839', fontSize: 20 }} />
                        <Typography variant="caption" sx={{ color: '#FF9839', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>
                            Smart Meeting Archive
                        </Typography>
                    </Box>

                    <Typography variant="h4" sx={{
                        fontWeight: 800,
                        fontSize: { xs: '1.65rem', sm: '2.1rem', md: '2.4rem' },
                        mb: 1,
                        color: '#f8fafc'
                    }}>
                        Meeting Summaries &amp; Dialogues
                    </Typography>

                    <Typography variant="body2" sx={{ color: '#94a3b8', lineHeight: 1.6, mb: 3 }}>
                        প্রতিটি কলে অংশগ্রহণকারীদের আসল নাম অনুযায়ী কথোপকথনের সারসংক্ষেপ, ভয়েস রেকর্ডিং ও ডায়ালগ দেখুন এবং PDF আকারে ডাউনলোড করুন।
                    </Typography>

                    {/* ৩টি রেসপন্সিভ ওভারভিউ ব্যাজ */}
                    <Grid container spacing={1.5}>
                        <Grid item xs={4}>
                            <Box sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '14px', bgcolor: 'rgba(13, 17, 23, 0.75)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: '#FF9839', fontSize: { xs: '1.25rem', sm: '1.6rem' } }}>
                                    {historyList.length}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                                    Total Sessions
                                </Typography>
                            </Box>
                        </Grid>
                        <Grid item xs={4}>
                            <Box sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '14px', bgcolor: 'rgba(13, 17, 23, 0.75)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: '#38bdf8', fontSize: { xs: '1.25rem', sm: '1.6rem' } }}>
                                    {totalMessagesCount}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                                    Saved Dialogues
                                </Typography>
                            </Box>
                        </Grid>
                        <Grid item xs={4}>
                            <Box sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '14px', bgcolor: 'rgba(13, 17, 23, 0.75)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: '#4ade80', fontSize: { xs: '1.25rem', sm: '1.6rem' } }}>
                                    {totalAudioCount}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                                    Voice Records
                                </Typography>
                            </Box>
                        </Grid>
                    </Grid>
                </Box>

                {/* সার্চ বার (রুম কোড বা অংশগ্রহণকারীর নাম দিয়ে খুঁজুন) */}
                {historyList.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search by room code, participant name, or date..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon sx={{ color: '#94a3b8' }} />
                                    </InputAdornment>
                                ),
                            }}
                            sx={{
                                input: { color: '#f8fafc', py: 1.2 },
                                '& .MuiOutlinedInput-root': {
                                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                                    borderRadius: '14px',
                                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.12)' },
                                    '&:hover fieldset': { borderColor: '#FF9839' },
                                    '&.Mui-focused fieldset': { borderColor: '#FF9839' }
                                }
                            }}
                        />
                    </Box>
                )}

                {/* মিটিং হিস্ট্রি তালিকা */}
                {filteredHistory.length === 0 ? (
                    <Card sx={{
                        bgcolor: 'rgba(22, 27, 34, 0.85)',
                        p: { xs: 4, sm: 6 },
                        textAlign: 'center',
                        borderRadius: '20px',
                        border: '1px dashed rgba(255, 255, 255, 0.16)'
                    }}>
                        <Typography variant="h6" sx={{ color: '#f8fafc', fontWeight: 700, mb: 1 }}>
                            {historyList.length === 0 ? "No recorded meeting sessions found" : "No matching sessions found"}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3, maxWidth: '460px', mx: 'auto' }}>
                            {historyList.length === 0
                                ? "এখনো কোনো মিটিং রেকর্ড নেই। নতুন ভিডিও কল শুরু করলে তা এখানে ডায়ালগ, ভয়েস অডিও ও PDF সামারি আকারে সেভ হবে।"
                                : "অন্য কোনো রুম কোড বা অংশগ্রহণকারীর নাম দিয়ে আবার খুঁজুন।"}
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<VideoCallIcon />}
                            onClick={handleExitNavigation}
                            sx={{
                                bgcolor: '#FF9839',
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: '12px',
                                px: 3,
                                py: 1.1,
                                '&:hover': { bgcolor: '#e07b18' }
                            }}
                        >
                            {isGuestSession ? "Go to Landing Page" : "Start a Meeting"}
                        </Button>
                    </Card>
                ) : (
                    <Grid container spacing={2.5}>
                        {filteredHistory.map((item, idx) => {
                            const participants = getParticipants(item);
                            const summaryText = generateExecutiveSummary(item);

                            return (
                                <Grid item xs={12} key={item.id || idx}>
                                    <Card sx={{
                                        bgcolor: 'rgba(22, 27, 34, 0.9)',
                                        backdropFilter: 'blur(14px)',
                                        borderRadius: '20px',
                                        border: '1px solid rgba(255, 255, 255, 0.08)',
                                        color: '#fff',
                                        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
                                        transition: 'all 0.25s ease',
                                        '&:hover': {
                                            transform: 'translateY(-2px)',
                                            borderColor: 'rgba(255, 152, 57, 0.4)'
                                        }
                                    }}>
                                        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                                            {/* কার্ড হেডার ও রেসপন্সিভ বাটন গ্রিড */}
                                            <Box sx={{
                                                display: 'flex',
                                                flexDirection: { xs: 'column', md: 'row' },
                                                justifyContent: 'space-between',
                                                alignItems: { xs: 'stretch', md: 'flex-start' },
                                                gap: 2
                                            }}>
                                                <Box>
                                                    <Typography variant="h6" sx={{
                                                        fontWeight: 800,
                                                        color: '#f8fafc',
                                                        fontSize: { xs: '1.1rem', sm: '1.25rem' },
                                                        wordBreak: 'break-word'
                                                    }}>
                                                        Room: <span style={{ color: '#FF9839' }}>{item.meetingCode || item}</span>
                                                    </Typography>

                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.2, flexWrap: 'wrap' }}>
                                                        <Chip
                                                            icon={<PeopleIcon sx={{ color: '#38bdf8 !important', fontSize: 16 }} />}
                                                            label={participants.join(" & ")}
                                                            size="small"
                                                            sx={{ bgcolor: 'rgba(56, 189, 248, 0.14)', color: '#bae6fd', fontWeight: 600 }}
                                                        />
                                                        <Chip
                                                            icon={<CalendarMonthIcon sx={{ color: '#FF9839 !important', fontSize: 16 }} />}
                                                            label={item.date || "Recent"}
                                                            size="small"
                                                            sx={{ bgcolor: 'rgba(255, 255, 255, 0.06)', color: '#cbd5e1' }}
                                                        />
                                                        <Chip
                                                            icon={<AccessTimeIcon sx={{ color: '#FF9839 !important', fontSize: 16 }} />}
                                                            label={item.startTime ? `${item.startTime} - ${item.endTime || ''} (${item.duration})` : (item.duration || "Completed")}
                                                            size="small"
                                                            sx={{ bgcolor: 'rgba(255, 255, 255, 0.06)', color: '#cbd5e1' }}
                                                        />
                                                        {item.audioRecording && (
                                                            <Chip
                                                                icon={<GraphicEqIcon sx={{ color: '#4ade80 !important', fontSize: 16 }} />}
                                                                label="Voice Recorded"
                                                                size="small"
                                                                sx={{ bgcolor: 'rgba(34, 197, 94, 0.16)', color: '#4ade80', fontWeight: 600 }}
                                                            />
                                                        )}
                                                    </Box>
                                                </Box>

                                                {/* অ্যাকশন বাটন গ্রিড (মোবাইলে সুন্দরভাবে ফিট হবে) */}
                                                <Box sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: { xs: '1fr 1fr', sm: 'auto auto auto' },
                                                    gap: 1,
                                                    alignItems: 'center'
                                                }}>
                                                    <Button
                                                        variant="outlined"
                                                        size="small"
                                                        startIcon={<ChatIcon />}
                                                        onClick={() => handleOpenDialogues(item)}
                                                        sx={{
                                                            borderColor: 'rgba(255, 255, 255, 0.2)',
                                                            color: '#f8fafc',
                                                            textTransform: 'none',
                                                            fontWeight: 600,
                                                            borderRadius: '10px',
                                                            py: 0.85,
                                                            '&:hover': { borderColor: '#38bdf8', color: '#38bdf8' }
                                                        }}
                                                    >
                                                        View Dialogues
                                                    </Button>

                                                    <Button
                                                        variant="contained"
                                                        size="small"
                                                        startIcon={<PictureAsPdfIcon />}
                                                        onClick={() => downloadMeetingPDF(item)}
                                                        sx={{
                                                            bgcolor: '#FF9839',
                                                            color: '#fff',
                                                            textTransform: 'none',
                                                            fontWeight: 700,
                                                            borderRadius: '10px',
                                                            py: 0.85,
                                                            '&:hover': { bgcolor: '#e07b18' }
                                                        }}
                                                    >
                                                        Summary PDF
                                                    </Button>

                                                    <Button
                                                        variant="outlined"
                                                        size="small"
                                                        startIcon={<DeleteOutlineIcon />}
                                                        onClick={() => confirmDelete(item)}
                                                        sx={{
                                                            gridColumn: { xs: 'span 2', sm: 'auto' },
                                                            borderColor: 'rgba(239, 68, 68, 0.45)',
                                                            color: '#ef4444',
                                                            textTransform: 'none',
                                                            fontWeight: 600,
                                                            borderRadius: '10px',
                                                            py: 0.85,
                                                            '&:hover': {
                                                                borderColor: '#ef4444',
                                                                bgcolor: 'rgba(239, 68, 68, 0.12)'
                                                            }
                                                        }}
                                                    >
                                                        Delete
                                                    </Button>
                                                </Box>
                                            </Box>

                                            <Divider sx={{ my: 2, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

                                            {/* রেকর্ড হওয়া আসল ভয়েস অডিও প্লেয়ার */}
                                            {item.audioRecording && (
                                                <Box sx={{ mb: 2, p: 1.5, borderRadius: '12px', bgcolor: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)' }}>
                                                    <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 700, display: 'block', mb: 0.8 }}>
                                                        Recorded Voice Audio (কথোপকথনের আসল ভয়েস রেকর্ড):
                                                    </Typography>
                                                    <audio controls src={item.audioRecording} style={{ width: '100%', height: '36px' }} />
                                                </Box>
                                            )}

                                            {/* সংক্ষিপ্ত সারসংক্ষেপ বক্স */}
                                            <Box sx={{ bgcolor: 'rgba(56, 189, 248, 0.09)', borderLeft: '4px solid #38bdf8', p: 1.6, borderRadius: '10px', mb: 2 }}>
                                                <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700, display: 'block', mb: 0.4 }}>
                                                    সংক্ষিপ্ত সারসংক্ষেপ (Summary):
                                                </Typography>
                                                <Typography variant="body2" sx={{ color: '#e2e8f0', lineHeight: 1.6 }}>
                                                    {summaryText}
                                                </Typography>
                                            </Box>

                                            <Typography variant="subtitle2" sx={{ color: '#94a3b8', mb: 1 }}>
                                                Dialogue Preview ({item.dialogues?.length || 0} messages):
                                            </Typography>

                                            <Box sx={{ bgcolor: 'rgba(0, 0, 0, 0.3)', p: { xs: 1.5, sm: 2 }, borderRadius: '12px' }}>
                                                {item.dialogues && item.dialogues.length > 0 ? (
                                                    item.dialogues.slice(0, 3).map((dlg, dIdx) => (
                                                        <Typography key={dIdx} variant="body2" sx={{ mb: 0.6, color: '#e2e8f0', wordBreak: 'break-word' }}>
                                                            <strong style={{ color: dlg.sender === (item.currentUser || currentUserName) ? '#FF9839' : '#60a5fa' }}>
                                                                {dlg.sender}:
                                                            </strong>{" "}
                                                            {dlg.data}
                                                        </Typography>
                                                    ))
                                                ) : (
                                                    <Typography variant="body2" sx={{ color: '#64748b', fontStyle: 'italic' }}>
                                                        No dialogue messages were recorded for this meeting.
                                                    </Typography>
                                                )}
                                            </Box>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            );
                        })}
                    </Grid>
                )}
            </Container>

            {/* Dialogues Modal */}
            <Dialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: '#161b22',
                        color: '#fff',
                        borderRadius: '18px',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        m: { xs: 1.5, sm: 3 }
                    }
                }}
            >
                <DialogTitle sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', fontWeight: 700, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                    Dialogue Transcript — <span style={{ color: '#FF9839' }}>{selectedMeeting?.meetingCode}</span>
                </DialogTitle>
                <DialogContent sx={{ mt: 2, maxHeight: '60vh', overflowY: 'auto' }}>
                    {selectedMeeting?.audioRecording && (
                        <Box sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)' }}>
                            <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 700, display: 'block', mb: 0.8 }}>
                                Recorded Voice Audio:
                            </Typography>
                            <audio controls src={selectedMeeting.audioRecording} style={{ width: '100%', height: '36px' }} />
                        </Box>
                    )}

                    {selectedMeeting && (
                        <Box sx={{ bgcolor: 'rgba(56, 189, 248, 0.1)', p: 1.5, borderRadius: 2, mb: 2, borderLeft: '4px solid #38bdf8' }}>
                            <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700 }}>
                                সারসংক্ষেপ (Summary):
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#e2e8f0', mt: 0.5 }}>
                                {generateExecutiveSummary(selectedMeeting)}
                            </Typography>
                        </Box>
                    )}

                    {selectedMeeting?.dialogues && selectedMeeting.dialogues.length > 0 ? (
                        selectedMeeting.dialogues.map((dlg, idx) => {
                            const isMe = dlg.sender === (selectedMeeting.currentUser || currentUserName);
                            return (
                                <Box
                                    key={idx}
                                    sx={{
                                        mb: 1.5,
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: isMe ? 'rgba(255, 152, 57, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                        borderLeft: isMe ? '4px solid #FF9839' : '4px solid #3b82f6'
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: isMe ? '#FF9839' : '#60a5fa' }}>
                                        {dlg.sender} {isMe ? "(Host / You)" : "(Opponent)"}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#f8fafc', mt: 0.5, wordBreak: 'break-word' }}>
                                        {dlg.data}
                                    </Typography>
                                </Box>
                            );
                        })
                    ) : (
                        <Typography sx={{ color: '#94a3b8', py: 2 }}>No dialogue transcripts found.</Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2, borderTop: '1px solid rgba(255, 255, 255, 0.1)', flexWrap: 'wrap', gap: 1 }}>
                    <Button onClick={() => setDialogOpen(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                        Close
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<PictureAsPdfIcon />}
                        onClick={() => downloadMeetingPDF(selectedMeeting)}
                        sx={{ bgcolor: '#FF9839', textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#e07b18' } }}
                    >
                        Download Summary PDF
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Confirmation Delete Dialog */}
            <Dialog
                open={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                PaperProps={{
                    sx: {
                        bgcolor: '#161b22',
                        color: '#fff',
                        borderRadius: '18px',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        p: 1,
                        m: { xs: 1.5, sm: 3 }
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: 700, color: '#ef4444' }}>
                    Confirm Delete
                </DialogTitle>
                <DialogContent>
                    <Typography sx={{ color: '#cbd5e1' }}>
                        Are you sure you want to delete the meeting room <strong>"{meetingToDelete?.meetingCode || meetingToDelete}"</strong>?
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>
                        This will permanently erase all dialogue logs, audio recordings, timestamps, participant records, and PDF summaries for this call.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setDeleteModalOpen(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleDeleteMeeting}
                        sx={{ bgcolor: '#ef4444', color: '#fff', textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#dc2626' } }}
                    >
                        Yes, Delete
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={toastOpen}
                autoHideDuration={3000}
                onClose={() => setToastOpen(false)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={() => setToastOpen(false)} severity="success" sx={{ width: '100%', bgcolor: '#16a34a', color: '#fff', fontWeight: 600 }}>
                    Meeting session and transcripts deleted successfully!
                </Alert>
            </Snackbar>
        </Box>
    );
}