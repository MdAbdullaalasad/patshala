import { Router } from "express";
import {
    addToHistory,
    forgotPassword,
    getUserHistory,
    login,
    register,
    getAdminOverview,
    updateUserByAdmin,
    deleteUserByAdmin
} from "../controllers/user.controller.js";

const router = Router();

router.route("/login").post(login);
router.route("/register").post(register);
router.route("/forgot_password").post(forgotPassword);
router.route("/add_to_activity").post(addToHistory);
router.route("/get_all_activity").get(getUserHistory);

// Super Admin Routes
router.route("/admin/overview").get(getAdminOverview);
router.route("/admin/update_user").post(updateUserByAdmin);
router.route("/admin/delete_user").post(deleteUserByAdmin);

export default router;