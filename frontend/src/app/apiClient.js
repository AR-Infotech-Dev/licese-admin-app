const API_BASE_URL =
  window.__LICENSE_ADMIN_API_BASE_URL__ ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:4101/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }

  return data;
}

function createPollingSubscription(callback) {
  const timer = window.setInterval(callback, 30000);
  return () => window.clearInterval(timer);
}

const httpApi = {
  getDashboard: () => request("/dashboard"),
  listActivations: () => request("/licenses"),
  listActivationRequests: () => request("/activation-requests"),
  listCustomers: () => request("/customers"),
  listAgents: () => request("/partners"),
  createAgent: (partner) => request("/partners", {
    method: "POST",
    body: JSON.stringify(partner),
  }),
  updateAgent: (partner) => request(`/partners/${partner.id}`, {
    method: "PUT",
    body: JSON.stringify(partner),
  }),
  deleteAgent: (partnerId) => request(`/partners/${partnerId}`, {
    method: "DELETE",
  }),
  deleteCustomer: (customerId) => request(`/customers/${customerId}`, {
    method: "DELETE",
  }),
  createCustomer: (customer) => request("/customers", {
    method: "POST",
    body: JSON.stringify({
      ...customer,
      partnerId: customer.partnerId || customer.agentId || "",
    }),
  }),
  generateLicense: (licenseForm) => request("/licenses/generate", {
    method: "POST",
    body: JSON.stringify(licenseForm),
  }),
  createLicense: (license) => request("/licenses", {
    method: "POST",
    body: JSON.stringify(license),
  }),
  updateLicense: (license) => request(`/licenses/${license.id}`, {
    method: "PUT",
    body: JSON.stringify(license),
  }),
  getActivationEmailStatus: () => request("/activation-requests/status"),
  checkActivationEmail: () => request("/activation-requests/check", { method: "POST" }),
  onActivationRequestsChanged: (callback) => createPollingSubscription(callback),
};

export const api = window.licenseAdmin || httpApi;
export const isElectronApi = Boolean(window.licenseAdmin);
export const apiBaseUrl = API_BASE_URL;
