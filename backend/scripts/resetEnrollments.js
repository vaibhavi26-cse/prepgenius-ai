import dotenv from "dotenv";
import dns from "dns";
import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";

dotenv.config();
dns.setDefaultResultOrder("ipv4first");

await mongoose.connect(process.env.MONGO_URI);
const r = await Enrollment.deleteMany({});
console.log(`Removed ${r.deletedCount} enrollments`);
await mongoose.disconnect();