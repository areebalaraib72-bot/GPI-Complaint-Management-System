
const express = require("express");
const router = express.Router();
const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register a new student.
router.post("/register", async (req, res) => {
    try {
        const {
            studentName,
            rollNumber,
            department,
            course,
            semester,
            email,
            password
        } = req.body;

        if (!studentName || !rollNumber || !department ||
            !course || !semester || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        const existingStudent = await Student.findOne({
            $or: [{ rollNumber }, { email }]
        });

        if (existingStudent) {
            return res.status(400).json({
                message: "Student already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newStudent = new Student({
            studentName,
            rollNumber,
            department,
            course,
            semester,
            email,
            password: hashedPassword,
            role: "student"
        });

        await newStudent.save();

        res.status(201).json({
            message: "Registration successful."
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed.",
            error: error.message
        });
    }
});

// Log in a student or administrator.
router.post("/login", async (req, res) => {
    try {
        const { rollNumber, password } = req.body;

        const student = await Student.findOne({ rollNumber });

        if (!student) {
            return res.status(400).json({
                message: "Invalid roll number or password."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            student.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid roll number or password."
            });
        }

        // Create a signed authentication token.
        const token = jwt.sign(
            {
                id: student._id.toString(),
                role: student.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful.",
            token,
            student: {
                id: student._id,
                studentName: student.studentName,
                rollNumber: student.rollNumber,
                department: student.department,
                course: student.course,
                semester: student.semester,
                role: student.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed.",
            error: error.message
        });
    }
});

module.exports = router;
