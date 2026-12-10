import React, { useContext, useState, useEffect } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton, TextField, InputAdornment, Avatar } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import LogoutIcon from '@mui/icons-material/Logout';
import LayersIcon from '@mui/icons-material/Layers';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CloseIcon from '@mui/icons-material/Close';
import { AuthContext } from '../contexts/AuthContext';
import "../App.css";

function HomeComponent() {
    let navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");
    const [isJoining, setIsJoining] = useState(false);
    const { addToUserHistory } = useContext(AuthContext);

    // মোবাইল নেভবার থ্রি-ডট মেনু স্টেট
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 900;
            setIsMobile(mobile);
            if (!mobile) setMobileMenuOpen(false);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    const userAvatar = localStorage.getItem("user_avatar") || storedUser.photoURL || "";
    const isSuperAdmin = storedUser?.role === "superadmin";
    const globalNotice = localStorage.getItem("patshala_announcement") || "";

    let handleJoinVideoCall = async () => {
        if (isJoining) return;
        const rawInput = meetingCode.trim();
        if (!rawInput) return alert("অনুগ্রহ করে একটি মিটিং কোড দিন!");

        const cleanRoomCode = rawInput.includes("/")
            ? rawInput.split("/").filter(Boolean).pop()
            : rawInput;

        setIsJoining(true);
        try {
            if (addToUserHistory) {
                await addToUserHistory(cleanRoomCode);
            }
        } catch (err) {
            console.error("History API error:", err);
        } finally {
            setIsJoining(false);
            navigate(`/${cleanRoomCode}`);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("user_avatar");
        localStorage.removeItem("user_bio");
        navigate("/");
    };

    const handleMobileNavigate = (path) => {
        setMobileMenuOpen(false);
        navigate(path);
    };

    return (
        <div className="homeContainer">
            {/* নেভিগেশন বার */}
            <div className="navBar" style={{ position: "relative" }}>
                {/* Patshala আইকন ও নামে ক্লিক করলে সরাসরি ল্যান্ডিং পেজে (/) চলে যাবে */}
                <div
                    onClick={() => navigate("/")}
                    style={{ display: "flex", alignItems: "center", cursor: "pointer" }}
                    title="Go to Landing Page"
                >
                    <h2 className='brandLogoHeading'>
                        <img
                            src='/icon1.png'
                            alt="Patshala Logo"
                            className='brandLogoImg'
                        />
                        Patshala
                    </h2>
                </div>

                {/* ডেস্কটপ ভিউ: সব নেভবার বাটন সরাসরি দেখাবে */}
                {!isMobile ? (
                    <div className="navActions" style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        {isSuperAdmin && (
                            <Button
                                variant="contained"
                                startIcon={<AdminPanelSettingsIcon />}
                                onClick={() => navigate("/admin")}
                                sx={{
                                    bgcolor: "#FF9839",
                                    color: "#000",
                                    fontWeight: 800,
                                    textTransform: "none",
                                    borderRadius: "10px",
                                    px: 2,
                                    '&:hover': { bgcolor: "#e0852e" }
                                }}
                            >
                                Super Admin Panel
                            </Button>
                        )}

                        <div
                            className="historyBtn"
                            onClick={() => navigate("/layer-peeling")}
                            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", borderColor: "rgba(56, 189, 248, 0.4)" }}
                        >
                            <LayersIcon sx={{ fontSize: 18, color: "#38bdf8" }} />
                            <p className="historyText">Layer Peeling &amp; Exploded View</p>
                        </div>

                        <div
                            className="historyBtn"
                            onClick={() => navigate("/pathology-comparison")}
                            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", borderColor: "rgba(248, 113, 113, 0.4)" }}
                        >
                            <FavoriteBorderIcon sx={{ fontSize: 18, color: "#f87171" }} />
                            <p className="historyText">Normal vs. Pathology Heart</p>
                        </div>

                        <div
                            className="historyBtn"
                            onClick={() => navigate("/profile")}
                            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                        >
                            <Avatar
                                src={userAvatar}
                                sx={{ width: 28, height: 28, bgcolor: "#FF9839", fontSize: 13 }}
                            >
                                {storedUser.name ? storedUser.name[0]?.toUpperCase() : "P"}
                            </Avatar>
                            <p className="historyText">Profile</p>
                        </div>

                        <div className="historyBtn" onClick={() => navigate("/history")}>
                            <IconButton size="small" style={{ color: "#FF9839", padding: 0 }}>
                                <RestoreIcon fontSize="small" />
                            </IconButton>
                            <p className="historyText">History</p>
                        </div>

                        <Button
                            className="logoutBtn"
                            onClick={handleLogout}
                            startIcon={<LogoutIcon />}
                        >
                            Logout
                        </Button>
                    </div>
                ) : (
                    /* মোবাইল ভিউ: সবসময় থ্রি-ডট (⋮) বাটন থাকবে */
                    <div style={{ position: "relative" }}>
                        <IconButton
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            sx={{
                                color: "#ffffff",
                                bgcolor: mobileMenuOpen ? "rgba(255, 152, 57, 0.2)" : "rgba(255, 255, 255, 0.08)",
                                border: "1px solid rgba(255, 255, 255, 0.16)",
                                borderRadius: "12px",
                                p: 1
                            }}
                        >
                            {mobileMenuOpen ? <CloseIcon /> : <MoreVertIcon />}
                        </IconButton>

                        {mobileMenuOpen && (
                            <div style={{
                                position: "fixed",
                                top: "68px",
                                right: "14px",
                                left: "14px",
                                background: "rgba(13, 17, 23, 0.97)",
                                backdropFilter: "blur(20px)",
                                WebkitBackdropFilter: "blur(20px)",
                                border: "1px solid rgba(255, 152, 57, 0.35)",
                                borderRadius: "16px",
                                padding: "12px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px",
                                zIndex: 9999,
                                boxShadow: "0 20px 45px rgba(0, 0, 0, 0.85)"
                            }}>
                                {isSuperAdmin && (
                                    <Button
                                        fullWidth
                                        variant="contained"
                                        startIcon={<AdminPanelSettingsIcon />}
                                        onClick={() => handleMobileNavigate("/admin")}
                                        sx={{
                                            justifyContent: "flex-start",
                                            bgcolor: "#FF9839",
                                            color: "#000",
                                            fontWeight: 800,
                                            textTransform: "none",
                                            borderRadius: "10px",
                                            py: 1.1
                                        }}
                                    >
                                        Super Admin Panel
                                    </Button>
                                )}

                                <Button
                                    fullWidth
                                    startIcon={<LayersIcon sx={{ color: "#38bdf8" }} />}
                                    onClick={() => handleMobileNavigate("/layer-peeling")}
                                    sx={{
                                        justifyContent: "flex-start",
                                        color: "#e2e8f0",
                                        bgcolor: "rgba(56, 189, 248, 0.08)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        py: 1.1
                                    }}
                                >
                                    Layer Peeling &amp; Exploded View
                                </Button>

                                <Button
                                    fullWidth
                                    startIcon={<FavoriteBorderIcon sx={{ color: "#f87171" }} />}
                                    onClick={() => handleMobileNavigate("/pathology-comparison")}
                                    sx={{
                                        justifyContent: "flex-start",
                                        color: "#e2e8f0",
                                        bgcolor: "rgba(248, 113, 113, 0.08)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        py: 1.1
                                    }}
                                >
                                    Normal vs. Pathology Heart
                                </Button>

                                <Button
                                    fullWidth
                                    startIcon={
                                        <Avatar src={userAvatar} sx={{ width: 22, height: 22, bgcolor: "#FF9839", fontSize: 11 }}>
                                            {storedUser.name ? storedUser.name[0]?.toUpperCase() : "P"}
                                        </Avatar>
                                    }
                                    onClick={() => handleMobileNavigate("/profile")}
                                    sx={{
                                        justifyContent: "flex-start",
                                        color: "#e2e8f0",
                                        bgcolor: "rgba(255, 255, 255, 0.05)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        py: 1.1
                                    }}
                                >
                                    Profile
                                </Button>

                                <Button
                                    fullWidth
                                    startIcon={<RestoreIcon sx={{ color: "#FF9839" }} />}
                                    onClick={() => handleMobileNavigate("/history")}
                                    sx={{
                                        justifyContent: "flex-start",
                                        color: "#e2e8f0",
                                        bgcolor: "rgba(255, 255, 255, 0.05)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        py: 1.1
                                    }}
                                >
                                    History
                                </Button>

                                <Button
                                    fullWidth
                                    startIcon={<LogoutIcon />}
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        handleLogout();
                                    }}
                                    sx={{
                                        justifyContent: "flex-start",
                                        color: "#ef4444",
                                        bgcolor: "rgba(239, 68, 68, 0.1)",
                                        border: "1px solid rgba(239, 68, 68, 0.3)",
                                        textTransform: "none",
                                        fontWeight: 700,
                                        borderRadius: "10px",
                                        py: 1.1
                                    }}
                                >
                                    Logout
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {globalNotice && (
                <div style={{
                    background: "linear-gradient(90deg, rgba(255,152,57,0.18), rgba(56,189,248,0.18))",
                    border: "1px solid rgba(255, 152, 57, 0.45)",
                    color: "#fde68a",
                    padding: "10px 18px",
                    borderRadius: "12px",
                    margin: "12px 24px 0",
                    fontSize: "0.92rem",
                    fontWeight: 600,
                    textAlign: "center"
                }}>
                    📢 Notice: {globalNotice}
                </div>
            )}

            <div className="meetContainer">
                <div className="leftPanel">
                    <div className="heroCard">
                        <h2 className="heroHeading">
                            Providing Quality Video Call <br />
                            <span className="heroHeadingSpan">Just Like Quality Education</span>
                        </h2>
                        <p className="heroSubtext">
                            Connect seamlessly with your teachers and students in real-time. Enter a room code below to jump right into the classroom.
                        </p>

                        <div className="joinInputGroup">
                            <TextField
                                fullWidth
                                onChange={e => setMeetingCode(e.target.value)}
                                value={meetingCode}
                                id="outlined-basic"
                                label="Enter Meeting Code"
                                variant="outlined"
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <VideoCallIcon style={{ color: '#FF9839' }} />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{
                                    input: { color: 'white' },
                                    label: { color: '#94a3b8' },
                                    '& .MuiOutlinedInput-root': {
                                        '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                        '&:hover fieldset': { borderColor: '#FF9839' },
                                        '&.Mui-focused fieldset': { borderColor: '#FF9839' },
                                    }
                                }}
                            />
                            <Button
                                className="joinBtn"
                                onClick={handleJoinVideoCall}
                                disabled={isJoining}
                                variant='contained'
                            >
                                {isJoining ? "Joining..." : "Join Room"}
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="rightPanel">
                    <div className="heroImageContainer">
                        <img className="heroImage" src='/mobile.png' alt="Pathshala Video Call" />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default withAuth(HomeComponent);