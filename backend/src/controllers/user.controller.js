import httpStatus from "http-status";
import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs"; // Render লিনাক্স সার্ভার সাপোর্টের জন্য bcryptjs ব্যবহার করা হয়েছে
import crypto from "crypto";
import { Meeting } from "../models/meeting.model.js";

// এখানে আপনার আসল ইউজারনেমটি দিন (যেটি দিয়ে আপনি লগইন করেন)
const MASTER_SUPERADMIN_USERNAME = "abdulla";

const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: "Please Provide" });
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });
        }

        if (user.isBlocked) {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Your account has been suspended by Super Admin." });
        }

        let isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (isPasswordCorrect) {
            let token = crypto.randomBytes(20).toString("hex");
            user.token = token;

            // মাস্টার ইউজারনেম হলে স্বয়ংক্রিয়ভাবে superadmin রোল নিশ্চিত করা
            if (user.username.toLowerCase() === MASTER_SUPERADMIN_USERNAME.toLowerCase()) {
                user.role = "superadmin";
            }

            await user.save();
            return res.status(httpStatus.OK).json({
                token: token,
                user: {
                    name: user.name,
                    username: user.username,
                    role: user.role
                }
            });
        } else {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" });
        }

    } catch (e) {
        return res.status(500).json({ message: `Something went wrong ${e}` });
    }
};

const register = async (req, res) => {
    const { name, username, password } = req.body;

    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(httpStatus.FOUND).json({ message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const assignedRole = username.toLowerCase() === MASTER_SUPERADMIN_USERNAME.toLowerCase() ? "superadmin" : "user";

        const newUser = new User({
            name: name,
            username: username,
            password: hashedPassword,
            role: assignedRole
        });

        await newUser.save();

        res.status(httpStatus.CREATED).json({ message: "User Registered" });

    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

// সরাসরি Username দিয়ে পাসওয়ার্ড পরিবর্তন
const forgotPassword = async (req, res) => {
    const { username, newPassword } = req.body;

    if (!username || !newPassword) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Please provide username and new password" });
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        return res.status(httpStatus.OK).json({ message: "Password updated successfully!" });
    } catch (e) {
        return res.status(500).json({ message: `Something went wrong ${e}` });
    }
};

const getUserHistory = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await User.findOne({ token: token });
        const meetings = await Meeting.find({ user_id: user.username });
        res.json(meetings);
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    try {
        const user = await User.findOne({ token: token });

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code
        });

        await newMeeting.save();

        res.status(httpStatus.CREATED).json({ message: "Added code to history" });
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

// ================= SUPER ADMIN APIs =================

const verifySuperAdmin = async (token) => {
    if (!token) return null;
    const admin = await User.findOne({ token });
    if (!admin || admin.role !== "superadmin") return null;
    return admin;
};

const getAdminOverview = async (req, res) => {
    const { token } = req.query;
    try {
        const admin = await verifySuperAdmin(token);
        if (!admin) return res.status(httpStatus.FORBIDDEN).json({ message: "Access Denied: Super Admin Only" });

        const users = await User.find({}, "-password -token").sort({ _id: -1 });
        const meetings = await Meeting.find({}).sort({ _id: -1 });

        return res.status(httpStatus.OK).json({
            totalUsers: users.length,
            totalMeetings: meetings.length,
            users,
            meetings
        });
    } catch (e) {
        return res.status(500).json({ message: `Error: ${e.message}` });
    }
};

const updateUserByAdmin = async (req, res) => {
    const { token, targetUserId, role, isBlocked } = req.body;
    try {
        const admin = await verifySuperAdmin(token);
        if (!admin) return res.status(httpStatus.FORBIDDEN).json({ message: "Access Denied: Super Admin Only" });

        const targetUser = await User.findById(targetUserId);
        if (!targetUser) return res.status(httpStatus.NOT_FOUND).json({ message: "Target user not found" });

        if (typeof role === "string") targetUser.role = role;
        if (typeof isBlocked === "boolean") targetUser.isBlocked = isBlocked;

        await targetUser.save();
        return res.status(httpStatus.OK).json({ message: "User updated successfully", user: targetUser });
    } catch (e) {
        return res.status(500).json({ message: `Error: ${e.message}` });
    }
};

const deleteUserByAdmin = async (req, res) => {
    const { token, targetUserId } = req.body;
    try {
        const admin = await verifySuperAdmin(token);
        if (!admin) return res.status(httpStatus.FORBIDDEN).json({ message: "Access Denied: Super Admin Only" });

        await User.findByIdAndDelete(targetUserId);
        return res.status(httpStatus.OK).json({ message: "User permanently deleted" });
    } catch (e) {
        return res.status(500).json({ message: `Error: ${e.message}` });
    }
};

export {
    login,
    register,
    forgotPassword,
    getUserHistory,
    addToHistory,
    getAdminOverview,
    updateUserByAdmin,
    deleteUserByAdmin
};