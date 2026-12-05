import React, { useContext, useState } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton, TextField, InputAdornment, Avatar } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import LogoutIcon from '@mui/icons-material/Logout';
import LayersIcon from '@mui/icons-material/Layers';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { AuthContext } from '../contexts/AuthContext';
import "../App.css";

function HomeComponent() {
    let navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");
    const [isJoining, setIsJoining] = useState(false);
    const { addToUserHistory } = useContext(AuthContext);

    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    const userAvatar = localStorage.getItem("user_avatar") || storedUser.photoURL || "";
    const isSuperAdmin = storedUser?.role === "superadmin";
    const globalNotice = localStorage.getItem("patshala_announcement") || "";

    let handleJoinVideoCall = async () => {
        if (isJoining) return;
        const rawInput = meetingCode.trim();
        if (!rawInput) return alert("অনুগ্রহ করে একটি মিটিং কোড দিন!");

        // পুরো URL পেস্ট করলেও শুধু শেষের রুম কোডটি বের করে নেবে (ডাবল হবে না)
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

    return (
        <div className="homeContainer">
            <div className="navBar">
                <div style={{ display: "flex", alignItems: "center" }}>
                    <h2 className='brandLogoHeading'>
                        <img
                            src='/icon1.png'
                            alt="Patshala Logo"
                            className='brandLogoImg'
                        />
                        Patshala
                    </h2>
                </div>

                <div className="navActions" style={{ display: "flex", alignItems: "center", gap: "15px" }}>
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
                        onClick={() => navigate("/profile")}
                        style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                    >
                        <Avatar
                            src={userAvatar}
                            sx={{ width: 30, height: 30, bgcolor: "#FF9839", fontSize: 14 }}
                        >
                            {storedUser.name ? storedUser.name[0]?.toUpperCase() : "P"}
                        </Avatar>
                        <p className="historyText">Profile</p>
                    </div>

                    <div className="historyBtn" onClick={() => navigate("/history")}>
                        <IconButton size="small" style={{ color: "#FF9839", padding: 0 }}>
                            <RestoreIcon />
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

                        {/* Medical 3D Anatomy Lab বাটনসমূহ */}
                        <div style={{
                            marginTop: "24px",
                            paddingTop: "18px",
                            borderTop: "1px solid rgba(255, 255, 255, 0.1)"
                        }}>
                            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "12px", fontWeight: 600 }}>
                                Interactive 3D Medical Anatomy Labs:
                            </p>
                            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                                <Button
                                    variant="outlined"
                                    startIcon={<LayersIcon />}
                                    onClick={() => navigate("/layer-peeling")}
                                    sx={{
                                        borderColor: "#38bdf8",
                                        color: "#7dd3fc",
                                        bgcolor: "rgba(56, 189, 248, 0.1)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        '&:hover': {
                                            borderColor: "#7dd3fc",
                                            bgcolor: "rgba(56, 189, 248, 0.2)"
                                        }
                                    }}
                                >
                                    Layer Peeling &amp; Exploded View
                                </Button>

                                <Button
                                    variant="outlined"
                                    startIcon={<FavoriteBorderIcon />}
                                    onClick={() => navigate("/pathology-comparison")}
                                    sx={{
                                        borderColor: "#f87171",
                                        color: "#fca5a5",
                                        bgcolor: "rgba(248, 113, 113, 0.1)",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        borderRadius: "10px",
                                        '&:hover': {
                                            borderColor: "#fca5a5",
                                            bgcolor: "rgba(248, 113, 113, 0.2)"
                                        }
                                    }}
                                >
                                    Normal vs. Pathology Heart
                                </Button>
                            </div>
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