import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  totalPeople: Number,
  menuSelection: [
    { menuType: String, quantity: Number }
  ],
  amount: Number,
  token: { type: String, unique: true },
  qrCode: String,
  status: { type: String, default: "pending" }, // pending | paid | used
  scannedAt: Date,
  paymentId: String,
  orderId: String
}, { timestamps: true });

export default mongoose.model("Booking", bookingSchema);
