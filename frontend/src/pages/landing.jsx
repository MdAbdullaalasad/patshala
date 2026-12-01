import React from 'react';
import { useNavigate } from 'react-router-dom';
import "../App.css";

export default function LandingPage() {
    const navigate = useNavigate();

    const handleSignIn = () => {
        navigate("/auth?mode=signin");
    };

    const handleSignUp = () => {
        navigate("/auth?mode=signup");
    };

    return (
        <div className="landingPageContainer" style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "radial-gradient(circle at 15% 20%, #131c31 0%, #090d16 55%, #05070c 100%)",
            color: "#ffffff"
        }}>
            {/* 🌐 প্রিমিয়াম ন্যাভিগেশন বার — শুধুমাত্র Sign In ও Sign Up */}
            <nav style={{
                padding: "18px 6%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(14px)",
                background: "rgba(9, 13, 22, 0.78)",
                position: "sticky",
                top: 0,
                zIndex: 100
            }}>
                <div className="navHeader" onClick={() => navigate("/")} style={{ cursor: "pointer" }}>
                    <h2 className="brandLogoHeading" style={{ display: "flex", alignItems: "center", gap: "12px", margin: 0 }}>
                        <img
                            src="/icon1.png"
                            alt="Patshala Logo"
                            className="brandLogoImg"
                        />
                        Patshala
                    </h2>
                </div>

                {/* ডান কোণায় Sign In ও Sign Up বাটন */}
                <div className="navlist" style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <button
                        onClick={handleSignIn}
                        style={{
                            background: "transparent",
                            color: "#f8fafc",
                            border: "1px solid rgba(255, 255, 255, 0.28)",
                            padding: "10px 22px",
                            borderRadius: "10px",
                            fontSize: "0.95rem",
                            fontWeight: "600",
                            cursor: "pointer",
                            transition: "all 0.25s ease"
                        }}
                        onMouseOver={(e) => {
                            e.currentTarget.style.borderColor = "#FF9839";
                            e.currentTarget.style.color = "#FF9839";
                        }}
                        onMouseOut={(e) => {
                            e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.28)";
                            e.currentTarget.style.color = "#f8fafc";
                        }}
                    >
                        Sign In
                    </button>

                    <button
                        onClick={handleSignUp}
                        style={{
                            background: "linear-gradient(135deg, #FF9839 0%, #f97316 100%)",
                            color: "#ffffff",
                            border: "none",
                            padding: "10px 24px",
                            borderRadius: "10px",
                            fontSize: "0.95rem",
                            fontWeight: "700",
                            cursor: "pointer",
                            boxShadow: "0 6px 20px rgba(255, 152, 57, 0.35)",
                            transition: "transform 0.2s ease, box-shadow 0.2s ease"
                        }}
                        onMouseOver={(e) => {
                            e.currentTarget.style.transform = "translateY(-1px)";
                            e.currentTarget.style.boxShadow = "0 8px 25px rgba(255, 152, 57, 0.5)";
                        }}
                        onMouseOut={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = "0 6px 20px rgba(255, 152, 57, 0.35)";
                        }}
                    >
                        Sign Up
                    </button>
                </div>
            </nav>

            {/* 🚀 মেইন হিরো সেকশন */}
            <div className="landingMainContainer" style={{
                padding: "50px 6%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "40px",
                flexWrap: "wrap"
            }}>
                <div className="heroContent" style={{ flex: "1 1 460px", maxWidth: "580px" }}>
                    <div style={{
                        display: "inline-block",
                        padding: "6px 14px",
                        borderRadius: "20px",
                        background: "rgba(56, 189, 248, 0.12)",
                        border: "1px solid rgba(56, 189, 248, 0.3)",
                        color: "#38bdf8",
                        fontSize: "0.85rem",
                        fontWeight: "600",
                        marginBottom: "18px"
                    }}>
                        ✨ Smart Video Classroom &amp; AI X-Ray Mirror
                    </div>

                    <h1 className="heroTitle" style={{ fontSize: "clamp(2.3rem, 4vw, 3.6rem)", lineHeight: 1.15, marginBottom: "20px" }}>
                        <span className="gradientText" style={{ color: "#FF9839" }}>Connect</span> with your loved Ones
                    </h1>

                    <p className="heroDescription" style={{ color: "#94a3b8", fontSize: "1.08rem", lineHeight: 1.7, marginBottom: "32px" }}>
                        Cover a distance by Patshala Video Call. Seamless, high-quality video communication, live AI X-Ray anatomy overlay, and instant PDF dialogue summaries for students and educators.
                    </p>

                    <div className="ctaButtonWrapper" style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                        <button
                            onClick={handleSignUp}
                            style={{
                                background: "linear-gradient(135deg, #FF9839 0%, #ea580c 100%)",
                                color: "#fff",
                                border: "none",
                                padding: "14px 32px",
                                borderRadius: "12px",
                                fontSize: "1.05rem",
                                fontWeight: "700",
                                cursor: "pointer",
                                boxShadow: "0 10px 25px rgba(255, 152, 57, 0.35)"
                            }}
                        >
                            Create Free Account
                        </button>

                        <button
                            onClick={handleSignIn}
                            style={{
                                background: "rgba(255, 255, 255, 0.05)",
                                color: "#f8fafc",
                                border: "1px solid rgba(255, 255, 255, 0.2)",
                                padding: "14px 30px",
                                borderRadius: "12px",
                                fontSize: "1.05rem",
                                fontWeight: "600",
                                cursor: "pointer"
                            }}
                        >
                            Sign In
                        </button>
                    </div>

                    {/* ৩টি মূল ফিচার হাইলাইট */}
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: "14px",
                        marginTop: "40px",
                        paddingTop: "24px",
                        borderTop: "1px solid rgba(255, 255, 255, 0.08)"
                    }}>
                        <div>
                            <h4 style={{ margin: "0 0 4px 0", color: "#38bdf8", fontSize: "0.95rem" }}>🦴 Live AI X-Ray</h4>
                            <p style={{ margin: 0, color: "#64748b", fontSize: "0.82rem" }}>Skull, Hand &amp; Skeleton Overlay</p>
                        </div>
                        <div>
                            <h4 style={{ margin: "0 0 4px 0", color: "#FF9839", fontSize: "0.95rem" }}>🎥 HD WebRTC</h4>
                            <p style={{ margin: 0, color: "#64748b", fontSize: "0.82rem" }}>Crystal-Clear Video &amp; Screen Share</p>
                        </div>
                        <div>
                            <h4 style={{ margin: "0 0 4px 0", color: "#4ade80", fontSize: "0.95rem" }}>📄 PDF Summary</h4>
                            <p style={{ margin: 0, color: "#64748b", fontSize: "0.82rem" }}>Auto Dialogue &amp; Audio History</p>
                        </div>
                    </div>
                </div>

                <div className="heroImageWrapper" style={{ flex: "1 1 420px", display: "flex", justifyContent: "center" }}>
                    <img
                        className="heroImage"
                        src="/mobile.png"
                        alt="Patshala Video Interface"
                        style={{
                            maxWidth: "100%",
                            borderRadius: "22px",
                            border: "1px solid rgba(56, 189, 248, 0.25)",
                            boxShadow: "0 25px 60px rgba(0, 0, 0, 0.7)"
                        }}
                    />
                </div>
            </div>

            {/* 🦶 ফুটার */}
            <footer className="landingFooter" style={{
                padding: "20px",
                textAlign: "center",
                borderTop: "1px solid rgba(255, 255, 255, 0.07)",
                color: "#64748b",
                fontSize: "0.9rem"
            }}>
                <p style={{ margin: 0 }}>© {new Date().getFullYear()} <strong style={{ color: "#cbd5e1" }}>Patshala</strong>. All rights reserved.</p>
            </footer>
        </div>
    );
}