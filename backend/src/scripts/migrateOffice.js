import dotenv from "dotenv";
import { connectDB } from "../config/db.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";

dotenv.config();

const NEW_OFFICE = "Jenkintown, PA 19046";
const LEGACY_OFFICE = /lahore|pakistan|\bLHR\b/i;

async function migrateOffice() {
  await connectDB();

  const users = await User.updateMany({ office: LEGACY_OFFICE }, { $set: { office: NEW_OFFICE } });
  const tickets = await Ticket.updateMany({ office: LEGACY_OFFICE }, { $set: { office: NEW_OFFICE } });

  // eslint-disable-next-line no-console
  console.log(`Office updated -> users: ${users.modifiedCount}, tickets: ${tickets.modifiedCount}`);
  process.exit(0);
}

migrateOffice().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Office migration failed:", error.message);
  process.exit(1);
});
