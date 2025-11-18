//const API_BASE_URL = "http://localhost:8080/api";

function fetchWithAuth(url, options = {}) {
  const token = localStorage.getItem("token");
  return fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "login.html";
}
