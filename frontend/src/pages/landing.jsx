import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import "../App.css";

export default function LandingPage() {
    const navigate = useNavigate();
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (!mobile) setMenuOpen(false);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const handleSignIn = () => {
        setMenuOpen(false);
        navigate("/auth?mode=signin");
    };

    const handleSignUp = () => {
        setMenuOpen(false);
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
            {/* প্রিমিয়াম ন্যাভিগেশন বার */}
            <nav style={{
                padding: "16px 6%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(14px)",
                background: "rgba(9, 13, 22, 0.85)",
                position: "sticky",
                top: 0,
                zIndex: 100
            }}>
                <div className="navHeader" onClick={() => navigate("/")} style={{ cursor: "pointer" }}>
                    <h2 className="brandLogoHeading" style={{ display: "flex", alignItems: "center", gap: "10px", margin: 0 }}>
                        <img
                            src="/icon1.png"
                            alt="Patshala Logo"
                            className="brandLogoImg"
                        />
                        Patshala
                    </h2>
                </div>

                {/* ডেস্কটপে সরাসরি বাটন, মোবাইলে সবসময় থ্রি-ডট (⋮) মেনু */}
                {!isMobile ? (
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
                                cursor: "pointer"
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
                                boxShadow: "0 6px 20px rgba(255, 152, 57, 0.35)"
                            }}
                        >
                            Sign Up
                        </button>
                    </div>
                ) : (
                    <div style={{ position: "relative" }}>
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            aria-label="Menu"
                            style={{
                                width: "40px",
                                height: "40px",
                                borderRadius: "12px",
                                border: "1px solid rgba(255, 255, 255, 0.2)",
                                background: menuOpen ? "rgba(255, 152, 57, 0.22)" : "rgba(255, 255, 255, 0.07)",
                                color: "#ffffff",
                                fontSize: "20px",
                                fontWeight: "bold",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer"
                            }}
                        >
                            {menuOpen ? "✕" : "⋮"}
                        </button>

                        {menuOpen && (
                            <div style={{
                                position: "fixed",
                                top: "68px",
                                right: "14px",
                                left: "14px",
                                background: "rgba(13, 17, 23, 0.97)",
                                backdropFilter: "blur(20px)",
                                border: "1px solid rgba(255, 152, 57, 0.35)",
                                borderRadius: "16px",
                                padding: "14px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "10px",
                                zIndex: 9999,
                                boxShadow: "0 20px 45px rgba(0, 0, 0, 0.85)"
                            }}>
                                <button
                                    type="button"
                                    onClick={handleSignIn}
                                    style={{
                                        width: "100%",
                                        background: "rgba(255, 255, 255, 0.06)",
                                        color: "#f8fafc",
                                        border: "1px solid rgba(255, 255, 255, 0.2)",
                                        padding: "12px",
                                        borderRadius: "10px",
                                        fontSize: "0.95rem",
                                        fontWeight: "600",
                                        cursor: "pointer"
                                    }}
                                >
                                    Sign In
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSignUp}
                                    style={{
                                        width: "100%",
                                        background: "linear-gradient(135deg, #FF9839 0%, #f97316 100%)",
                                        color: "#ffffff",
                                        border: "none",
                                        padding: "12px",
                                        borderRadius: "10px",
                                        fontSize: "0.95rem",
                                        fontWeight: "700",
                                        cursor: "pointer"
                                    }}
                                >
                                    Sign Up
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </nav>

            {/* মেইন হিরো সেকশন */}
            <div className="landingMainContainer" style={{
                padding: "40px 6%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "36px",
                flexWrap: "wrap"
            }}>
                <div className="heroContent" style={{ flex: "1 1 420px", maxWidth: "580px" }}>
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

                    <h1 className="heroTitle" style={{ fontSize: "clamp(2.1rem, 4vw, 3.6rem)", lineHeight: 1.15, marginBottom: "20px" }}>
                        <span className="gradientText" style={{ color: "#FF9839" }}>Connect</span> with your loved Ones
                    </h1>

                    <p className="heroDescription" style={{ color: "#94a3b8", fontSize: "1.05rem", lineHeight: 1.7, marginBottom: "28px" }}>
                        Cover a distance by Patshala Video Call. Seamless, high-quality video communication, live AI X-Ray anatomy overlay, and instant PDF dialogue summaries for students and educators.
                    </p>

                    <div className="ctaButtonWrapper" style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                        <button
                            onClick={handleSignUp}
                            style={{
                                background: "linear-gradient(135deg, #FF9839 0%, #ea580c 100%)",
                                color: "#fff",
                                border: "none",
                                padding: "14px 30px",
                                borderRadius: "12px",
                                fontSize: "1rem",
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
                                padding: "14px 28px",
                                borderRadius: "12px",
                                fontSize: "1rem",
                                fontWeight: "600",
                                cursor: "pointer"
                            }}
                        >
                            Sign In
                        </button>
                    </div>

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: "14px",
                        marginTop: "36px",
                        paddingTop: "22px",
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

                <div className="heroImageWrapper" style={{ flex: "1 1 360px", display: "flex", justifyContent: "center" }}>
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

            {/* ফুটার */}
            <footer className="landingFooter" style={{
                padding: "18px",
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