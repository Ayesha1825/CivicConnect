
const loginForm = document.getElementById("adminLoginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {
        // First, obtain the CSRF token
        const csrfResponse = await fetch("/api/admin/csrf");

        if (!csrfResponse.ok) {
            throw new Error("Unable to start secure login.");
        }

        const csrfData = await csrfResponse.json();

        // Send the login details with the CSRF token
        const response = await fetch("/api/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRF-TOKEN": csrfData.token
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const result = await response.json();

        if (response.ok) {
            loginMessage.style.color = "green";
            loginMessage.textContent = "Login successful!";

            window.location.href = "/admin.html";

        } else {
            loginMessage.style.color = "red";
            loginMessage.textContent =
                result.message || "Invalid username or password.";
        }

    } catch (error) {
        loginMessage.style.color = "red";
        loginMessage.textContent =
            error.message || "Unable to connect to the server.";
    }

    loginButton.disabled = false;
    loginButton.textContent = "Login";

});
