import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Box, Container, Typography, Grid, Card, CardContent, Button,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, Chip, TextField, Snackbar, Alert, IconButton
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
import server from '../environment';

export default function SuperAdminPanel() {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");

    const [users, setUsers] = useState([]);
    const [meetings, setMeetings] = useState([]);
    const [announcement, setAnnouncement] = useState(localStorage.getItem("patshala_announcement") || "");
    const [alertInfo, setAlertInfo] = useState({ open: false, msg: "", severity: "success" });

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
            showNotice("রোল আপডেট ব্যর্থ হয়েছে", "error");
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
            showNotice(nextBlockState ? `${targetUser.name} ব্লক করা হয়েছে` : `${targetUser.name} আনব্লক করা হয়েছে`);
            fetchAdminData();
        } catch (err) {
            showNotice("অ্যাকশন ব্যর্থ হয়েছে", "error");
        }
    };

    const handleDeleteUser = async (targetUser) => {
        if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${targetUser.name}" অ্যাকাউন্টটি স্থায়ীভাবে ডিলিট করতে চান?`)) return;
        try {
            await axios.post(`${server}/api/v1/users/admin/delete_user`, {
                token,
                targetUserId: targetUser._id
            });
            showNotice("ইউজার স্থায়ীভাবে ডিলিট করা হয়েছে", "warning");
            fetchAdminData();
        } catch (err) {
            showNotice("ডিলিট ব্যর্থ হয়েছে", "error");
        }
    };

    const handlePublishAnnouncement = () => {
        localStorage.setItem("patshala_announcement", announcement.trim());
        showNotice(announcement.trim() ? "গ্লোবাল নোটিশ পাবলিশ করা হয়েছে!" : "নোটিশ মুছে ফেলা হয়েছে।");
    };

    return (
        <Box sx={{ minHeight: "100vh", bgcolor: "#070b14", color: "#f8fafc", pb: 8 }}>
            {/* Top Navigation Bar */}
            <Box sx={{
                px: { xs: 2, md: 5 },
                py: 2,
                bgcolor: "rgba(15, 23, 42, 0.92)",
                borderBottom: "1px solid rgba(255, 152, 57, 0.28)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                zIndex: 50
            }}>
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate("/home")}
                    sx={{ color: "#38bdf8", textTransform: "none", fontWeight: 700 }}
                >
                    Back to Dashboard
                </Button>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <AdminPanelSettingsIcon sx={{ color: "#FF9839", fontSize: 28 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        PATSHALA <span style={{ color: "#FF9839" }}>SUPER ADMIN</span>
                    </Typography>
                </Box>

                <Chip
                    icon={<SecurityIcon sx={{ color: "#4ade80 !important" }} />}
                    label={`Master: ${storedUser.name || "Super Admin"}`}
                    sx={{ bgcolor: "rgba(74, 222, 128, 0.14)", color: "#86efac", fontWeight: 700 }}
                />
            </Box>

            <Container maxWidth="lg" sx={{ mt: 4 }}>
                {/* Metrics Cards */}
                <Grid container spacing={3} sx={{ mb: 4 }}>
                    <Grid item xs={12} sm={4}>
                        <Card sx={{ bgcolor: "#111827", color: "#fff", border: "1px solid rgba(56, 189, 248, 0.25)", borderRadius: 3 }}>
                            <CardContent>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="overline" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        TOTAL REGISTERED USERS
                                    </Typography>
                                    <PeopleIcon sx={{ color: "#38bdf8" }} />
                                </Box>
                                <Typography variant="h3" sx={{ fontWeight: 800, color: "#38bdf8", mt: 1 }}>
                                    {users.length}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} sm={4}>
                        <Card sx={{ bgcolor: "#111827", color: "#fff", border: "1px solid rgba(255, 152, 57, 0.25)", borderRadius: 3 }}>
                            <CardContent>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="overline" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        TOTAL CLASSROOM SESSIONS
                                    </Typography>
                                    <VideoCallIcon sx={{ color: "#FF9839" }} />
                                </Box>
                                <Typography variant="h3" sx={{ fontWeight: 800, color: "#FF9839", mt: 1 }}>
                                    {meetings.length}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} sm={4}>
                        <Card sx={{ bgcolor: "#111827", color: "#fff", border: "1px solid rgba(74, 222, 128, 0.25)", borderRadius: 3 }}>
                            <CardContent>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="overline" sx={{ color: "#94a3b8", fontWeight: 700 }}>
                                        3D MEDICAL LABS
                                    </Typography>
                                    <AdminPanelSettingsIcon sx={{ color: "#4ade80" }} />
                                </Box>
                                <Typography variant="h3" sx={{ fontWeight: 800, color: "#4ade80", mt: 1 }}>
                                    Active
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                {/* Global Announcement Control */}
                <Paper sx={{ p: 3, mb: 4, bgcolor: "#111827", color: "#fff", borderRadius: 3, border: "1px solid rgba(255,255,255,0.08)" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                        <CampaignIcon sx={{ color: "#FF9839" }} />
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            Global Announcement (সব ইউজারের ড্যাশবোর্ডে নোটিশ দিন)
                        </Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="যেমন: আগামীকাল রাত ৯টায় Cardiology 3D Live Class অনুষ্ঠিত হবে..."
                            value={announcement}
                            onChange={(e) => setAnnouncement(e.target.value)}
                            sx={{
                                flex: 1,
                                input: { color: "#fff" },
                                "& .MuiOutlinedInput-root": {
                                    "& fieldset": { borderColor: "rgba(255,255,255,0.2)" }
                                }
                            }}
                        />
                        <Button
                            variant="contained"
                            onClick={handlePublishAnnouncement}
                            sx={{ bgcolor: "#FF9839", fontWeight: 700, textTransform: "none", px: 3, "&:hover": { bgcolor: "#e07b18" } }}
                        >
                            Publish Notice
                        </Button>
                    </Box>
                </Paper>

                {/* All Users Master Table */}
                <Paper sx={{ p: 3, bgcolor: "#111827", color: "#fff", borderRadius: 3, border: "1px solid rgba(255,255,255,0.08)" }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                        All Platform Users &amp; Access Control ({users.length})
                    </Typography>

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
                                {users.map((u) => (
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
                </Paper>
            </Container>

            <Snackbar
                open={alertInfo.open}
                autoHideDuration={3500}
                onClose={() => setAlertInfo({ ...alertInfo, open: false })}
            >
                <Alert severity={alertInfo.severity} variant="filled">
                    {alertInfo.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}