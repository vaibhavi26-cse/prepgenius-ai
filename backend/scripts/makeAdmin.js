import dotenv from "dotenv";
import dns from "node:dns";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

dotenv.config();
dns.setDefaultResultOrder("ipv4first");

const [email, password] = process.argv.slice(2);

await mongoose.connect(process.env.MONGO_URI);

if (!email) {
  // no arguments: list everyone
  const all = await User.find().select("name email isAdmin");
  console.log(`Total users in this database: ${all.length}`);
  all.forEach((u) =>
    console.log(`${u.isAdmin ? "[ADMIN]" : "       "} ${u.name} <${u.email}>`)
  );
} else if (!password) {
  console.log("Usage: node scripts/makeAdmin.js email password");
} else {
  const hash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });
  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      { $set: { password: hash, isAdmin: true } }
    );
    console.log(`✅ Updated ${email}: password reset and set as admin.`);
  } else {
    await User.create({ name: "Admin", email, password: hash, isAdmin: true });
    console.log(`✅ Created new admin ${email}.`);
  }
}

await mongoose.disconnect();
process.exit(0);