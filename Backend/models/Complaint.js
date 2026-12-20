
const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true
    },

    studentName: {
        type: String,
        required: true
    },

    rollNumber: {
        type: String,
        required: true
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
        required: true
    },

    category: {
        type: String,
        enum: [
            "Academic Issues",
            "Teachers / Staff Related Issues",
            "Classroom and Laboratory Facilities",
            "Electricity and Water Supply",
            "Hostel Issues",
            "Transport Issues",
            "Examination and Results",
            "Other Complaints"
        ],
        required: true
    },

    subject: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    submissionDate: {
        type: Date,
        default: Date.now
    },

    supportingDocument: {
        type: String,
        default: ""
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Under Review",
            "In Progress",
            "Resolved",
            "Rejected"
        ],
        default: "Pending"
    },

    assignedDepartment: {
        type: String,
        default: ""
    },

    adminRemarks: {
        type: String,
        default: ""
    },

    feedback: {
        type: String,
        default: ""
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Complaint", complaintSchema);
