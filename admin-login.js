const registerPasskeyBtn = document.getElementById("registerPasskeyBtn");
const API_URL = "https://chickbitekitchen.onrender.com/api";
const loginForm = document.getElementById("adminLoginForm");
const passkeyLoginBtn = document.getElementById("passkeyLoginBtn");

// NORMAL PASSWORD LOGIN
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Checking login...";

    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        sessionStorage.setItem("adminToken", data.token);

        registerPasskeyBtn.style.display = "block";
message.textContent = "Password login successful! Register this phone.";

    } catch (error) {
        message.textContent = error.message;
        console.error(error);
    }
});


 // REGISTER THIS PHONE PASSKEY
if (registerPasskeyBtn) {
    registerPasskeyBtn.addEventListener("click", async function() {
        const message = document.getElementById("loginMessage");
        const token = sessionStorage.getItem("adminToken");

        try {
            registerPasskeyBtn.disabled = true;
            message.textContent = "Preparing phone security...";

            const optionsResponse = await fetch(
                `${API_URL}/admin/passkey/register/options`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            const options = await optionsResponse.json();

            if (!optionsResponse.ok) {
                throw new Error(options.message || "Unable to register");
            }

            const publicKey = {
                ...options,
                challenge: base64URLToBuffer(options.challenge),
                user: {
                    ...options.user,
                    id: base64URLToBuffer(options.user.id)
                },
                excludeCredentials: (options.excludeCredentials || []).map(item => ({
                    ...item,
                    id: base64URLToBuffer(item.id)
                }))
            };

            const credential = await navigator.credentials.create({
                publicKey
            });

            if (!credential) {
                throw new Error("Passkey registration cancelled.");
            }

            const response = await fetch(
                `${API_URL}/admin/passkey/register/verify`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify(registrationCredentialToJSON(credential))
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed");
            }

            message.textContent = "Phone security registered successfully!";

            setTimeout(() => {
                window.location.href = "../admin.html";
            }, 1500);

        } catch (error) {
            message.textContent = error.message;
            console.error("Passkey registration error:", error);

        } finally {
            registerPasskeyBtn.disabled = false;
        }
    });
}

// LOGIN USING PHONE PASSKEY
if (passkeyLoginBtn) {
    passkeyLoginBtn.addEventListener("click", async function() {
        const message = document.getElementById("loginMessage");

        try {
            if (!window.isSecureContext || !window.PublicKeyCredential) {
                throw new Error("Passkey requires a secure HTTPS browser.");
            }

            passkeyLoginBtn.disabled = true;
            message.textContent = "Connecting to phone security...";

            const optionsResponse = await fetch(
                `${API_URL}/admin/passkey/login/options`,
                { method: "POST" }
            );

            const options = await optionsResponse.json();

            if (!optionsResponse.ok) {
                throw new Error(options.message || "Passkey unavailable");
            }

            const publicKey = {
                ...options,
                challenge: base64URLToBuffer(options.challenge),
                allowCredentials: (options.allowCredentials || []).map(item => ({
                    ...item,
                    id: base64URLToBuffer(item.id)
                }))
            };

            const credential = await navigator.credentials.get({
                publicKey
            });

            if (!credential) {
                throw new Error("Passkey login cancelled.");
            }

            const response = await fetch(
                `${API_URL}/admin/passkey/login/verify`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(credentialToJSON(credential))
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Passkey login failed");
            }

            sessionStorage.setItem("adminToken", data.token);
            message.textContent = "Passkey login successful!";

            window.location.href = "/admin.html";

        } catch (error) {
            message.textContent = error.message;
            console.error("Passkey login error:", error);

        } finally {
            passkeyLoginBtn.disabled = false;
        }
    });
}


// CONVERT BASE64URL TO ARRAY BUFFER
function base64URLToBuffer(value) {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);

    const binary = atob(padded);

    return Uint8Array.from(binary, char => char.charCodeAt(0));
}


// CONVERT CREDENTIAL TO JSON
function credentialToJSON(credential) {
    return {
        id: credential.id,
        rawId: bufferToBase64URL(credential.rawId),
        type: credential.type,
        authenticatorAttachment: credential.authenticatorAttachment,
        response: {
            clientDataJSON: bufferToBase64URL(credential.response.clientDataJSON),
            authenticatorData: bufferToBase64URL(credential.response.authenticatorData),
            signature: bufferToBase64URL(credential.response.signature),
            userHandle: credential.response.userHandle
                ? bufferToBase64URL(credential.response.userHandle)
                : null
        },
        clientExtensionResults: credential.getClientExtensionResults()
    };
}


// ARRAY BUFFER TO BASE64URL
function bufferToBase64URL(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=/g, "");
}

function registrationCredentialToJSON(credential) {
    return {
        id: credential.id,
        rawId: bufferToBase64URL(credential.rawId),
        type: credential.type,
        authenticatorAttachment: credential.authenticatorAttachment,
        response: {
            clientDataJSON: bufferToBase64URL(
                credential.response.clientDataJSON
            ),
            attestationObject: bufferToBase64URL(
                credential.response.attestationObject
            ),
            transports: credential.response.getTransports
                ? credential.response.getTransports()
                : []
        },
        clientExtensionResults: credential.getClientExtensionResults()
    };
}