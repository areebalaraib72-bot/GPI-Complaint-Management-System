// Promote an existing registered account to administrator from the terminal.
// Run: node makeAdmin.js YOUR_ROLL_NUMBER
require("dotenv").config();
const mongoose = require("mongoose");
const Student = require("./models/Student");

async function makeAdmin() {
    const rollNumber = process.argv[2];
    if (!rollNumber) {
        console.error("Usage: node makeAdmin.js YOUR_ROLL_NUMBER");
        process.exitCode = 1;
        return;
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        const student = await Student.findOne({ rollNumber: rollNumber.trim() });
        if (!student) {
            console.error("No registered account found with that roll number.");
            process.exitCode = 1;
            return;
        }
        student.role = "admin";
        await student.save();
        console.log(`Administrator role assigned to ${student.rollNumber}.`);
        console.log("Log out and log in again so a fresh token receives the admin role.");
    } catch (error) {
        console.error("Admin setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect().catch(() => {});
    }
}

makeAdmin();
