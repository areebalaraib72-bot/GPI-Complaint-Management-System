
// Import the JWT package to verify authentication tokens
const jwt = require("jsonwebtoken");

// Create middleware to verify logged-in users
const verifyToken = (req, res, next) => {
    // Get the authorization header from the request
    const authHeader = req.headers.authorization;

    // Check whether the authorization header exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        // Stop the request if the token is missing
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    // Extract the token from the authorization header
    const token = authHeader.split(" ")[1];

    try {
        // Verify the token using the secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach the verified user information to the request
        req.user = decoded;

        // Continue to the next middleware or route
        next();

    } catch (error) {
        // Reject the request if the token is invalid or expired
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
};

// Create middleware to allow only administrators
const verifyAdmin = (req, res, next) => {
    // Check whether the logged-in user has the admin role
    if (req.user.role !== "admin") {
        // Reject access for users who are not administrators
        return res.status(403).json({
            message: "Access denied. Admin only."
        });
    }

    // Allow the administrator to continue
    next();
};

// Export both authentication middleware functions
module.exports = { verifyToken, verifyAdmin };
