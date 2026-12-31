// ========================================
// PAGE NAVIGATION
// ========================================

const pages = document.querySelectorAll(".page");
const links = document.querySelectorAll("[data-page]");
const sidebar = document.getElementById("sidebar");

function showPage(pageName) {
    pages.forEach(page => {
        page.classList.toggle("active", page.id === pageName);
    });

    links.forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageName);
    });

    sidebar.classList.remove("open");
    window.scrollTo(0, 0);
}

links.forEach(link => {
    link.addEventListener("click", function () {
        showPage(this.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", function () {
        showPage(this.dataset.go);
    });
});


// ========================================
// MOBILE MENU
// ========================================

document.getElementById("menuButton").addEventListener("click", function () {
    sidebar.classList.toggle("open");
});


// ========================================
// CURRENT LOCATION
// ========================================

const locationButton = document.getElementById("locationButton");
const locationMessage = document.getElementById("locationMessage");
const addressInput = document.getElementById("address");
const latitudeInput = document.getElementById("latitude");
const longitudeInput = document.getElementById("longitude");

locationButton.addEventListener("click", function () {

    if (!navigator.geolocation) {
        locationMessage.textContent =
            "Location is not supported by your browser.";
        return;
    }

    locationMessage.textContent = "Getting your location...";

    navigator.geolocation.getCurrentPosition(

        function (position) {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            latitudeInput.value = latitude;
            longitudeInput.value = longitude;

            addressInput.value =
                latitude.toFixed(5) + ", " +
                longitude.toFixed(5);

            locationMessage.textContent =
                "Location added successfully.";
        },

        function () {
            locationMessage.textContent =
                "Location unavailable. Please enter your address manually.";
        }
    );
});


// Clear saved coordinates if the user manually changes the address.
addressInput.addEventListener("input", function () {
    latitudeInput.value = "";
    longitudeInput.value = "";
});


// ========================================
// SUBMIT COMPLAINT TO SPRING BOOT BACKEND
// ========================================

// Get security token from Spring Boot
async function getCsrfToken() {

    const response = await fetch("/api/admin/csrf");

    if (!response.ok) {
        throw new Error("Unable to get security token.");
    }

    const data = await response.json();

    return data.token;
}

const complaintForm = document.getElementById("complaintForm");

complaintForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const formMessage = document.getElementById("formMessage");
    const submitButton = complaintForm.querySelector(
        'button[type="submit"]'
    );

    const photo = document.getElementById("photo").files[0];

    if (photo && !photo.type.startsWith("image/")) {
        formMessage.textContent = "Please select a valid image.";
        return;
    }

    if (photo && photo.size > 5 * 1024 * 1024) {
        formMessage.textContent =
            "Photo must not exceed 5 MB.";
        return;
    }

    // Prepare complaint details for the backend.
    const formData = new FormData();

    formData.append(
        "title",
        document.getElementById("title").value.trim()
    );

    formData.append(
        "category",
        document.getElementById("category").value
    );

    formData.append(
        "description",
        document.getElementById("description").value.trim()
    );

    formData.append(
        "address",
        addressInput.value.trim()
    );

    if (latitudeInput.value !== "") {
        formData.append("latitude", latitudeInput.value);
    }

    if (longitudeInput.value !== "") {
        formData.append("longitude", longitudeInput.value);
    }

    if (photo) {
        formData.append("photo", photo);
    }

    submitButton.disabled = true;
    formMessage.textContent = "Submitting your complaint...";

    try {

        const csrfToken = await getCsrfToken();

        const response = await fetch("/api/complaints", {
            method: "POST",
            headers: {
                "X-CSRF-TOKEN": csrfToken
            },
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to submit your complaint."
            );
        }

        formMessage.textContent =
            "Complaint submitted successfully! Your complaint ID is " +
            result.complaintId +
            ". Please save this ID to track your complaint.";

        complaintForm.reset();

        latitudeInput.value = "";
        longitudeInput.value = "";

    } catch (error) {

        formMessage.textContent =
            error.message ||
            "Something went wrong. Please try again.";

    } finally {

        submitButton.disabled = false;
    }
});


// ========================================
// TRACK COMPLAINT FROM BACKEND
// ========================================

document.getElementById("trackForm").addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const id = document.getElementById("complaintId")
            .value.trim();

        const details = document.getElementById("complaintDetails");
        const message = document.getElementById("trackMessage");

        message.textContent = "Searching for your complaint...";
        details.innerHTML = "";

        try {

            const response = await fetch(
                "/api/complaints/" + encodeURIComponent(id)
            );

            if (response.status === 404) {
                message.textContent = "Complaint ID not found.";
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to retrieve complaint details.");
            }

            const complaint = await response.json();

            message.textContent = "Complaint found!";

            // Check whether the complaint was rejected or marked duplicate.
            let displayStatus = complaint.status || "Pending";

            const verification = String(
                complaint.verificationStatus || ""
            ).trim().toLowerCase();

            if (verification === "rejected") {
                displayStatus = "Rejected";
            }
            else if (verification === "duplicate") {
                displayStatus = "Duplicate";
            }

            details.innerHTML =
                "<div class='feature'>" +
                "<h3>" + escapeHTML(complaint.title) + "</h3>" +
                "<p>Complaint ID: " +
                escapeHTML(complaint.complaintId) + "</p>" +
                "<p>Category: " +
                escapeHTML(complaint.category) + "</p>" +
                "<p>Location: " +
                escapeHTML(complaint.address) + "</p>" +
                "<p>Status: " +
                escapeHTML(displayStatus) + "</p>" +
                "</div>";

            if (complaint.photoPath) {

                details.innerHTML +=
                    "<div class='feature'>" +
                    "<h3>Uploaded Photograph</h3>" +
                    "<img src='/api/complaints/" +
                    encodeURIComponent(complaint.complaintId) +
                    "/photo' alt='Complaint photograph' " +
                    "style='max-width:100%; border-radius:10px;'>" +
                    "</div>";
            }

        } catch (error) {

            message.textContent =
                error.message || "Unable to track complaint.";
        }
    }
);



/* ========================================
   FEEDBACK FORM - MYSQL BACKEND
======================================== */

document.getElementById("feedbackForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const feedbackMessage =
            document.getElementById("feedbackMessage");

        const submitButton = this.querySelector(
            'button[type="submit"]'
        );

        const feedback = {
            name: document.getElementById("feedbackName")
                .value.trim(),

            rating: document.getElementById("rating").value,

            comments: document.getElementById("comments")
                .value.trim()
        };

        if (!feedback.rating) {
            feedbackMessage.textContent =
                "Please select a rating.";
            return;
        }

        submitButton.disabled = true;

        feedbackMessage.textContent =
            "Submitting your feedback...";

        try {

            const csrfToken = await getCsrfToken();

            const response = await fetch("/api/feedback", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-TOKEN": csrfToken
                },

                body: JSON.stringify(feedback)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to submit feedback."
                );
            }

            feedbackMessage.textContent =
                "Thank you! Your feedback has been saved successfully.";

            this.reset();

        } catch (error) {

            feedbackMessage.textContent =
                error.message ||
                "Something went wrong. Please try again.";

        } finally {

            submitButton.disabled = false;
        }
    }
);


// ========================================
// SAFE TEXT DISPLAY
// ========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (character) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character];
    });
}