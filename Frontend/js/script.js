
const API_BASE_URL = "http://localhost:5000/api";

// Get an HTML element using its ID.
const getElement = (id) => document.getElementById(id);

// Display a message inside an HTML element.
function showMessage(elementId, message, isSuccess = false) {
    const element = getElement(elementId);

    // Stop if the message element does not exist.
    if (!element) return;

    // Display the message with the appropriate color.
    element.textContent = message;
    element.className = isSuccess
        ? "mt-3 text-success"
        : "mt-3 text-danger";
}

// Send an API request to the backend.
async function apiRequest(endpoint, options = {}) {
    // Send the request to the backend.
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    // Read the response returned by the backend.
    const data = await response.json();

    // Handle unsuccessful responses.
    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    // Return the backend response.
    return data;
}

// Get the saved login token.
function getToken() {
    return localStorage.getItem("gpiwToken");
}

// Get the saved student information.
function getSavedUser() {
    const user = localStorage.getItem("gpiwUser");

    // Return saved user information if available.
    return user ? JSON.parse(user) : null;
}

// Save login information in the browser.
function saveLogin(data) {
    // Save the authentication token.
    localStorage.setItem("gpiwToken", data.token);

    // Save the logged-in user's information.
    localStorage.setItem("gpiwUser", JSON.stringify(data.student));
}

// Clear saved login information.
function clearLogin() {
    localStorage.removeItem("gpiwToken");
    localStorage.removeItem("gpiwUser");
}

// Register a new student.
const registerForm = getElement("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        // Stop the browser from refreshing the page.
        event.preventDefault();

        // Display a temporary message.
        showMessage("registerMessage", "Creating your account...");

        // Collect student registration information.
        const studentData = {
            studentName: getElement("registerStudentName").value.trim(),
            rollNumber: getElement("registerRollNumber").value.trim(),
            department: getElement("registerDepartment").value.trim(),
            course: getElement("registerCourse").value.trim(),
            semester: getElement("registerSemester").value,
            email: getElement("registerEmail").value.trim(),
            password: getElement("registerPassword").value
        };

        try {
            // Send student information to the registration API.
            const data = await apiRequest("/students/register", {
                method: "POST",
                body: JSON.stringify(studentData)
            });

            // Show the successful registration message.
            showMessage(
                "registerMessage",
                data.message || "Student registration successful.",
                true
            );

            // Clear the registration form.
            registerForm.reset();

        } catch (error) {
            // Display the registration error.
            showMessage("registerMessage", error.message);
        }
    });
}

// Log in an existing student or administrator.
const loginForm = getElement("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        // Stop the browser from refreshing the page.
        event.preventDefault();

        // Display a temporary message.
        showMessage("loginMessage", "Checking your login details...");

        // Collect login information.
        const loginData = {
            rollNumber: getElement("loginRollNumber").value.trim(),
            password: getElement("loginPassword").value
        };

        try {
            // Send login information to the login API.
            const data = await apiRequest("/students/login", {
                method: "POST",
                body: JSON.stringify(loginData)
            });

            // Save the returned token and user information.
            saveLogin(data);

            // Display the correct dashboard.
            displayDashboard(data.student);

            // Clear the login form.
            loginForm.reset();

        } catch (error) {
            // Display the login error.
            showMessage("loginMessage", error.message);
        }
    });
}

// Show the correct dashboard after login.
function displayDashboard(user) {
    // Hide the registration and login section.
    getElement("authSection").style.display = "none";

    // Check whether the logged-in user is an administrator.
    if (user.role === "admin") {
        // Show the administrator dashboard.
        getElement("adminDashboard").style.display = "block";

        // Hide the student dashboard.
        getElement("studentDashboard").style.display = "none";

        // Load all complaints for the administrator.
        loadAdminComplaints();

    } else {
        // Show the student dashboard.
        getElement("studentDashboard").style.display = "block";

        // Hide the administrator dashboard.
        getElement("adminDashboard").style.display = "none";

        // Display the student's name and department.
        getElement("studentWelcome").textContent =
            `Welcome, ${user.studentName}`;

        getElement("studentDetails").textContent =
            `${user.rollNumber} | ${user.department} | ${user.semester}`;

        // Load the student's complaints.
        loadStudentComplaints();
    }
}

// Send an authenticated request to the backend.
async function authenticatedRequest(endpoint, options = {}) {
    // Get the saved authentication token.
    const token = getToken();

    // Stop if the user is not logged in.
    if (!token) {
        throw new Error("Please login first.");
    }

    // Send the request with the authentication token.
    return apiRequest(endpoint, {
        ...options,
        headers: {
            ...(options.headers || {}),
            Authorization: `Bearer ${token}`
        }
    });
}

// Submit a new student complaint.
const complaintForm = getElement("complaintForm");

if (complaintForm) {
    complaintForm.addEventListener("submit", async (event) => {
        // Stop the browser from refreshing the page.
        event.preventDefault();

        // Display a temporary message.
        showMessage("complaintMessage", "Submitting your complaint...");

        // Collect complaint information.
        const complaintData = {
            category: getElement("complaintCategory").value,
            subject: getElement("complaintSubject").value.trim(),
            description: getElement("complaintDescription").value.trim()
        };

        try {
            // Submit the complaint to the authenticated API.
            const data = await authenticatedRequest("/complaints", {
                method: "POST",
                body: JSON.stringify(complaintData)
            });

            // Display the successful submission message.
            showMessage(
                "complaintMessage",
                data.message || "Complaint submitted successfully.",
                true
            );

            // Clear the complaint form.
            complaintForm.reset();

            // Refresh the student's complaint list.
            loadStudentComplaints();

        } catch (error) {
            // Display the complaint submission error.
            showMessage("complaintMessage", error.message);
        }
    });
}

// Load complaints belonging to the logged-in student.
async function loadStudentComplaints() {
    // Get the complaint table body.
    const table = getElement("studentComplaintsTable");

    // Stop if the table does not exist.
    if (!table) return;

    try {
        // Request only the logged-in student's complaints.
        const data = await authenticatedRequest("/complaints/my");

        // Get the complaints returned by the backend.
        const complaints = data.complaints || data;

        // Clear the existing table rows.
        table.innerHTML = "";

        // Display a message if there are no complaints.
        if (!Array.isArray(complaints) || complaints.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-secondary py-4">
                        You have not submitted any complaints yet.
                    </td>
                </tr>
            `;
            return;
        }

        // Create a table row for every complaint.
        complaints.forEach((complaint) => {
            const row = document.createElement("tr");

            // Create the complaint subject cell.
            const subjectCell = document.createElement("td");
            subjectCell.textContent = complaint.subject;

            // Create the category cell.
            const categoryCell = document.createElement("td");
            categoryCell.textContent = complaint.category;

            // Create the submission date cell.
            const dateCell = document.createElement("td");
            dateCell.textContent = new Date(
                complaint.submissionDate
            ).toLocaleDateString();

            // Create the status cell.
            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className = "status-badge";
            statusBadge.textContent = complaint.status;

            statusCell.appendChild(statusBadge);

            // Add all cells to the table row.
            row.append(subjectCell, categoryCell, dateCell, statusCell);

            // Add the row to the table.
            table.appendChild(row);
        });

    } catch (error) {
        // Display an error inside the complaint table.
        table.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-danger py-4">
                    ${error.message}
                </td>
            </tr>
        `;
    }
}

// Load all complaints for the administrator.
async function loadAdminComplaints() {
    const table = getElement("adminComplaintsTable");
    if (!table) return;

    const statuses = ["Pending", "Under Review", "In Progress", "Resolved", "Rejected"];

    try {
        const data = await authenticatedRequest("/complaints");
        const complaints = data.complaints || data;
        table.innerHTML = "";

        if (!Array.isArray(complaints) || complaints.length === 0) {
            table.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">No complaints are available.</td></tr>';
            return;
        }

        complaints.forEach((complaint) => {
            const row = document.createElement("tr");
            [complaint.studentName, complaint.rollNumber, complaint.subject, complaint.category, complaint.status].forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = value || "—";
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            actionCell.className = "admin-action-cell";

            const statusSelect = document.createElement("select");
            statusSelect.className = "form-select form-select-sm mb-2";
            statusSelect.setAttribute("aria-label", "Complaint status");
            statuses.forEach((status) => {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status === "Resolved" ? "Complete (Resolved)" : status;
                option.selected = status === complaint.status;
                statusSelect.appendChild(option);
            });

            const departmentInput = document.createElement("input");
            departmentInput.type = "text";
            departmentInput.className = "form-control form-control-sm mb-2";
            departmentInput.placeholder = "Assigned department";
            departmentInput.value = complaint.assignedDepartment || "";
            departmentInput.setAttribute("aria-label", "Assigned department");

            const remarksInput = document.createElement("textarea");
            remarksInput.className = "form-control form-control-sm mb-2";
            remarksInput.rows = 2;
            remarksInput.placeholder = "Admin remarks";
            remarksInput.value = complaint.adminRemarks || "";
            remarksInput.setAttribute("aria-label", "Admin remarks");

            const saveButton = document.createElement("button");
            saveButton.type = "button";
            saveButton.className = "btn btn-teal btn-sm me-2 mb-2";
            saveButton.textContent = "Save Update";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "btn btn-outline-danger btn-sm mb-2";
            deleteButton.textContent = "Delete";

            const feedback = document.createElement("small");
            feedback.className = "d-block";
            feedback.setAttribute("role", "status");

            saveButton.addEventListener("click", async () => {
                saveButton.disabled = true;
                feedback.className = "d-block text-secondary";
                feedback.textContent = "Saving...";
                try {
                    await authenticatedRequest(`/complaints/${encodeURIComponent(complaint._id)}/status`, {
                        method: "PATCH",
                        body: JSON.stringify({
                            status: statusSelect.value,
                            assignedDepartment: departmentInput.value.trim(),
                            adminRemarks: remarksInput.value.trim()
                        })
                    });
                    feedback.className = "d-block text-success";
                    feedback.textContent = "Complaint updated successfully.";
                    await loadAdminComplaints();
                } catch (error) {
                    feedback.className = "d-block text-danger";
                    feedback.textContent = error.message;
                    saveButton.disabled = false;
                }
            });

            deleteButton.addEventListener("click", async () => {
                if (!window.confirm("Are you sure you want to permanently delete this complaint?")) return;
                deleteButton.disabled = true;
                feedback.className = "d-block text-secondary";
                feedback.textContent = "Deleting...";
                try {
                    await authenticatedRequest(`/complaints/${encodeURIComponent(complaint._id)}`, { method: "DELETE" });
                    await loadAdminComplaints();
                } catch (error) {
                    feedback.className = "d-block text-danger";
                    feedback.textContent = error.message;
                    deleteButton.disabled = false;
                }
            });

            actionCell.append(statusSelect, departmentInput, remarksInput, saveButton, deleteButton, feedback);
            row.appendChild(actionCell);
            table.appendChild(row);
        });
    } catch (error) {
        table.innerHTML = "";
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.className = "text-center text-danger py-4";
        cell.textContent = error.message;
        row.appendChild(cell);
        table.appendChild(row);
    }
}

// Refresh the student's complaint list.
const refreshButton = getElement("refreshComplaints");

if (refreshButton) {
    refreshButton.addEventListener("click", loadStudentComplaints);
}

// Log out the student.
const studentLogout = getElement("studentLogout");

if (studentLogout) {
    studentLogout.addEventListener("click", () => {
        // Remove saved login information.
        clearLogin();

        // Reload the page to show the login forms.
        window.location.reload();
    });
}

// Log out the administrator.
const adminLogout = getElement("adminLogout");

if (adminLogout) {
    adminLogout.addEventListener("click", () => {
        // Remove saved login information.
        clearLogin();

        // Reload the page to show the login forms.
        window.location.reload();
    });
}

// Restore an existing login when the dashboard opens.
document.addEventListener("DOMContentLoaded", () => {
    // Get the saved user information.
    const user = getSavedUser();

    // Check whether a token and user information exist.
    if (getToken() && user) {
        // Display the appropriate dashboard.
        displayDashboard(user);
    }
});