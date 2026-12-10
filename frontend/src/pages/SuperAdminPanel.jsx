import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Box, Container, Typography, Grid, Card, CardContent, Button,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, Chip, TextField, Snackbar, Alert, IconButton, InputAdornment, Divider
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PeopleIcon from '@mui/icons-material/People';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CampaignIcon from '@mui/icons-material/Campaign';
import SecurityIcon from '@mui/icons-material/Security';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CloseIcon from '@mui/icons-material/Close';
import HomeIcon from '@mui/icons-material/Home';
import server from '../environment';

export default function SuperAdminPanel() {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");

    const [users, setUsers] = useState([]);
    const [meetings, setMeetings] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [announcement, setAnnouncement] = useState(localStorage.getItem("patshala_announcement") || "");
    const [alertInfo, setAlertInfo] = useState({ open: false, msg: "", severity: "success" });

    // মোবাইল রেসপন্সিভ স্টেট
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

    const showNotice = (msg, severity = "success") => {
        setAlertInfo({ open: true, msg, severity });
    };

    const fetchAdminData = async () => {
        try {
            const res = await axios.get(`${server}/api/v1/users/admin/overview`, {
                params: { token }
            });
            setUsers(res.data.users || []);
            setMeetings(res.data.meetings || []);
        } catch (err) {
            showNotice("Access Denied: শুধুমাত্র Super Admin এই পেজে প্রবেশ করতে পারবেন।", "error");
            setTimeout(() => navigate("/home"), 1500);
        }
    };

    useEffect(() => {
        if (!token || storedUser.role !== "superadmin") {
            navigate("/home");
            return;
        }
        fetchAdminData();
    }, []);

    const handleRoleToggle = async (targetUser) => {
        const newRole = targetUser.role === "superadmin" ? "user" : "superadmin";
        try {
            await axios.post(`${server}/api/v1/users/admin/update_user`, {
                token,
                targetUserId: targetUser._id,
                role: newRole
            });
            showNotice(`${targetUser.name}-এর রোল এখন ${newRole.toUpperCase()}`);
            fetchAdminData();
        } catch (err) {
            showNotice("রোল আপডেট ব্যর্থ হয়েছে", "error");
        }
    };

    const handleBlockToggle = async (targetUser) => {
        const nextBlockState = !targetUser.isBlocked;
        try {
            await axios.post(`${server}/api/v1/users/admin/update_user`, {
                token,
                targetUserId: targetUser._id,
                isBlocked: nextBlockState
            });
            showNotice(nextBlockState ? `${targetUser.name} ব্লক করা হয়েছে` : `${targetUser.name} আনব্লক করা হয়েছে`);
            fetchAdminData();
        } catch (err) {
            showNotice("অ্যাকশন ব্যর্থ হয়েছে", "error");
        }
    };

    const handleDeleteUser = async (targetUser) => {
        if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${targetUser.name}" অ্যাকাউন্টটি স্থায়ীভাবে ডিলিট করতে চান?`)) return;
        try {
            await axios.post(`${server}/api/v1/users/admin/delete_user`, {
                token,
                targetUserId: targetUser._id
            });
            showNotice("ইউজার স্থায়ীভাবে ডিলিট করা হয়েছে", "warning");
            fetchAdminData();
        } catch (err) {
            showNotice("ডিলিট ব্যর্থ হয়েছে", "error");
        }
    };

    const handlePublishAnnouncement = () => {
        localStorage.setItem("patshala_announcement", announcement.trim());
        showNotice(announcement.trim() ? "গ্লোবাল নোটিশ পাবলিশ করা হয়েছে!" : "নোটিশ মুছে ফেলা হয়েছে।");
    };

    const filteredUsers = users.filter((u) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
            String(u.name || "").toLowerCase().includes(q) ||
            String(u.username || "").toLowerCase().includes(q) ||
            String(u.role || "").toLowerCase().includes(q)
        );
    });

    const blockedCount = users.filter((u) => u.isBlocked).length;

    return (
        <Box sx={{
            minHeight: "100vh",
            background: "radial-gradient(circle at 15% 10%, #131c31 0%, #070b14 55%, #04070d 100%)",
            color: "#f8fafc",
            pb: 8,
            overflowX: "hidden"
        }}>
            {/* রেসপন্সিভ নেভিগেশন বার */}
            <Box sx={{
                px: { xs: 2, sm: 4, md: 5 },
                py: 1.6,
                bgcolor: "rgba(9, 13, 22, 0.95)",
                backdropFilter: "blur(16px)",
                borderBottom: "1px solid rgba(255, 152, 57, 0.28)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                zIndex: 10001
            }}>
                {/* বাম পাশে ব্র্যান্ড লোগো (ক্লিক করলে ল্যান্ডিং পেজে যাবে) */}
                <Box
                    onClick={() => { setMobileMenuOpen(false); navigate("/"); }}
                    sx={{ display: "flex", alignItems: "center", gap: 1.2, cursor: "pointer" }}
                    title="Go to Landing Page"
                >
                    <img
                        src="/icon1.png"
                        alt="Patshala Logo"
                        style={{ width: "30px", height: "30px", objectFit: "contain" }}
                    />
                    <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: "1rem", sm: "1.2rem" } }}>
                        PATSHALA <span style={{ color: "#FF9839" }}>ADMIN</span>
                    </Typography>
                </Box>

                {/* ডেস্কটপ ভিউ */}
                {!isMobile ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Chip
                            icon={<SecurityIcon sx={{ color: "#4ade80 !important" }} />}
                            label={`Master: ${storedUser.name || "Super Admin"}`}
                            sx={{ bgcolor: "rgba(74, 222, 128, 0.14)", color: "#86efac", fontWeight: 700 }}
                        />
                        <Button
                            startIcon={<ArrowBackIcon />}
                            onClick={() => navigate("/home")}
                            sx={{
                                color: "#38bdf8",
                                bgcolor: "rgba(56, 189, 248, 0.1)",
                                border: "1px solid rgba(56, 189, 248, 0.3)",
                                borderRadius: "10px",
                                px: 2,
                                py: 0.75,
                                textTransform: "none",
                                fontWeight: 700,
                                "&:hover": { bgcolor: "rgba(56, 189, 248, 0.2)" }
                            }}
                        >
                            Back to Dashboard
                        </Button>
                    </Box>
                ) : (
                    /* মোবাইল ভিউ: থ্রি-ডট (⋮) ও স্পষ্ট কাটার (✕) বাটন */
                    <Box sx={{ position: "relative", zIndex: 10002 }}>
                        <IconButton
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label={mobileMenuOpen ? "Close Menu" : "Open Menu"}
                            sx={{
                                color: mobileMenuOpen ? "#fca5a5" : "#ffffff",
                                bgcolor: mobileMenuOpen ? "rgba(239, 68, 68, 0.22)" : "rgba(255, 255, 255, 0.08)",
                                border: mobileMenuOpen ? "1px solid #ef4444" : "1px solid rgba(255, 255, 255, 0.2)",
                                borderRadius: "12px",
                                p: 1
                            }}
                        >
                            {mobileMenuOpen ? <CloseIcon /> : <MoreVertIcon />}
                        </IconButton>

                        {mobileMenuOpen && (
                            <>
                                <Box
                                    onClick={() => setMobileMenuOpen(false)}
                                    sx={{
                                        position: "fixed",
                                        inset: 0,
                                        bgcolor: "rgba(0, 0, 0, 0.6)",
                                        zIndex: 9998
                                    }}
                                />
                                <Box sx={{
                                    position: "fixed",
                                    top: "70px",
                                    left: "14px",
                                    right: "14px",
                                    bgcolor: "rgba(13, 17, 23, 0.98)",
                                    backdropFilter: "blur(20px)",
                                    border: "1px solid rgba(255, 152, 57, 0.4)",
                                    borderRadius: "16px",
                                    p: 1.5,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 1,
                                    zIndex: 9999,
                                    boxShadow: "0 20px 45px rgba(0, 0, 0, 0.9)"
                                }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 0.8, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                                        <Chip
                                            size="small"
                                            icon={<SecurityIcon sx={{ color: "#4ade80 !important", fontSize: 15 }} />}
                                            label={`Master: ${storedUser.name || "Super Admin"}`}
                                            sx={{ bgcolor: "rgba(74, 222, 128, 0.14)", color: "#86efac", fontWeight: 700 }}
                                        />
                                        <Button
                                            size="small"
                                            onClick={() => setMobileMenuOpen(false)}
                                            sx={{
                                                bgcolor: "rgba(239, 68, 68, 0.16)",
                                                border: "1px solid rgba(239, 68, 68, 0.45)",
                                                color: "#fca5a5",
                                                borderRadius: "8px",
                                                px: 1.2,
                                                py: 0.25,
                                                fontSize: "0.75rem",
                                                fontWeight: 700,
                                                textTransform: "none"
                                            }}
                                        >
                                            ✕ Close
                                        </Button>
                                    </Box>

                                    <Button
                                        fullWidth
                                        startIcon={<ArrowBackIcon sx={{ color: "#38bdf8" }} />}
                                        onClick={() => { setMobileMenuOpen(false); navigate("/home"); }}
                                        sx={{
                                            justifyContent: "flex-start",
                                            color: "#f8fafc",
                                            bgcolor: "rgba(56, 189, 248, 0.1)",
                                            textTransform: "none",
                                            fontWeight: 600,
                                            borderRadius: "10px",
                                            py: 1.1
                                        }}
                                    >
                                        Back to Dashboard
                                    </Button>

                                    <Button
                                        fullWidth
                                        startIcon={<HomeIcon sx={{ color: "#FF9839" }} />}
                                        onClick={() => { setMobileMenuOpen(false); navigate("/"); }}
                                        sx={{
                                            justifyContent: "flex-start",
                                            color: "#f8fafc",
                                            bgcolor: "rgba(255, 152, 57, 0.1)",
                                            textTransform: "none",
                                            fontWeight: 600,
                                            borderRadius: "10px",
                                            py: 1.1
                                        }}
                                    >
                                        Go to Landing Page
                                    </Button>
                                </Box>
                            </>
                        )}
                    </Box>
                )}
            </Box>

            <Container maxWidth="lg" sx={{ mt: { xs: 2.5, md: 4 }, px: { xs: 2, sm: 3 } }}>
                {/* Metrics Cards */}
                <Grid container spacing={2} sx={{ mb: 3.5 }}>
                    <Grid item xs={6} sm={3}>
                        <Card sx={{ bgcolor: "rgba(17, 24, 39, 0.9)", color: "#fff", border: "1px solid rgba(56, 189, 248, 0.25)", borderRadius: 3 }}>
                            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        TOTAL USERS
                                    </Typography>
                                    <PeopleIcon sx={{ color: "#38bdf8", fontSize: 20 }} />
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 800, color: "#38bdf8", mt: 1, fontSize: { xs: "1.6rem", sm: "2.1rem" } }}>
                                    {users.length}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                        <Card sx={{ bgcolor: "rgba(17, 24, 39, 0.9)", color: "#fff", border: "1px solid rgba(255, 152, 57, 0.25)", borderRadius: 3 }}>
                            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        SESSIONS
                                    </Typography>
                                    <VideoCallIcon sx={{ color: "#FF9839", fontSize: 20 }} />
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 800, color: "#FF9839", mt: 1, fontSize: { xs: "1.6rem", sm: "2.1rem" } }}>
                                    {meetings.length}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                        <Card sx={{ bgcolor: "rgba(17, 24, 39, 0.9)", color: "#fff", border: "1px solid rgba(239, 68, 68, 0.25)", borderRadius: 3 }}>
                            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        BLOCKED
                                    </Typography>
                                    <BlockIcon sx={{ color: "#f87171", fontSize: 20 }} />
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 800, color: "#f87171", mt: 1, fontSize: { xs: "1.6rem", sm: "2.1rem" } }}>
                                    {blockedCount}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                        <Card sx={{ bgcolor: "rgba(17, 24, 39, 0.9)", color: "#fff", border: "1px solid rgba(74, 222, 128, 0.25)", borderRadius: 3 }}>
                            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        3D LABS
                                    </Typography>
                                    <AdminPanelSettingsIcon sx={{ color: "#4ade80", fontSize: 20 }} />
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 800, color: "#4ade80", mt: 1, fontSize: { xs: "1.6rem", sm: "2.1rem" } }}>
                                    Active
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                {/* Global Announcement Control */}
                <Paper sx={{
                    p: { xs: 2, sm: 3 },
                    mb: 3.5,
                    bgcolor: "rgba(17, 24, 39, 0.9)",
                    color: "#fff",
                    borderRadius: 3,
                    border: "1px solid rgba(255,255,255,0.08)"
                }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                        <CampaignIcon sx={{ color: "#FF9839" }} />
                        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: "1rem", sm: "1.2rem" } }}>
                            Global Announcement (সব ইউজারের ড্যাশবোর্ডে নোটিশ দিন)
                        </Typography>
                    </Box>
                    <Box sx={{
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        gap: 1.5
                    }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="যেমন: আগামীকাল রাত ৯টায় Cardiology 3D Live Class অনুষ্ঠিত হবে..."
                            value={announcement}
                            onChange={(e) => setAnnouncement(e.target.value)}
                            sx={{
                                flex: 1,
                                input: { color: "#fff" },
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: "10px",
                                    "& fieldset": { borderColor: "rgba(255,255,255,0.2)" }
                                }
                            }}
                        />
                        <Button
                            variant="contained"
                            onClick={handlePublishAnnouncement}
                            sx={{
                                bgcolor: "#FF9839",
                                fontWeight: 700,
                                textTransform: "none",
                                borderRadius: "10px",
                                px: 3,
                                py: 1,
                                whiteSpace: "nowrap",
                                width: { xs: "100%", sm: "auto" },
                                "&:hover": { bgcolor: "#e07b18" }
                            }}
                        >
                            Publish Notice
                        </Button>
                    </Box>
                </Paper>

                {/* All Users Master Section */}
                <Paper sx={{
                    p: { xs: 2, sm: 3 },
                    bgcolor: "rgba(17, 24, 39, 0.9)",
                    color: "#fff",
                    borderRadius: 3,
                    border: "1px solid rgba(255,255,255,0.08)"
                }}>
                    <Box sx={{
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        justifyContent: "space-between",
                        alignItems: { xs: "stretch", sm: "center" },
                        gap: 1.5,
                        mb: 2.5
                    }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}>
                            All Platform Users &amp; Access Control ({filteredUsers.length})
                        </Typography>

                        <TextField
                            size="small"
                            placeholder="Search name or username..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                                    </InputAdornment>
                                )
                            }}
                            sx={{
                                minWidth: { xs: "100%", sm: "260px" },
                                input: { color: "#fff" },
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: "10px",
                                    bgcolor: "rgba(255,255,255,0.04)",
                                    "& fieldset": { borderColor: "rgba(255,255,255,0.16)" }
                                }
                            }}
                        />
                    </Box>

                    {/* মোবাইল স্ক্রিনে কার্ড ভিউ (কোনো হরাইজন্টাল স্ক্রল ছাড়াই সব বাটন পরিষ্কার দেখাবে) */}
                    {isMobile ? (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                            {filteredUsers.map((u) => (
                                <Box
                                    key={u._id}
                                    sx={{
                                        p: 2,
                                        borderRadius: "14px",
                                        bgcolor: "rgba(9, 13, 22, 0.85)",
                                        border: "1px solid rgba(255, 255, 255, 0.08)"
                                    }}
                                >
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, mb: 1.2 }}>
                                        <Box>
                                            <Typography sx={{ fontWeight: 700, fontSize: "1rem", color: "#f8fafc" }}>
                                                {u.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                                                @{u.username}
                                            </Typography>
                                        </Box>

                                        <Box sx={{ display: "flex", gap: 0.7, flexWrap: "wrap", justifyContent: "flex-end" }}>
                                            <Chip
                                                size="small"
                                                label={u.role === "superadmin" ? "SUPER ADMIN" : "USER"}
                                                sx={{
                                                    bgcolor: u.role === "superadmin" ? "rgba(255, 152, 57, 0.2)" : "rgba(56, 189, 248, 0.15)",
                                                    color: u.role === "superadmin" ? "#FF9839" : "#38bdf8",
                                                    fontWeight: 700,
                                                    fontSize: "0.7rem"
                                                }}
                                            />
                                            <Chip
                                                size="small"
                                                label={u.isBlocked ? "Blocked" : "Active"}
                                                sx={{
                                                    bgcolor: u.isBlocked ? "rgba(239, 68, 68, 0.2)" : "rgba(74, 222, 128, 0.16)",
                                                    color: u.isBlocked ? "#f87171" : "#4ade80",
                                                    fontWeight: 700,
                                                    fontSize: "0.7rem"
                                                }}
                                            />
                                        </Box>
                                    </Box>

                                    <Divider sx={{ my: 1.2, borderColor: "rgba(255,255,255,0.07)" }} />

                                    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            onClick={() => handleRoleToggle(u)}
                                            sx={{
                                                textTransform: "none",
                                                borderColor: "#38bdf8",
                                                color: "#7dd3fc",
                                                fontSize: "0.75rem",
                                                borderRadius: "8px",
                                                py: 0.7
                                            }}
                                        >
                                            {u.role === "superadmin" ? "Demote User" : "Make Admin"}
                                        </Button>

                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={u.isBlocked ? <CheckCircleIcon /> : <BlockIcon />}
                                            onClick={() => handleBlockToggle(u)}
                                            sx={{
                                                textTransform: "none",
                                                borderColor: u.isBlocked ? "#4ade80" : "#f59e0b",
                                                color: u.isBlocked ? "#4ade80" : "#fbbf24",
                                                fontSize: "0.75rem",
                                                borderRadius: "8px",
                                                py: 0.7
                                            }}
                                        >
                                            {u.isBlocked ? "Unblock" : "Block"}
                                        </Button>

                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<DeleteOutlineIcon />}
                                            onClick={() => handleDeleteUser(u)}
                                            sx={{
                                                gridColumn: "span 2",
                                                textTransform: "none",
                                                borderColor: "rgba(239, 68, 68, 0.45)",
                                                color: "#f87171",
                                                fontSize: "0.75rem",
                                                borderRadius: "8px",
                                                py: 0.7
                                            }}
                                        >
                                            Delete Account
                                        </Button>
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    ) : (
                        /* ডেস্কটপ ও ট্যাবলেট স্ক্রিনে প্রফেশনাল টেবিল ভিউ */
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow sx={{ "& th": { color: "#94a3b8", fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.1)" } }}>
                                        <TableCell>Full Name</TableCell>
                                        <TableCell>Username</TableCell>
                                        <TableCell>Role</TableCell>
                                        <TableCell>Account Status</TableCell>
                                        <TableCell align="right">Super Admin Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredUsers.map((u) => (
                                        <TableRow key={u._id} sx={{ "& td": { color: "#e2e8f0", borderBottom: "1px solid rgba(255,255,255,0.06)" } }}>
                                            <TableCell sx={{ fontWeight: 600 }}>{u.name}</TableCell>
                                            <TableCell>@{u.username}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    label={u.role === "superadmin" ? "SUPER ADMIN" : "USER"}
                                                    sx={{
                                                        bgcolor: u.role === "superadmin" ? "rgba(255, 152, 57, 0.2)" : "rgba(56, 189, 248, 0.15)",
                                                        color: u.role === "superadmin" ? "#FF9839" : "#38bdf8",
                                                        fontWeight: 700
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    label={u.isBlocked ? "Blocked" : "Active"}
                                                    sx={{
                                                        bgcolor: u.isBlocked ? "rgba(239, 68, 68, 0.2)" : "rgba(74, 222, 128, 0.16)",
                                                        color: u.isBlocked ? "#f87171" : "#4ade80",
                                                        fontWeight: 700
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        onClick={() => handleRoleToggle(u)}
                                                        sx={{ textTransform: "none", borderColor: "#38bdf8", color: "#7dd3fc", fontSize: "0.75rem" }}
                                                    >
                                                        {u.role === "superadmin" ? "Demote to User" : "Make Super Admin"}
                                                    </Button>

                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={u.isBlocked ? <CheckCircleIcon /> : <BlockIcon />}
                                                        onClick={() => handleBlockToggle(u)}
                                                        sx={{
                                                            textTransform: "none",
                                                            borderColor: u.isBlocked ? "#4ade80" : "#f59e0b",
                                                            color: u.isBlocked ? "#4ade80" : "#fbbf24",
                                                            fontSize: "0.75rem"
                                                        }}
                                                    >
                                                        {u.isBlocked ? "Unblock" : "Block"}
                                                    </Button>

                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleDeleteUser(u)}
                                                        sx={{ color: "#f87171" }}
                                                        title="Delete User"
                                                    >
                                                        <DeleteOutlineIcon fontSize="small" />
                                                    </IconButton>
                                                </Box>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            </Container>

            <Snackbar
                open={alertInfo.open}
                autoHideDuration={3500}
                onClose={() => setAlertInfo({ ...alertInfo, open: false })}
                anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            >
                <Alert severity={alertInfo.severity} variant="filled">
                    {alertInfo.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}