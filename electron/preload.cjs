const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("licenseAdmin", {
  getDashboard: () => ipcRenderer.invoke("dashboard:get"),
  listActivations: () => ipcRenderer.invoke("activations:list"),
  listActivationRequests: () => ipcRenderer.invoke("activation-requests:list"),
  checkActivationEmail: () => ipcRenderer.invoke("activation-requests:check"),
  getActivationEmailStatus: () => ipcRenderer.invoke("activation-requests:status"),
  onActivationRequestsChanged: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("activation-requests:changed", listener);
    return () => ipcRenderer.removeListener("activation-requests:changed", listener);
  },
  listCustomers: () => ipcRenderer.invoke("customers:list"),
  listAgents: () => ipcRenderer.invoke("agents:list"),
  createAgent: (agent) => ipcRenderer.invoke("agents:create", agent),
  updateAgent: (agent) => ipcRenderer.invoke("agents:update", agent),
  deleteAgent: (agentId) => ipcRenderer.invoke("agents:delete", agentId),
  deleteCustomer: (customerId) => ipcRenderer.invoke("customers:delete", customerId),
  createCustomer: (customer) => ipcRenderer.invoke("customers:create", customer),
  generateLicense: (licenseForm) => ipcRenderer.invoke("licenses:generate", licenseForm),
  createLicense: (license) => ipcRenderer.invoke("licenses:create", license),
  updateLicense: (license) => ipcRenderer.invoke("licenses:update", license),
});
