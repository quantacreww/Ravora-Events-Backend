import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import QRCode from "qrcode";
import Booking from "../models/Booking.js";

import dotenv from "dotenv";
dotenv.config();

const router = express.Router();

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// 1️⃣ Create booking & Razorpay order
router.post("/create", async (req, res) => {
  try {
    const { name, email, phone, totalPeople, menuSelection, amount } = req.body;

    // Generate unique token
    const token = crypto.randomBytes(16).toString("hex");

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: amount, // in paise
      currency: "INR",
      receipt: token
    });

    // Create booking in DB with pending status
    const booking = new Booking({
      name,
      email,
      phone,
      totalPeople,
      menuSelection,
      amount,
      token,
      orderId: order.id
    });

    await booking.save();

    res.json({ order, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// 2️⃣ Verify payment & generate QR
router.post("/verify", async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;

    // 1️⃣ Verify payment signature
    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(orderId + "|" + paymentId)
      .digest("hex");

    if (generated_signature !== signature) {
      return res.status(400).json({ status: "Payment verification failed" });
    }

    // 2️⃣ Find the booking by orderId
    const booking = await Booking.findOne({ orderId });
    if (!booking) return res.status(404).json({ status: "Booking not found" });

    // 3️⃣ Update booking status & paymentId
    booking.status = "paid";
    booking.paymentId = paymentId;

    // 4️⃣ Generate unique token in backend
    if (!booking.token) {
      booking.token = crypto.randomBytes(8).toString("hex"); // 16-character hex token
    }

    // 5️⃣ Generate QR code linking to frontend route
    const qrData = `${process.env.FRONTEND_URL}/booking/${booking.token}`;
    booking.qrCode = await QRCode.toDataURL(qrData);

    await booking.save();

    res.json({ status: "Booking confirmed", qrCode: booking.qrCode, token: booking.token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Verification failed" });
  }
});

// 3️⃣ Get booking by token (QR scan)
// 3️⃣ Get booking by token (QR scan) WITHOUT changing status
router.get("/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const booking = await Booking.findOne({ token });

    if (!booking) return res.status(404).json({ status: "Booking not found" });

    // Do NOT change status here
    res.json({ status: "Booking found", booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});


// 4️⃣ Mark booking as used manually (admin/venue)
// 4️⃣ Mark booking as used manually (admin)
router.post("/mark-used/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const booking = await Booking.findOne({ token });
    if (!booking) return res.status(404).json({ status: "Booking not found" });

    if (booking.status === "used") {
      return res.status(400).json({ status: "Booking already marked as used" });
    }

    booking.status = "used";
    booking.scannedAt = new Date();
    await booking.save();

    res.json({ status: "Booking marked as used manually", booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});



export default router;
