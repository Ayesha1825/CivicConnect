
/* =========================================
   CIVICCONNECT ADMIN DASHBOARD
   JavaScript
========================================= */


/* 1. SELECT HTML ELEMENTS */

const sidebar = document.getElementById("adminSidebar");
const menuToggle = document.getElementById("menuToggle");

const navigationButtons = document.querySelectorAll(".nav-item");
const adminPages = document.querySelectorAll(".admin-page");

const pageHeading = document.getElementById("pageHeading");
const logoutButton = document.getElementById("logoutButton");

/* Add CSRF protection to admin requests */

async function secureFetch(url, options = {}) {

    const csrfResponse = await fetch("/api/admin/csrf");

    if (!csrfResponse.ok) {
        throw new Error("Unable to obtain security token.");
    }

    const csrfData = await csrfResponse.json();

    const headers = {
        ...(options.headers || {}),
        "X-CSRF-TOKEN": csrfData.token
    };

    return fetch(url, {
        ...options,
        headers: headers
    });
}


/* 2. SIDEBAR NAVIGATION */

function openAdminPage(pageId) {

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage || !selectedPage.classList.contains("admin-page")) {
        return;
    }

    // Hide all admin pages
    adminPages.forEach(function(page) {
        page.classList.remove("active");
    });

    // Show selected page
    selectedPage.classList.add("active");

    // Update selected sidebar button
    navigationButtons.forEach(function(button) {
        button.classList.remove("active");

        if (button.dataset.page === pageId) {
            button.classList.add("active");
        }
    });

    // Update page heading
    const selectedButton = document.querySelector(
        '.nav-item[data-page="' + pageId + '"]'
    );

    if (selectedButton) {
        const label = selectedButton.querySelector("span");

        pageHeading.textContent = label
            ? label.textContent
            : "Admin Dashboard";
    }

    // Close sidebar on mobile
    sidebar.classList.remove("open");

    // Load complaint information
    if (complaints.length > 0) {
        displayComplaints();
    }

    if (pageId === "feedback") {
        loadFeedback();
    }

    if (pageId === "archived") {
        loadArchivedComplaints();
    }
}


// Sidebar button events
navigationButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        const pageId = button.dataset.page;

        openAdminPage(pageId);

    });

});


// View All button
document.querySelectorAll("[data-open-page]").forEach(function(button) {

    button.addEventListener("click", function() {

        openAdminPage(button.dataset.openPage);

    });

});


/* 3. MOBILE SIDEBAR */

if (menuToggle) {

    menuToggle.addEventListener("click", function() {

        sidebar.classList.toggle("open");

    });

}


/* 4. ADMIN LOGOUT */

if (logoutButton) {

    logoutButton.addEventListener("click", async function() {

        const confirmed = confirm("Are you sure you want to logout?");

        if (!confirmed) {
            return;
        }

        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        try {

            const response = await secureFetch(
                "/api/admin/logout",
                {
                    method: "POST"
                }
            );

            if (!response.ok) {
                throw new Error("Unable to logout. Please try again.");
            }

            window.location.href = "/admin-login.html";

        } catch (error) {

            alert(error.message);

            logoutButton.disabled = false;
            logoutButton.textContent = "Logout";

        }

    });

}


/* 5. COMPLAINT DATA */

let complaints = [];

let archivedComplaints = [];

let resolutionChart = null;
let monthlyChart = null;
let analyticsChart = null;


/* Read values from the API response */

function getComplaintValue(complaint, possibleNames) {

    for (const name of possibleNames) {

        if (
            complaint[name] !== undefined &&
            complaint[name] !== null
        ) {
            return complaint[name];
        }

    }

    return "";

}

/* Get complaints that are not rejected or duplicate */

function getActiveComplaints() {

    return complaints.filter(function(item) {

        const verification =
            String(item.verificationStatus || "Pending Verification")
            .trim()
            .toLowerCase();

        return verification !== "duplicate" &&
               verification !== "rejected";

    });

}

/* Get complaint status */

function getStatus(complaint) {

    return String(
        getComplaintValue(complaint, ["status"])
    ).trim().toLowerCase();

}


/* Get complaint date */

function getComplaintDate(complaint) {

    return getComplaintValue(
        complaint,
        ["createdAt", "created_at", "createdDate"]
    );

}


/* Format date */

function formatDate(dateValue) {

    if (!dateValue) {
        return "Not available";
    }

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


/* 6. UPDATE SUMMARY CARDS */

function updateSummaryCards() {

    const activeComplaints = getActiveComplaints();

    const total = activeComplaints.length;

    const pending = activeComplaints.filter(function(item) {
        return getStatus(item) === "pending";
    }).length;

    const inProgress = activeComplaints.filter(function(item) {
        return getStatus(item) === "in progress";
    }).length;

    const resolved = activeComplaints.filter(function(item) {
        return getStatus(item) === "resolved";
    }).length;


    document.getElementById("totalComplaints").textContent = total;

    document.getElementById("pendingComplaints").textContent = pending;

    document.getElementById("progressComplaints").textContent = inProgress;

    document.getElementById("resolvedComplaints").textContent = resolved;


    const percentage = total === 0
        ? 0
        : Math.round((resolved / total) * 100);

    document.getElementById("resolvedPercentage").textContent =
        percentage + "%";

}


/* 7. CIRCULAR RESOLUTION CHART */

function createResolutionChart() {

    const activeComplaints = getActiveComplaints();

    const canvas = document.getElementById("resolutionChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const pending = activeComplaints.filter(function(item) {
        return getStatus(item) === "pending";
    }).length;

    const inProgress = activeComplaints.filter(function(item) {
        return getStatus(item) === "in progress";
    }).length;

    const resolved = activeComplaints.filter(function(item) {
        return getStatus(item) === "resolved";
    }).length;


    if (resolutionChart) {
        resolutionChart.destroy();
    }


    resolutionChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: [
                "Resolved",
                "In Progress",
                "Pending"
            ],

            datasets: [{

                data: [
                    resolved,
                    inProgress,
                    pending
                ],

                backgroundColor: [
                    "#239B58",
                    "#E99A20",
                    "#D93636"
                ],

                borderWidth: 0,
                hoverOffset: 7

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,
            cutout: "76%",

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    enabled: true
                }

            }

        }

    });

}


/* 8. MONTHLY COMPLAINT LINE GRAPH */

function createMonthlyChart() {

    const activeComplaints = getActiveComplaints();

    const canvas = document.getElementById("monthlyChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const selectedYear = Number(
        document.getElementById("yearFilter").value
    );

    const receivedData = Array(12).fill(0);
    const resolvedData = Array(12).fill(0);


    activeComplaints.forEach(function(item) {

        const date = new Date(getComplaintDate(item));

        if (
            isNaN(date.getTime()) ||
            date.getFullYear() !== selectedYear
        ) {
            return;
        }

        const month = date.getMonth();

        receivedData[month]++;

        if (getStatus(item) === "resolved") {
            resolvedData[month]++;
        }

    });


    if (monthlyChart) {
        monthlyChart.destroy();
    }


    monthlyChart = new Chart(canvas, {

        type: "line",

        data: {

            labels: [
                "Jan", "Feb", "Mar", "Apr",
                "May", "Jun", "Jul", "Aug",
                "Sep", "Oct", "Nov", "Dec"
            ],

            datasets: [

                {

                    label: "Complaints Received",

                    data: receivedData,

                    borderColor: "#7952C7",
                    backgroundColor: "rgba(121, 82, 199, 0.08)",

                    borderWidth: 3,
                    tension: 0.4,

                    pointRadius: 4,
                    pointHoverRadius: 7,

                    pointBackgroundColor: "#7952C7",

                    fill: false

                },

                {

                    label: "Complaints Resolved",

                    data: resolvedData,

                    borderColor: "#239B58",
                    backgroundColor: "rgba(35, 155, 88, 0.08)",

                    borderWidth: 3,
                    tension: 0.4,

                    pointRadius: 4,
                    pointHoverRadius: 7,

                    pointBackgroundColor: "#239B58",

                    fill: false

                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    },

                    grid: {
                        color: "#F0EEF4"
                    }

                },

                x: {

                    grid: {
                        display: false
                    }

                }

            }

        }

    });

}


/* 9. YEAR FILTER */

const yearFilter = document.getElementById("yearFilter");

if (yearFilter) {

    yearFilter.addEventListener("change", function() {

        createMonthlyChart();

    });

}


/* 10. CREATE TABLE CELL SAFELY */

function createCell(value) {

    const cell = document.createElement("td");

    cell.textContent = value || "Not available";

    return cell;

}


/* 11. CREATE STATUS LABEL */

function createStatusCell(status) {

    const cell = document.createElement("td");

    const badge = document.createElement("span");

    badge.classList.add("status-badge");

    const cleanStatus = status.toLowerCase();

    if (cleanStatus === "pending") {

        badge.classList.add("status-pending");

    } else if (cleanStatus === "in progress") {

        badge.classList.add("status-in-progress");

    } else if (cleanStatus === "resolved") {

        badge.classList.add("status-resolved");

    } else {

        badge.classList.add("status-verified");

    }

    badge.textContent = status || "Unknown";

    cell.appendChild(badge);

    return cell;

}


/* 12. DISPLAY RECENT COMPLAINTS */

function displayRecentComplaints() {

    const tbody = document.getElementById("recentComplaintsBody");

    tbody.replaceChildren();

    const recent = [...getActiveComplaints()].sort(function(a, b) {

        return new Date(getComplaintDate(b)) -
               new Date(getComplaintDate(a));

    }).slice(0, 5);


    if (recent.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No complaints available.";

        row.appendChild(cell);
        tbody.appendChild(row);

        return;

    }


    recent.forEach(function(item) {

        const row = document.createElement("tr");

        row.appendChild(createCell(
            getComplaintValue(item, ["complaintId", "complaint_id"])
        ));

        row.appendChild(createCell(item.title));

        row.appendChild(createCell(item.category));

        row.appendChild(createCell(
            formatDate(getComplaintDate(item))
        ));

        row.appendChild(createStatusCell(getStatus(item)));

        tbody.appendChild(row);

    });

}



/* 13. DISPLAY ALL COMPLAINTS */

function displayAllComplaints() {

    const tbody = document.getElementById("allComplaintsBody");
    tbody.replaceChildren();

    if (complaints.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 10;
        cell.textContent = "No complaints available.";

        row.appendChild(cell);
        tbody.appendChild(row);
        return;
    }

        const visibleComplaints = getActiveComplaints();

    if (visibleComplaints.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 10;
        cell.textContent = "No complaints available.";

        row.appendChild(cell);
        tbody.appendChild(row);
        return;
    }

    visibleComplaints.forEach(function(item) {

        const row = document.createElement("tr");

        const complaintId = getComplaintValue(
            item,
            ["complaintId", "complaint_id"]
        );

        const latitude = item.latitude;
        const longitude = item.longitude;

        row.appendChild(createCell(complaintId));
        row.appendChild(createCell(item.title));
        row.appendChild(createCell(item.category));
        row.appendChild(createCell(item.address));
        row.appendChild(createCell(
            formatDate(getComplaintDate(item))
        ));

        row.appendChild(createCell(
            latitude !== null && latitude !== undefined
                ? latitude
                : "Not available"
        ));

        row.appendChild(createCell(
            longitude !== null && longitude !== undefined
                ? longitude
                : "Not available"
        ));

        // Google Maps location link
        const mapCell = document.createElement("td");

        if (
            latitude !== null &&
            latitude !== undefined &&
            longitude !== null &&
            longitude !== undefined
        ) {
            const mapLink = document.createElement("a");

            mapLink.href =
                "https://www.google.com/maps?q=" +
                encodeURIComponent(latitude + "," + longitude);

            mapLink.textContent = "View Map";
            mapLink.target = "_blank";
            mapLink.rel = "noopener noreferrer";

            mapCell.appendChild(mapLink);

        } else {
            mapCell.textContent = "Location unavailable";
        }

        row.appendChild(mapCell);

        // PHOTO EVIDENCE
        const photoCell = document.createElement("td");

        if (item.photoPath) {

            const photoLink = document.createElement("a");

            photoLink.href =
                "/api/complaints/" +
                encodeURIComponent(complaintId) +
                "/photo";

            photoLink.target = "_blank";
            photoLink.rel = "noopener noreferrer";

            const photoImage = document.createElement("img");

            photoImage.src = photoLink.href;
            photoImage.alt = "Complaint photograph";
            photoImage.loading = "lazy";

            photoImage.style.width = "90px";
            photoImage.style.height = "70px";
            photoImage.style.objectFit = "cover";
            photoImage.style.borderRadius = "8px";
            photoImage.style.cursor = "pointer";

            photoImage.onerror = function() {
                photoCell.textContent = "Photo unavailable";
            };

            photoLink.appendChild(photoImage);
            photoCell.appendChild(photoLink);

        } else {

            photoCell.textContent = "No photo uploaded";
        }

        row.appendChild(photoCell);

        // Status dropdown and Save button
        const actionCell = document.createElement("td");

        const statusSelect = document.createElement("select");

        ["Pending", "In Progress", "Resolved"].forEach(
            function(status) {

                const option = document.createElement("option");

                option.value = status;
                option.textContent = status;

                if (
                    String(item.status).toLowerCase() ===
                    status.toLowerCase()
                ) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);
            }
        );

        const saveButton = document.createElement("button");

        saveButton.type = "button";
        saveButton.textContent = "Save";

        // Archive Complaint button
        const archiveButton = document.createElement("button");

        archiveButton.type = "button";
        archiveButton.textContent = "Archive";

        archiveButton.addEventListener("click", async function() {

            const confirmed = confirm(
                "Are you sure you want to archive this complaint?"
            );

            if (!confirmed) {
                return;
            }

            archiveButton.disabled = true;
            message.textContent = "Archiving complaint...";

            try {

                const response = await secureFetch(
                    "/api/complaints/" + encodeURIComponent(complaintId),
                    {
                        method: "DELETE"
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to archive complaint."
                    );
                }

                // Move the complaint into the archived list.
                archivedComplaints.push(item);

                // Remove it from active complaints.
                complaints = complaints.filter(function(complaint) {

                    return getComplaintValue(
                        complaint,
                        ["complaintId", "complaint_id"]
                    ) !== complaintId;

                });

                alert("Complaint archived successfully.");

                displayComplaints();
                createResolutionChart();
                createMonthlyChart();

            } catch (error) {

                message.textContent =
                    error.message || "Unable to archive complaint.";

                archiveButton.disabled = false;
            }
        });

        const message = document.createElement("p");

        saveButton.addEventListener("click", async function() {

            const newStatus = statusSelect.value;

            saveButton.disabled = true;
            message.textContent = "Saving...";

            try {

                const response = await secureFetch(
                    "/api/complaints/" +
                    encodeURIComponent(complaintId) +
                    "/status",
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            status: newStatus
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to update status."
                    );
                }

                Object.assign(item, result);

                message.textContent = "Status updated successfully.";

                displayComplaints();
                createResolutionChart();
                createMonthlyChart();

            } catch (error) {

                message.textContent =
                    error.message || "Something went wrong.";

            } finally {

                saveButton.disabled = false;
            }
        });

        actionCell.appendChild(statusSelect);
        actionCell.appendChild(saveButton);
        actionCell.appendChild(archiveButton);
        actionCell.appendChild(message);

        row.appendChild(actionCell);

        tbody.appendChild(row);
    });
}


/* VERIFICATION OF COMPLAINTS */

function displayVerificationComplaints() {

    const container = document.getElementById("verificationList");

    if (!container) {
        return;
    }

    container.replaceChildren();

    if (complaints.length === 0) {
        container.textContent = "No complaints available.";
        return;
    }

    complaints.forEach(function(item) {

        const card = document.createElement("div");
        card.className = "complaint-entry";

        const complaintId = getComplaintValue(
            item,
            ["complaintId", "complaint_id"]
        );

        const heading = document.createElement("h3");
        heading.textContent = item.title || "Untitled complaint";

        const idText = document.createElement("p");
        idText.textContent = "Complaint ID: " + complaintId;

        const category = document.createElement("p");
        category.textContent = "Category: " + (item.category || "Not available");

        const description = document.createElement("p");
        description.textContent = "Description: " +
            (item.description || "Not available");

        const address = document.createElement("p");
        address.textContent = "Address: " +
            (item.address || "Not available");

        const currentStatus = document.createElement("p");
        currentStatus.textContent = "Current progress: " +
            (item.status || "Pending");

        card.appendChild(heading);
        card.appendChild(idText);
        card.appendChild(category);
        card.appendChild(description);
        card.appendChild(address);
        card.appendChild(currentStatus);

        // Display photograph if available
        if (item.photoPath) {

            const photo = document.createElement("img");

            photo.src = "/api/complaints/" +
                encodeURIComponent(complaintId) + "/photo";

            photo.alt = "Complaint evidence";
            photo.loading = "lazy";
            photo.style.width = "150px";
            photo.style.height = "110px";
            photo.style.objectFit = "cover";
            photo.style.borderRadius = "8px";

            card.appendChild(photo);

        } else {

            const noPhoto = document.createElement("p");
            noPhoto.textContent = "No photograph uploaded.";
            card.appendChild(noPhoto);
        }

        // Verification decision
        const label = document.createElement("label");
        label.textContent = "Verification Decision:";

        const decisionSelect = document.createElement("select");

        const decisions = [
            "Pending Verification",
            "Verified",
            "Needs More Information",
            "Duplicate",
            "Rejected"
        ];

        decisions.forEach(function(decision) {

            const option = document.createElement("option");

            option.value = decision;
            option.textContent = decision;

            if (
                (item.verificationStatus || "Pending Verification")
                === decision
            ) {
                option.selected = true;
            }

            decisionSelect.appendChild(option);
        });

        // Reason for the decision
        const reasonLabel = document.createElement("label");
        reasonLabel.textContent = "Admin Reason:";

        const reasonInput = document.createElement("textarea");

        reasonInput.placeholder =
            "Enter the reason for this verification decision...";

        reasonInput.value = item.verificationReason || "";
        reasonInput.rows = 3;
        reasonInput.maxLength = 1000;

        const saveButton = document.createElement("button");

        saveButton.type = "button";
        saveButton.textContent = "Save Verification";

        const message = document.createElement("p");

        saveButton.addEventListener("click", async function() {

            const verificationStatus = decisionSelect.value;
            const verificationReason = reasonInput.value.trim();

            if (
                (
                    verificationStatus === "Duplicate" ||
                    verificationStatus === "Rejected"
                ) &&
                !verificationReason
            ) {

                message.textContent =
                    "Please enter a reason for this decision.";

                return;
            }

            saveButton.disabled = true;
            message.textContent = "Saving verification...";

            try {

                const response = await secureFetch(
                    "/api/complaints/" +
                    encodeURIComponent(complaintId) +
                    "/verification",
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            verificationStatus: verificationStatus,
                            verificationReason: verificationReason
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to save verification."
                    );
                }

                Object.assign(item, result);

                message.textContent =
                    "Verification decision saved successfully.";

                displayComplaints();

            } catch (error) {

                message.textContent =
                    error.message || "Something went wrong.";

            } finally {

                saveButton.disabled = false;
            }
        });

        card.appendChild(label);
        card.appendChild(decisionSelect);
        card.appendChild(reasonLabel);
        card.appendChild(reasonInput);
        card.appendChild(saveButton);
        card.appendChild(message);

        container.appendChild(card);

    });
}


/* 14. DISPLAY STATUS-WISE COMPLAINTS */

function displayComplaintList(elementId, requiredStatus) {

    const container = document.getElementById(elementId);

    if (!container) {
        return;
    }

    container.replaceChildren();

    const filtered = getActiveComplaints().filter(function(item) {

        return getStatus(item) === requiredStatus;

    });


    if (filtered.length === 0) {

        container.textContent = "No " + requiredStatus +
            " complaints available.";

        return;

    }


    filtered.forEach(function(item) {

        const card = document.createElement("div");

        card.className = "complaint-entry";

        const heading = document.createElement("strong");

        heading.textContent = getComplaintValue(
            item,
            ["complaintId", "complaint_id"]
        );

        const title = document.createElement("p");

        title.textContent = item.title || "Untitled complaint";

        const address = document.createElement("p");

        address.textContent = item.address || "Address unavailable";

        card.appendChild(heading);
        card.appendChild(title);
        card.appendChild(address);
        card.appendChild(createStatusCell(getStatus(item)));

        container.appendChild(card);

    });

}


/* ARCHIVED COMPLAINTS */

async function loadArchivedComplaints() {

    const container = document.getElementById("archivedList");

    if (!container) {
        return;
    }

    container.textContent = "Loading archived complaints...";

    try {

        const response = await secureFetch("/api/complaints/archived");

        if (!response.ok) {
            throw new Error("Unable to load archived complaints.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid archived complaint data.");
        }

        archivedComplaints = data;

        displayArchivedComplaints();

    } catch (error) {

        container.textContent = error.message;

        console.error("Archived complaints error:", error);
    }
}


function displayArchivedComplaints() {

    const container = document.getElementById("archivedList");

    if (!container) {
        return;
    }

    container.replaceChildren();

    if (archivedComplaints.length === 0) {
        container.textContent = "No archived complaints found.";
        return;
    }

    archivedComplaints.forEach(function(item) {

        const card = document.createElement("div");
        card.className = "complaint-entry";

        const complaintId = getComplaintValue(
            item,
            ["complaintId", "complaint_id"]
        );

        const heading = document.createElement("h3");
        heading.textContent = item.title || "Untitled complaint";

        const idText = document.createElement("p");
        idText.textContent = "Complaint ID: " + complaintId;

        const category = document.createElement("p");
        category.textContent =
            "Category: " + (item.category || "Not available");

        const address = document.createElement("p");
        address.textContent =
            "Address: " + (item.address || "Not available");

        const date = document.createElement("p");
        date.textContent =
            "Date: " + formatDate(getComplaintDate(item));

        const restoreButton = document.createElement("button");
        restoreButton.type = "button";
        restoreButton.textContent = "Restore";

        const message = document.createElement("p");

        restoreButton.addEventListener("click", async function() {

            const confirmed = confirm(
                "Do you want to restore this complaint?"
            );

            if (!confirmed) {
                return;
            }

            restoreButton.disabled = true;
            message.textContent = "Restoring complaint...";

            try {

                const response = await secureFetch(
                    "/api/complaints/" +
                    encodeURIComponent(complaintId) +
                    "/restore",
                    {
                        method: "PUT"
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to restore complaint."
                    );
                }

                // Remove it from the archived list.
                archivedComplaints = archivedComplaints.filter(
                    function(complaint) {
                        return getComplaintValue(
                            complaint,
                            ["complaintId", "complaint_id"]
                        ) !== complaintId;
                    }
                );

                // Add the restored complaint back to active records.
                complaints.push(result);

                displayArchivedComplaints();
                displayComplaints();
                createResolutionChart();
                createMonthlyChart();

                alert("Complaint restored successfully.");

            } catch (error) {

                message.textContent =
                    error.message || "Unable to restore complaint.";

                restoreButton.disabled = false;
            }
        });

        card.appendChild(heading);
        card.appendChild(idText);
        card.appendChild(category);
        card.appendChild(address);
        card.appendChild(date);
        card.appendChild(restoreButton);
        card.appendChild(message);

        container.appendChild(card);

    });
}


/* 15. UPDATE ALL COMPLAINT VIEWS */

function displayComplaints() {

    updateSummaryCards();

    displayRecentComplaints();

    displayAllComplaints();

    displayVerificationComplaints();

    displayComplaintList("pendingList", "pending");

    displayComplaintList("inProgressList", "in progress");

    displayComplaintList("resolvedList", "resolved");

}


/* 16. LOAD COMPLAINTS FROM SPRING BOOT */

async function loadComplaints() {

    try {

        const response = await secureFetch("/api/complaints");

        if (!response.ok) {
            throw new Error("Complaint API is not available.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected complaint data.");
        }

        complaints = data;

        displayComplaints();

        createResolutionChart();

        createMonthlyChart();

    } catch (error) {

        console.error("Unable to load complaints:", error);

        complaints = [];

        displayComplaints();

        createResolutionChart();

        createMonthlyChart();

        document.getElementById("recentComplaintsBody")
            .querySelector("td").textContent =
            "Complaint data will appear after the backend API is connected.";

    }

}


/* ========================================
   17. FEEDBACK AND RATINGS
======================================== */


async function loadFeedback() {

    const feedbackList = document.getElementById("feedbackList");
    const totalFeedback = document.getElementById("totalFeedback");
    const averageRating = document.getElementById("averageRating");

    // Show zero immediately while loading.
    totalFeedback.textContent = "0";
    averageRating.textContent = "0.0 / 5";
    feedbackList.textContent = "Loading feedback...";

    try {

        const response = await secureFetch("/api/feedback");

        if (!response.ok) {
            throw new Error("Unable to load feedback.");
        }

        const feedbackRecords = await response.json();

        if (!Array.isArray(feedbackRecords)) {
            throw new Error("Invalid feedback data received.");
        }

        // Display total submissions.
        totalFeedback.textContent = feedbackRecords.length;

        if (feedbackRecords.length === 0) {

            averageRating.textContent = "0.0 / 5";
            feedbackList.textContent =
                "No feedback submitted yet. Total submissions: 0.";

            return;
        }

        // Calculate average rating.
        const totalRating = feedbackRecords.reduce(
            function(sum, item) {
                return sum + Number(item.rating || 0);
            },
            0
        );

        averageRating.textContent =
            (totalRating / feedbackRecords.length).toFixed(1) + " / 5";

        feedbackList.replaceChildren();

        feedbackRecords.sort(function(a, b) {
            return new Date(b.submittedAt) -
                   new Date(a.submittedAt);
        });

        feedbackRecords.forEach(function(item) {

            const card = document.createElement("div");
            card.className = "complaint-entry";

            const name = document.createElement("h3");
            name.textContent = item.name || "Anonymous Resident";

            const rating = document.createElement("p");

            const numericRating = Math.max(
                0,
                Math.min(5, Number(item.rating) || 0)
            );

            rating.textContent =
                "Rating: " +
                "★".repeat(numericRating) +
                "☆".repeat(5 - numericRating) +
                " (" + numericRating + "/5)";

            const comments = document.createElement("p");
            comments.textContent =
                item.comments || "No written comment provided.";

            const date = document.createElement("small");
            date.textContent =
                "Submitted: " + formatDate(item.submittedAt);

            card.appendChild(name);
            card.appendChild(rating);
            card.appendChild(comments);
            card.appendChild(date);

            feedbackList.appendChild(card);
        });

    } catch (error) {

        feedbackList.textContent = error.message;

        console.error("Feedback loading error:", error);
    }
}


/* 17. INITIALISE DASHBOARD */

document.addEventListener("DOMContentLoaded", function() {

    // Load icons
    if (window.lucide) {
        lucide.createIcons();
    }

    // Load charts and complaint records
    loadComplaints();

});
