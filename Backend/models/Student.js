
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({

    studentName: {
        type: String,
        required: true,
        trim: true
    },

    rollNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    department: {
        type: String,
        required: true
    },

    course: {
        type: String,
        required: true
    },

    semester: {
        type: Number,
        required: true,
        min: 1
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ["student", "admin"],
        default: "student"
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Student", studentSchema);
