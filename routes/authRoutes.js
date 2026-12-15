import express from "express";
import db from "../config/database.js";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";

import {
    isAlreadyLoggedIn,
    text
} from "./shared.js";

const router = express.Router();

const DUMMY_PASSWORD_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

const WINDOW_MINUTES = 15;
const WINDOW_LIMIT = 20;

const loginLimiter = rateLimit({
    windowMs: WINDOW_MINUTES * 60 * 1000,
    limit: WINDOW_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    message: `Terlalu banyak percobaan login. Silakan coba kembali setelah ${WINDOW_MINUTES} menit.`
});

router.get("/login", isAlreadyLoggedIn, (req, res) => {
    const expiredMessage = req.query.expired === "1"
        ? "Sesi Anda berakhir. Silakan login kembali."
        : "";

    res.render("login.ejs", {
        errorMessage: req.flash("error")[0] || expiredMessage,
        year: new Date().getFullYear()
    });
});


router.post("/login", loginLimiter, async (req, res) => {
  try {
    const username = text(req.body.username, 150);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    // ================================================== For Login ===========================================================
    const result = await db.query(
          "SELECT id, username, password, role FROM users WHERE username = $1",
          [username]
        );

    const user = result.rows[0];

    // Tetap jalankan bcrypt saat user tidak ada agar waktu respons sama
    // dan username yang valid tidak bisa ditebak dari selisih waktu.
    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.password : DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches) {
      req.flash("error", "Username atau password salah.");
      return res.redirect("/login");
    }
    
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error("Gagal membuat session baru:", sessionError);
        return res.status(500).send("Gagal membuat session login.");
      }

      const loginTimestamp = Date.now();

      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.role = user.role || "user";

      req.session.loginAt = loginTimestamp;
      req.session.lastActivityAt = loginTimestamp;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Gagal menyimpan session login:", saveError);
          return res.status(500).send("Gagal menyimpan session login.");
        }

        return res.redirect("/");
      });
    });
    // ===================================================== END ==============================================================
  } catch (err) {
    console.error("POST /login error:", err);
    res.status(500).send("Terjadi kesalahan saat login.");
  }
});


router.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send("Gagal logout.");
    res.clearCookie("connect.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/"
    });
    res.redirect("/login");
  });
});

export default router;