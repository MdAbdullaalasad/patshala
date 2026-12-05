import mongoose, { Schema } from "mongoose";

const userScheme = new Schema(
    {
        name: { type: String, required: true },
        username: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        role: { type: String, enum: ["user", "superadmin"], default: "user" },
        isBlocked: { type: Boolean, default: false },
        token: { type: String }
    }
);

const User = mongoose.model("User", userScheme);

export { User };