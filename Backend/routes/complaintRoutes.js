
// Import Express to create complaint API routes.
const express = require("express");

// Import the Complaint model to manage complaints in MongoDB.
const Complaint = require("../models/Complaint");

// Import the Student model to get authenticated student details.
const Student = require("../models/Student");

// Import authentication middleware.
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

// Create an Express router.
const router = express.Router();

// Define all allowed complaint categories.
const complaintCategories = [
    "Academic Issues",
    "Teachers / Staff Related Issues",
    "Classroom and Laboratory Facilities",
    "Electricity and Water Supply",
    "Hostel Issues",
    "Transport Issues",
    "Examination and Results",
    "Other Complaints"
];

// Define all allowed complaint statuses.
const complaintStatuses = [
    "Pending",
    "Under Review",
    "In Progress",
    "Resolved",
    "Rejected"
];

// Allow only authenticated students to access student complaint routes.
const verifyStudent = (req, res, next) => {
    // Check whether the logged-in user's role is student.
    if (req.user.role !== "student") {
        return res.status(403).json({
            message: "Access denied. Students only."
        });
    }

    // Continue if the user is a student.
    next();
};

// Create a new complaint for the logged-in student.
router.post("/", verifyToken, verifyStudent, async (req, res) => {
    try {
        // Get the complaint information from the request body.
        const { category, subject, description, supportingDocument } = req.body;

        // Check whether all required complaint fields are provided.
        if (!category || !subject || !description) {
            return res.status(400).json({
                message: "Category, subject and description are required."
            });
        }

        // Check whether the selected category is allowed.
        if (!complaintCategories.includes(category)) {
            return res.status(400).json({
                message: "Please select a valid complaint category."
            });
        }

        // Find the student using the ID stored in the login token.
        const student = await Student.findById(req.user.id);

        // Stop if the student account no longer exists.
        if (!student) {
            return res.status(404).json({
                message: "Student account not found."
            });
        }

        // Create the complaint using verified student information.
        const newComplaint = new Complaint({
            student: student._id,
            studentName: student.studentName,
            rollNumber: student.rollNumber,
            department: student.department,
            course: student.course,
            semester: student.semester,
            category: category,
            subject: subject.trim(),
            description: description.trim(),
            supportingDocument: supportingDocument || ""
        });

        // Save the complaint in MongoDB.
        await newComplaint.save();

        // Return the newly created complaint.
        return res.status(201).json({
            message: "Complaint submitted successfully.",
            complaint: newComplaint
        });

    } catch (error) {
        // Return an error if complaint submission fails.
        return res.status(500).json({
            message: "Complaint submission failed.",
            error: error.message
        });
    }
});

// Get complaints belonging only to the logged-in student.
router.get("/my", verifyToken, verifyStudent, async (req, res) => {
    try {
        // Find complaints using the authenticated student's ID.
        const complaints = await Complaint.find({
            student: req.user.id
        }).sort({ submissionDate: -1 });

        // Return the student's complaints.
        return res.status(200).json({
            message: "Your complaints retrieved successfully.",
            complaints: complaints
        });

    } catch (error) {
        // Return an error if complaints cannot be retrieved.
        return res.status(500).json({
            message: "Unable to retrieve your complaints.",
            error: error.message
        });
    }
});

// Allow administrators to view all student complaints.
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
    try {
        // Retrieve all complaints, showing the newest first.
        const complaints = await Complaint.find().sort({
            submissionDate: -1
        });

        // Return all complaints to the administrator.
        return res.status(200).json({
            message: "All complaints retrieved successfully.",
            totalComplaints: complaints.length,
            complaints: complaints
        });

    } catch (error) {
        // Return an error if complaints cannot be retrieved.
        return res.status(500).json({
            message: "Unable to retrieve complaints.",
            error: error.message
        });
    }
});

// Allow administrators to update complaint status and remarks.
router.patch("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
    try {
        // Get the new status, assigned department and remarks.
        const { status, assignedDepartment, adminRemarks } = req.body;

        // Check whether the supplied status is valid.
        if (!complaintStatuses.includes(status)) {
            return res.status(400).json({
                message: "Please provide a valid complaint status."
            });
        }

        // Find the complaint using its MongoDB ID.
        const complaint = await Complaint.findById(req.params.id);

        // Return an error if the complaint does not exist.
        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        // Update the complaint status.
        complaint.status = status;

        // Update the assigned department if provided.
        if (assignedDepartment !== undefined) {
            complaint.assignedDepartment = typeof assignedDepartment === "string" ? assignedDepartment.trim() : "";
        }

        // Update the administrator's remarks if provided.
        if (adminRemarks !== undefined) {
            complaint.adminRemarks = typeof adminRemarks === "string" ? adminRemarks.trim() : "";
        }

        // Save the updated complaint in MongoDB.
        await complaint.save();

        // Return the updated complaint.
        return res.status(200).json({
            message: "Complaint updated successfully.",
            complaint: complaint
        });

    } catch (error) {
        // Handle invalid MongoDB complaint IDs.
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID."
            });
        }

        // Return an error if the update fails.
        return res.status(500).json({
            message: "Complaint update failed.",
            error: error.message
        });
    }
});


// Allow administrators to permanently delete a complaint.
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const deletedComplaint = await Complaint.findByIdAndDelete(req.params.id);

        if (!deletedComplaint) {
            return res.status(404).json({ message: "Complaint not found." });
        }

        return res.status(200).json({
            message: "Complaint deleted successfully.",
            complaintId: deletedComplaint._id
        });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid complaint ID." });
        }
        return res.status(500).json({
            message: "Complaint deletion failed.",
            error: error.message
        });
    }
});

// Allow students to submit feedback after complaint resolution.
router.patch("/:id/feedback", verifyToken, verifyStudent, async (req, res) => {
    try {
        // Get feedback text from the request body.
        const { feedback } = req.body;

        // Check whether feedback has been provided.
        if (typeof feedback !== "string" || !feedback.trim()) {
            return res.status(400).json({
                message: "Please provide your feedback."
            });
        }

        // Find the complaint belonging to this student.
        const complaint = await Complaint.findOne({
            _id: req.params.id,
            student: req.user.id
        });

        // Return an error if the complaint does not belong to this student.
        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        // Allow feedback only after the complaint is resolved.
        if (complaint.status !== "Resolved") {
            return res.status(400).json({
                message: "Feedback is allowed only for resolved complaints."
            });
        }

        // Prevent students from submitting feedback more than once.
        if (complaint.feedback.trim()) {
            return res.status(400).json({
                message: "Feedback has already been submitted."
            });
        }

        // Save the student's feedback.
        complaint.feedback = feedback.trim();

        // Update the complaint document in MongoDB.
        await complaint.save();

        // Return the updated complaint.
        return res.status(200).json({
            message: "Feedback submitted successfully.",
            complaint: complaint
        });

    } catch (error) {
        // Handle invalid MongoDB complaint IDs.
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID."
            });
        }

        // Return an error if feedback submission fails.
        return res.status(500).json({
            message: "Feedback submission failed.",
            error: error.message
        });
    }
});

// Export the router for use in server.js.
module.exports = router;
