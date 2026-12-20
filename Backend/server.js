
// Import the Express package
const express = require("express");

// Import the Mongoose package
const mongoose = require("mongoose");

// Import the CORS package
const cors = require("cors");

// Import the dotenv package
require("dotenv").config();

// Create an Express application
const app = express();

// Enable CORS for frontend communication
app.use(cors());

// Enable JSON data parsing
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        // Display a message after successful database connection
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        // Display an error if database connection fails
        console.log("MongoDB connection error:", error);
    });

// Import student routes
const studentRoutes = require("./routes/studentRoutes");

// Import complaint routes
const complaintRoutes = require("./routes/complaintRoutes");

// Check whether the student routes are valid Express functions.
console.log("Student Routes:", typeof studentRoutes);

// Check whether the complaint routes are valid Express functions.
console.log("Complaint Routes:", typeof complaintRoutes);
// Connect student routes to the application
app.use("/api/students", studentRoutes);

// Connect complaint routes to the application
app.use("/api/complaints", complaintRoutes);

// Define the server port
const PORT = process.env.PORT || 5000;

// Start the server
app.listen(PORT, () => {
    // Display the server running message
    console.log(`Server running on port ${PORT}`);
});
