import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Copy,
  Trash2,

  Download,
  FileKey2,
  Handshake,
  Inbox,
  KeyRound,
  LayoutDashboard,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { api } from "./apiClient";

const today = new Date().toISOString().slice(0, 10);
const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1))
  .toISOString()
  .slice(0, 10);

const emptyCustomer = {
  agentId: "",
  name: "",
  company: "",
  email: "",
  phone: "",
  notes: "",
};

const emptyLicense = {
  licenseNumber: "",
  machineId: "",
  startDate: today,
  endDate: nextYear,
  tallyLicense: "",
};

const emptyPartner = {
  name: "",
  firmName: "",
  email: "",
  phone: "",
  supportContacts: "",
  address: "",
  city: "",
  state: "",
  gstin: "",
  tallyPartnerType: "",
  notes: "",
};

const buildLicenseNumber = (tallyLicense) =>
  String(tallyLicense || "").trim() ? `FSCLN${String(tallyLicense).trim().toUpperCase()}` : "";

const PAGE_SIZE = 10;

const matchesSearch = (item, query, fields) => {
  const text = String(query || "").trim().toLowerCase();
  if (!text) return true;
  return fields.some((field) => String(field(item) || "").toLowerCase().includes(text));
};

function usePagination(items, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, totalPages));
  }, [totalPages]);

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  return {
    page: safePage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    items: items.slice(startIndex, endIndex),
    setPage,
  };
}

const resolveRequestPartnerId = (request, agents = []) => {
  if (request?.partnerDbId) return String(request.partnerDbId);

  const reference = String(request?.partnerCode || request?.partnerReference || "").trim().toLowerCase();
  if (!reference) return "";

  const matchedPartner = agents.find((agent) => {
    const code = String(agent.partnerId || agent.partnerCode || "").trim().toLowerCase();
    const name = String(agent.name || "").trim().toLowerCase();
    const firmName = String(agent.firmName || "").trim().toLowerCase();
    return code === reference || name === reference || firmName === reference;
  });

  return matchedPartner ? String(matchedPartner.id) : "";
};

function LicenseAdminApp() {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [dashboard, setDashboard] = useState({ customers: 0, licenses: 0, active: 0, expired: 0 });
  const [activations, setActivations] = useState([]);
  const [activationRequests, setActivationRequests] = useState([]);
  const [emailStatus, setEmailStatus] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [isGeneratorOpen, setGeneratorOpen] = useState(false);
  const [requestToGenerate, setRequestToGenerate] = useState(null);
  const [renewActivation, setRenewActivation] = useState(null);
  const [editActivation, setEditActivation] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (targetMenu = activeMenu) => {
    setLoading(true);
    try {
      if (targetMenu === "dashboard") {
        const [nextDashboard, nextActivations] = await Promise.all([
          api.getDashboard(),
          api.listActivations(),
        ]);
        setDashboard(nextDashboard);
        setActivations(nextActivations);
      }

      if (targetMenu === "activations") {
        setActivations(await api.listActivations());
      }

      if (targetMenu === "requests") {
        const [nextActivationRequests, nextEmailStatus] = await Promise.all([
          api.listActivationRequests(),
          api.getActivationEmailStatus(),
        ]);
        setActivationRequests(nextActivationRequests);
        setEmailStatus(nextEmailStatus);
      }

      if (targetMenu === "customers") {
        setCustomers(await api.listCustomers());
      }

      if (targetMenu === "agents") {
        setAgents(await api.listAgents());
      }
    } catch (err) {
      setEmailStatus({
        enabled: false,
        lastCheckedAt: null,
        lastError: err.message || "Backend is not reachable",
        lastDebug: "Start the backend API and refresh this page.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(activeMenu);
  }, [activeMenu]);

  useEffect(() => {
    if (activeMenu !== "requests") return undefined;
    if (!api.onActivationRequestsChanged) return undefined;
    return api.onActivationRequestsChanged(() => loadData("requests"));
  }, [activeMenu]);

  const ensurePartnersLoaded = async () => {
    if (agents.length) return agents;
    const nextAgents = await api.listAgents();
    setAgents(nextAgents);
    return nextAgents;
  };

  const openLicenseGenerator = async () => {
    await ensurePartnersLoaded();
    setGeneratorOpen(true);
  };

  const openRequestGenerator = async (request) => {
    await ensurePartnersLoaded();
    setRequestToGenerate(request);
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "activations", label: "Activations", icon: FileKey2 },
    { id: "requests", label: "Activation Requests", icon: Inbox },
    { id: "customers", label: "Customers", icon: Users },
    { id: "agents", label: "Partners", icon: Handshake },
  ];

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="brand-block">
          <div className="brand-logo-slot">
            <img src="/new logo.png" alt="Logo" />
          </div>
          <div>
            <strong>License Admin</strong>
            <span>AR Infotech</span>
          </div>
        </div>
        <div className="topbar-title">
          <h1>AR Infotech License Generator</h1>
          <p>Generate and manage customer license activations</p>
        </div>
        <button type="button" className="icon-action" onClick={loadData} title="Refresh">
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="admin-workspace">
        <aside className="admin-sidebar">
          <nav className="admin-nav">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={activeMenu === item.id ? "active" : ""}
                  onClick={() => setActiveMenu(item.id)}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="admin-main">

        <section className="admin-content">
          {activeMenu === "dashboard" && (
            <DashboardView
              dashboard={dashboard}
              recentActivations={activations.slice(0, 5)}
              loading={loading}
              onGenerate={openLicenseGenerator}
              onRenew={setRenewActivation}
              onEdit={setEditActivation}
              onOpenActivations={() => setActiveMenu("activations")}
            />
          )}

          {activeMenu === "activations" && (
            <ActivationsView
              activations={activations}
              loading={loading}
              onGenerate={openLicenseGenerator}
              onRenew={setRenewActivation}
              onEdit={setEditActivation}
            />
          )}

          {activeMenu === "requests" && (
            <ActivationRequestsView
              requests={activationRequests}
              emailStatus={emailStatus}
              loading={loading}
              onRefresh={async () => {
                await api.checkActivationEmail();
                await loadData("requests");
              }}
              onGenerate={openRequestGenerator}
            />
          )}

          {activeMenu === "customers" && (
            <CustomersView loadData={loadData} customers={customers} loading={loading} />
          )}

          {activeMenu === "agents" && (
            <PartnersView partners={agents} loading={loading} onPartnerCreated={loadData} />
          )}
        </section>
        </main>
      </div>

      {isGeneratorOpen && (
        <LicenseGenerationPanel
          agents={agents}
          onClose={() => setGeneratorOpen(false)}
          onSaved={async () => {
            setActiveMenu("activations");
            await loadData("activations");
          }}
        />
      )}

      {renewActivation && (
        <RenewLicensePanel
          activation={renewActivation}
          onClose={() => setRenewActivation(null)}
          onSaved={async () => {
            setActiveMenu("activations");
            await loadData("activations");
          }}
        />
      )}

      {requestToGenerate && (
        <RequestLicensePanel
          request={requestToGenerate}
          agents={agents}
          onClose={() => setRequestToGenerate(null)}
          onSaved={async () => {
            setActiveMenu("activations");
            await loadData("activations");
          }}
        />
      )}

      {editActivation && (
        <EditActivationPanel
          activation={editActivation}
          onClose={() => setEditActivation(null)}
          onSaved={async () => {
            setActiveMenu("activations");
            await loadData("activations");
          }}
        />
      )}
    </div>
  );
}

function DashboardView({ dashboard, recentActivations, loading, onGenerate, onRenew, onEdit, onOpenActivations }) {
  const cards = [
    { label: "Customers", value: dashboard.customers, icon: Users },
    { label: "Total Licenses", value: dashboard.licenses, icon: FileKey2 },
    { label: "Pending Requests", value: dashboard.pendingRequests || 0, icon: Inbox },
    { label: "Active", value: dashboard.active, icon: CheckCircle2 },
    { label: "Expired", value: dashboard.expired, icon: Calendar },
  ];

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Dashboard</h2>
          <p>Quick overview of customers and license activations.</p>
        </div>
        <button type="button" className="primary-button" onClick={onGenerate}>
          <Plus size={18} />
          Generate New License
        </button>
      </div>

      <div className="metric-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="metric-card">
              <div className="metric-card-title">
                <span className="metric-icon">
                  <Icon size={16} />
                </span>
                <span>{card.label}</span>
              </div>
              <strong>{loading ? "-" : card.value}</strong>
            </article>
          );
        })}
      </div>

      <section className="data-card">
        <div className="data-card-head">
          <div>
            <h3>Recent Activations</h3>
            <p>Latest generated licenses</p>
          </div>
          <button type="button" className="ghost-button" onClick={onOpenActivations}>
            View All
          </button>
        </div>
        <ActivationTable activations={recentActivations} emptyText="No activations generated yet." onRenew={onRenew} onEdit={onEdit} />
      </section>
    </div>
  );
}

function ActivationsView({ activations, loading, onGenerate, onRenew, onEdit }) {
  const [searchQuery, setSearchQuery] = useState("");
  const visibleActivations = useMemo(
    () =>
      (loading ? [] : activations).filter((activation) =>
        matchesSearch(activation, searchQuery, [
          (item) => item.licenseNumber,
          (item) => item.customerName,
          (item) => item.company,
          (item) => item.partnerCode,
          (item) => item.partnerName,
          (item) => item.partnerFirmName,
          (item) => item.machineId,
          (item) => item.tallyLicense,
          (item) => item.status,
        ])
      ),
    [activations, loading, searchQuery]
  );

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Activations</h2>
          <p>List of generated customer license files.</p>
        </div>
        <div className="page-actions">
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search activations" />
          <button type="button" className="primary-button" onClick={onGenerate}>
            <Plus size={18} />
            Generate New License
          </button>
        </div>
      </div>

      <section className="data-card">
        <ActivationTable
          activations={visibleActivations}
          emptyText={loading ? "Loading activations..." : "No activations generated yet."}
          onRenew={onRenew}
          onEdit={onEdit}
          paginated
        />
      </section>
    </div>
  );
}

function ActivationRequestsView({ requests, emailStatus, loading, onRefresh, onGenerate }) {
  const [searchQuery, setSearchQuery] = useState("");
  const pendingRequests = requests.filter((request) => request.status === "Pending");
  const flaggedRequests = requests.filter((request) => request.status === "Flagged");
  const visibleRequests = useMemo(
    () =>
      (loading ? [] : requests).filter((request) =>
        matchesSearch(request, searchQuery, [
          (item) => item.customerName,
          (item) => item.requestType,
          (item) => item.company,
          (item) => item.partnerCode,
          (item) => item.partnerReference,
          (item) => item.referenceId,
          (item) => item.machineId,
          (item) => item.tallyLicense,
          (item) => item.sourceEmail,
          (item) => item.sourceSubject,
          (item) => item.status,
          (item) => item.requestFlag,
        ])
      ),
    [requests, loading, searchQuery]
  );
  const pagination = usePagination(visibleRequests);

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Email Requests</h2>
          <p>Activation requests received from mailbox attachments.</p>
        </div>
        <div className="page-actions">
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search requests" />
          <button type="button" className="primary-button" onClick={onRefresh}>
            <MailCheck size={18} />
            Check Mail
          </button>
        </div>
      </div>

      <section className="email-status-strip">
        <span className={`status-dot ${emailStatus?.enabled ? "active" : ""}`} />
        <strong>{emailStatus?.enabled ? "Mailbox watcher active" : "Mailbox watcher not configured"}</strong>
        <span>Last check: {emailStatus?.lastCheckedAt ? formatDateTime(emailStatus.lastCheckedAt) : "-"}</span>
        {emailStatus?.lastDebug && <span>{emailStatus.lastDebug}</span>}
        {emailStatus?.lastError && <span className="status-error">{emailStatus.lastError}</span>}
      </section>

      <section className="data-card">
        <div className="data-card-head">
          <div>
            <h3>Pending Queue</h3>
            <p>
              {pendingRequests.length} pending
              {flaggedRequests.length ? ` · ${flaggedRequests.length} flagged` : ""}
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="admin-table request-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Type</th>
                <th>Company</th>
                <th>Partner ID</th>
                <th>Reference ID</th>
                <th>Machine Code</th>
                <th>Tally License</th>
                <th>Source</th>
                <th>Flag</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagination.items.map((request) => (
                <tr key={request.id}>
                  <td>{request.customerName}</td>
                  <td>{request.requestType || "Activation"}</td>
                  <td>{request.company}</td>
                  <td>{request.partnerCode || request.partnerReference || "-"}</td>
                  <td>{request.referenceId || "-"}</td>
                  <td className="mono-cell">{request.machineId}</td>
                  <td>{request.tallyLicense}</td>
                  <td>
                    <div className="source-cell">
                      <strong>{request.sourceSubject || "-"}</strong>
                      <span>{request.sourceEmail || formatDateTime(request.createdAt)}</span>
                    </div>
                  </td>
                  <td>
                    {request.requestFlag ? (
                      <span className="status-pill flagged">{request.requestFlag}</span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    <span className={`status-pill ${request.status === "Flagged" ? "flagged" : request.status === "Completed" ? "" : "pending"}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="primary-button compact"
                      onClick={() => onGenerate(request)}
                      disabled={request.status !== "Pending" || Boolean(request.requestFlag)}
                    >
                      <KeyRound size={16} />
                      Generate
                    </button>
                  </td>
                </tr>
              ))}
              {!visibleRequests.length && (
                <tr>
                  <td colSpan={11} className="empty-cell">
                    {loading ? "Loading requests..." : "No activation requests received yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls pagination={pagination} />
      </section>
    </div>
  );
}
function CustomersView({ loadData, customers, loading }) {
  const [searchQuery, setSearchQuery] = useState("");
  const visibleCustomers = useMemo(
    () =>
      (loading ? [] : customers).filter((customer) =>
        matchesSearch(customer, searchQuery, [
          (item) => item.name,
          (item) => item.company,
          (item) => item.email,
          (item) => item.phone,
          (item) => item.partnerFirmName,
          (item) => item.partnerName,
          (item) => item.agentName,
        ])
      ),
    [customers, loading, searchQuery]
  );
  const pagination = usePagination(visibleCustomers);
  const deleteCustomer = async (customerId) => {
    if (!customerId) {
      console.error("Customer id is required.");
      return;
    }

    try {
      const res = await api.deleteCustomer(customerId);
      if (res.success) {
        loadData();
        return;
      }
    } catch (err) {
    } finally {
    }
  };
  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Customers</h2>
          <p>Customers saved during license generation.</p>
        </div>
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search customers" />
      </div>

      <section className="data-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Partner</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagination.items.map((customer) => (
                <tr className="group" key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.company}</td>
                  <td>{customer.email || "-"}</td>
                  <td>{customer.phone || "-"}</td>
                  <td>{customer.partnerFirmName || customer.partnerName || customer.agentName || "-"}</td>
                  <td>{formatDate(customer.createdAt || customer.created_at)}</td>
                  <td>
                    <button
                      type="button"
                      className="table-icon-button danger"
                      title="Delete customer"
                      onClick={() => {
                        const confirmed = window.confirm("Do you want to delete this customer?");
                        if (confirmed) {
                          deleteCustomer(customer.id);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {!visibleCustomers.length && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    {loading ? "Loading customers..." : "No customers saved yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls pagination={pagination} />
      </section>
    </div>
  );
}

function PartnersView({ partners, loading, onPartnerCreated }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [editingPartnerId, setEditingPartnerId] = useState(null);
  const [partner, setPartner] = useState(emptyPartner);
  const [error, setError] = useState("");
  const [emailNotice, setEmailNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const visiblePartners = useMemo(
    () =>
      (loading ? [] : partners).filter((item) =>
        matchesSearch(item, searchQuery, [
          (partnerItem) => partnerItem.partnerId,
          (partnerItem) => partnerItem.partnerCode,
          (partnerItem) => partnerItem.name,
          (partnerItem) => partnerItem.firmName,
          (partnerItem) => partnerItem.email,
          (partnerItem) => partnerItem.phone,
          (partnerItem) => partnerItem.supportContacts,
          (partnerItem) => partnerItem.tallyPartnerType,
          (partnerItem) => partnerItem.city,
          (partnerItem) => partnerItem.state,
        ])
      ),
    [partners, loading, searchQuery]
  );
  const pagination = usePagination(visiblePartners);

  const updatePartner = (field, value) => {
    setPartner((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const resetPartnerForm = () => {
    setPartner(emptyPartner);
    setEditingPartnerId(null);
    setCreateOpen(false);
    setError("");
  };

  const openCreatePartner = () => {
    setPartner(emptyPartner);
    setEditingPartnerId(null);
    setEmailNotice(null);
    setCreateOpen(true);
  };

  const openEditPartner = (item) => {
    setPartner({
      id: item.id,
      name: item.name || "",
      firmName: item.firmName || "",
      email: item.email || "",
      phone: item.phone || "",
      supportContacts: item.supportContacts || "",
      address: item.address || "",
      city: item.city || "",
      state: item.state || "",
      gstin: item.gstin || "",
      tallyPartnerType: item.tallyPartnerType || "",
      notes: item.notes || "",
    });
    setEditingPartnerId(item.id);
    setEmailNotice(null);
    setError("");
    setCreateOpen(true);
  };

  const deletePartner = async (item) => {
    const confirmed = window.confirm(`Delete partner ${item.partnerId || item.partnerCode || item.name}?`);
    if (!confirmed) return;

    try {
      await api.deleteAgent(item.id);
      await onPartnerCreated();
    } catch (err) {
      setError(err.message || "Unable to delete partner.");
    }
  };

  const savePartner = async () => {
    if (!partner.name.trim() || !partner.firmName.trim()) {
      setError("Partner name and firm name are required.");
      return;
    }

    setSaving(true);
    try {
      const savedPartner = editingPartnerId
        ? await api.updateAgent({ ...partner, id: editingPartnerId })
        : await api.createAgent(partner);
      setPartner(emptyPartner);
      setEditingPartnerId(null);
      setEmailNotice(editingPartnerId ? null : savedPartner?.email || null);
      await onPartnerCreated();
      setCreateOpen(false);
    } catch (err) {
      setError(err.message || "Unable to save partner.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Partners</h2>
          <p>Add Tally partners and link them with customers during license generation.</p>
        </div>
        <div className="page-actions">
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search partners" />
          <button type="button" className="primary-button" onClick={openCreatePartner}>
            <Plus size={18} />
            Add New Partner
          </button>
        </div>
      </div>

      {emailNotice && (
        <p className={`email-delivery ${emailNotice.sent ? "sent" : "failed"}`}>
          {emailNotice.sent
            ? "Partner welcome email sent."
            : `Partner saved, but email was not sent: ${emailNotice.error}`}
        </p>
      )}

      {isCreateOpen && (
        <section className="data-card agent-create-card">
          <div className="data-card-head">
            <div>
              <h3>{editingPartnerId ? "Edit Partner" : "Add Partner"}</h3>
              <p>Create a partner profile with firm and Tally partner details.</p>
            </div>
            <button type="button" className="ghost-button" onClick={resetPartnerForm}>
              Cancel
            </button>
          </div>
          <div className="agent-form">
            {error && <div className="form-error wide">{error}</div>}
            <Field label="Partner Name" value={partner.name} onChange={(value) => updatePartner("name", value)} />
            <Field label="Firm Name" value={partner.firmName} onChange={(value) => updatePartner("firmName", value)} />
            <Field label="Email" value={partner.email} onChange={(value) => updatePartner("email", value)} />
            <Field label="Phone" value={partner.phone} onChange={(value) => updatePartner("phone", value)} />
            <Field
              label="Support Contacts"
              value={partner.supportContacts}
              onChange={(value) => updatePartner("supportContacts", value)}
              placeholder="9876543210, support@example.com"
              wide
            />
            <Field label="City" value={partner.city} onChange={(value) => updatePartner("city", value)} />
            <Field label="State" value={partner.state} onChange={(value) => updatePartner("state", value)} />
            <Field label="GSTIN" value={partner.gstin} onChange={(value) => updatePartner("gstin", value)} />
            <SelectField label="Tally Partner Type"
              value={partner.tallyPartnerType}
              onChange={(value) => updatePartner("tallyPartnerType", value)}
              options={[
                { value: "Tally Certified Partner", label: "Tally Certified Partner" },
                { value: "Tally Service Partner", label: "Tally Service Partner" },
                { value: "Tally Sales Partner", label: "Tally Sales Partner" },
                { value: "Tally Implementation Partner", label: "Tally Implementation Partner" },
              ]}
              placeholder="Select type"
            />
            <label className="form-field wide">
              <span>Address</span>
              <textarea value={partner.address} onChange={(event) => updatePartner("address", event.target.value)} />
            </label>
            <label className="form-field">
              <span>Notes</span>
              <textarea value={partner.notes} onChange={(event) => updatePartner("notes", event.target.value)} />
            </label>
            <button type="button" className="primary-button" onClick={savePartner} disabled={saving}>
              {editingPartnerId ? <Pencil size={18} /> : <Plus size={18} />}
              {saving ? "Saving..." : editingPartnerId ? "Save Changes" : "Add Partner"}
            </button>
          </div>
        </section>
      )}

      <section className="data-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Partner ID</th>
                <th>Name</th>
                <th>Firm</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Support</th>
                <th>Type</th>
                <th>City</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagination.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.partnerId || item.partnerCode || "-"}</td>
                  <td>{item.name}</td>
                  <td>{item.firmName || "-"}</td>
                  <td>{item.email || "-"}</td>
                  <td>{item.phone || "-"}</td>
                  <td>{item.supportContacts || "-"}</td>
                  <td>{item.tallyPartnerType || "-"}</td>
                  <td>{item.city || "-"}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="table-icon-button"
                        onClick={() => openEditPartner(item)}
                        title="Edit partner"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="table-icon-button danger"
                        onClick={() => deletePartner(item)}
                        title="Delete partner"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visiblePartners.length && (
                <tr>
                  <td colSpan={10} className="empty-cell">
                    {loading ? "Loading partners..." : "No partners saved yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls pagination={pagination} />
      </section>
    </div>
  );
}

function ActivationTable({ activations, emptyText, onRenew, onEdit, paginated = false }) {
  const pagination = usePagination(activations);
  const visibleActivations = paginated ? pagination.items : activations;

  return (
    <>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>License No</th>
              <th>Customer</th>
              <th>Company</th>
              <th>Partner ID</th>
              <th>Machine Code</th>
              <th>Tally License</th>
              <th>Expiry</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleActivations.map((activation) => (
              <tr key={activation.id}>
                <td>{activation.licenseNumber}</td>
                <td>{activation.customerName}</td>
                <td>{activation.company}</td>
                <td>{activation.partnerCode || "-"}</td>
                <td className="mono-cell">{activation.machineId}</td>
                <td>{activation.tallyLicense}</td>
                <td>{formatDate(activation.endDate)}</td>
                <td>
                  <span className={`status-pill ${activation.status === "Expired" ? "expired" : ""}`}>
                    {activation.status}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="table-icon-button"
                      onClick={() => onEdit?.(activation)}
                      title="Edit activation"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="table-icon-button"
                      onClick={() => downloadText(`${activation.licenseNumber}.lic`, activation.licenseJson)}
                      title="Download license file"
                    >
                      <Download size={16} />
                    </button>
                    {activation.status === "Expired" && (
                      <button type="button" className="renew-button" onClick={() => onRenew?.(activation)}>
                        Renew
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!activations.length && (
              <tr>
                <td colSpan={9} className="empty-cell">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paginated && <PaginationControls pagination={pagination} />}
    </>
  );
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <label className="search-field">
      <Search size={14} />
      <input
        type="search"
        value={value}
        placeholder={placeholder || "Search"}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function PaginationControls({ pagination }) {
  if (pagination.totalItems <= PAGE_SIZE) return null;

  return (
    <div className="pagination-bar">
      <span>
        Showing {pagination.startIndex + 1}-{pagination.endIndex} of {pagination.totalItems}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="ghost-button compact"
          onClick={() => pagination.setPage(1)}
          disabled={pagination.page === 1}
        >
          First
        </button>
        <button
          type="button"
          className="ghost-button compact"
          onClick={() => pagination.setPage((page) => Math.max(1, page - 1))}
          disabled={pagination.page === 1}
        >
          Prev
        </button>
        <strong>
          Page {pagination.page} of {pagination.totalPages}
        </strong>
        <button
          type="button"
          className="ghost-button compact"
          onClick={() => pagination.setPage((page) => Math.min(pagination.totalPages, page + 1))}
          disabled={pagination.page === pagination.totalPages}
        >
          Next
        </button>
        <button
          type="button"
          className="ghost-button compact"
          onClick={() => pagination.setPage(pagination.totalPages)}
          disabled={pagination.page === pagination.totalPages}
        >
          Last
        </button>
      </div>
    </div>
  );
}

function EditActivationPanel({ activation, onClose, onSaved }) {
  const [form, setForm] = useState({
    licenseNumber: activation.licenseNumber,
    machineId: activation.machineId,
    tallyLicense: activation.tallyLicense,
    startDate: activation.startDate,
    endDate: activation.endDate,
  });
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const saveEdit = async () => {
    if (
      !form.machineId.trim() ||
      !form.tallyLicense.trim() ||
      !form.startDate ||
      !form.endDate ||
      form.endDate < form.startDate
    ) {
      setError("Enter valid activation details.");
      return;
    }

    setSaving(true);
    try {
      const nextLicense = await api.generateLicense({
        ...form,
        licenseNumber: buildLicenseNumber(form.tallyLicense),
      });

      await api.updateLicense({
        id: activation.id,
        licenseNumber: nextLicense.payload.licenseNumber,
        machineId: nextLicense.payload.machineId,
        tallyLicense: nextLicense.payload.tallyLicense,
        startDate: nextLicense.payload.startDate,
        endDate: nextLicense.payload.endDate,
        licenseKey: nextLicense.licenseKey,
        licenseJson: nextLicense.licenseJson,
      });

      setGenerated(nextLicense);
      await onSaved();
    } catch (err) {
      setError(err.message || "Unable to update activation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-backdrop">
      <section className="generation-panel">
        <div className="panel-head">
          <div>
            <h2>Edit Activation</h2>
            <p>{activation.customerName} · {activation.licenseNumber}</p>
          </div>
          <button type="button" className="icon-action" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        {!generated && (
          <div className="form-grid renew-form">
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => { }} wide readOnly />
            <Field label="Machine Code" value={form.machineId} onChange={(value) => updateForm("machineId", value)} wide />
            <Field label="Tally License" value={form.tallyLicense} onChange={(value) => updateForm("tallyLicense", value)} wide />
            <Field label="Start Date" type="date" value={form.startDate} onChange={(value) => updateForm("startDate", value)} />
            <Field label="End Date" type="date" value={form.endDate} onChange={(value) => updateForm("endDate", value)} />
            <button type="button" className="ghost-button" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="primary-button" onClick={saveEdit} disabled={saving}>
              <KeyRound size={18} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}

        {generated && (
          <div className="generated-box">
            <CheckCircle2 size={42} />
            <h3>Activation updated</h3>
            <code>{generated.licenseKey}</code>
            <div className="panel-actions">
              <button type="button" className="ghost-button" onClick={() => navigator.clipboard.writeText(generated.licenseKey)}>
                <Copy size={16} />
                Copy Key
              </button>
              <button type="button" className="primary-button" onClick={() => downloadText(`${generated.payload.licenseNumber.replace(/,\s*/g, "_")}.lic`, generated.licenseJson)}>
                <Download size={16} />
                Download .lic
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function RenewLicensePanel({ activation, onClose, onSaved }) {
  const [form, setForm] = useState({
    licenseNumber: activation.licenseNumber,
    machineId: activation.machineId,
    tallyLicense: activation.tallyLicense,
    startDate: today,
    endDate: nextYear,
  });
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const renewLicense = async () => {
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      setError("Enter valid start and end dates.");
      return;
    }

    setSaving(true);
    try {
      const nextLicense = await api.generateLicense({
        ...form,
        licenseNumber: buildLicenseNumber(form.tallyLicense),
      });

      const savedLicense = await api.createLicense({
        customerId: activation.customerId,
        licenseNumber: nextLicense.payload.licenseNumber,
        machineId: nextLicense.payload.machineId,
        tallyLicense: nextLicense.payload.tallyLicense,
        startDate: nextLicense.payload.startDate,
        endDate: nextLicense.payload.endDate,
        licenseKey: nextLicense.licenseKey,
        licenseJson: nextLicense.licenseJson,
      });

      setGenerated({ ...(savedLicense?.generatedLicense || nextLicense), email: savedLicense?.email });
      await onSaved();
    } catch (err) {
      setError(err.message || "Unable to renew license.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-backdrop">
      <section className="generation-panel">
        <div className="panel-head">
          <div>
            <h2>Renew License</h2>
            <p>{activation.customerName} · {activation.licenseNumber}</p>
          </div>
          <button type="button" className="icon-action" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        {!generated && (
          <div className="form-grid renew-form">
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => { }} wide readOnly />
            <Field label="Machine Code" value={form.machineId} onChange={(value) => updateForm("machineId", value)} wide />
            <Field label="Tally License" value={form.tallyLicense} onChange={(value) => updateForm("tallyLicense", value)} wide />
            <Field label="New Start Date" type="date" value={form.startDate} onChange={(value) => updateForm("startDate", value)} />
            <Field label="New End Date" type="date" value={form.endDate} onChange={(value) => updateForm("endDate", value)} />
            <button type="button" className="ghost-button" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="primary-button" onClick={renewLicense} disabled={saving}>
              <KeyRound size={18} />
              {saving ? "Renewing..." : "Generate Renewal"}
            </button>
          </div>
        )}

        {generated && (
          <div className="generated-box">
            <CheckCircle2 size={42} />
            <h3>Renewal license generated and saved</h3>
            <EmailDeliveryNote email={generated.email} />
            <code>{generated.licenseKey}</code>
            <div className="panel-actions">
              <button type="button" className="ghost-button" onClick={() => navigator.clipboard.writeText(generated.licenseKey)}>
                <Copy size={16} />
                Copy Key
              </button>
              <button type="button" className="primary-button" onClick={() => downloadText(`${generated.payload.licenseNumber.replace(/,\s*/g, "_")}.lic`, generated.licenseJson)}>
                <Download size={16} />
                Download .lic
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function RequestLicensePanel({ request, agents, onClose, onSaved }) {
  const requestType = request.requestType || "Activation";
  const [form, setForm] = useState({
    partnerId: resolveRequestPartnerId(request, agents),
    licenseNumber: buildLicenseNumber(request.tallyLicense),
    machineId: request.machineId || "",
    tallyLicense: request.tallyLicense || "",
    startDate: request.startDate || today,
    endDate: request.endDate || nextYear,
  });
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const generateFromRequest = async () => {
    if (
      !form.machineId.trim() ||
      !form.tallyLicense.trim() ||
      !form.startDate ||
      !form.endDate ||
      form.endDate < form.startDate
    ) {
      setError("Enter valid license details before generating.");
      return;
    }

    setSaving(true);
    try {
      const nextLicense = await api.generateLicense({
        ...form,
        licenseNumber: buildLicenseNumber(form.tallyLicense),
      });

      const savedLicense = await api.createLicense({
        requestId: request.id,
        customerId: request.customerId,
        partnerId: form.partnerId || request.partnerDbId || "",
        referenceId: request.referenceId || "",
        licenseNumber: nextLicense.payload.licenseNumber,
        machineId: nextLicense.payload.machineId,
        tallyLicense: nextLicense.payload.tallyLicense,
        startDate: nextLicense.payload.startDate,
        endDate: nextLicense.payload.endDate,
        licenseKey: nextLicense.licenseKey,
        licenseJson: nextLicense.licenseJson,
      });

      setGenerated({ ...(savedLicense?.generatedLicense || nextLicense), email: savedLicense?.email });
      await onSaved();
    } catch (err) {
      setError(err.message || "Unable to generate license from request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-backdrop">
      <section className="generation-panel">
        <div className="panel-head">
          <div>
            <h2>Generate From {requestType} Request</h2>
            <p>{request.customerName} · {request.company}</p>
          </div>
          <button type="button" className="icon-action" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        {!generated && (
          <div className="form-grid renew-form">
            <div className="saved-customer wide">
              <Inbox size={18} />
              <div>
                <strong>{request.sourceSubject || `${requestType} request`}</strong>
                <span>
                  {request.sourceEmail || formatDateTime(request.createdAt)}
                  {(request.partnerCode || request.partnerReference) ? ` · ${request.partnerCode || request.partnerReference}` : ""}
                  {request.referenceId ? ` · Ref: ${request.referenceId}` : ""}
                </span>
              </div>
            </div>
            <SelectField
              label="Partnersss"
              value={form.partnerId}
              disabled={true}
              onChange={(value) => updateForm("partnerId", value)}
              options={agents.map((agent) => ({
                value: String(agent.id),
                label: agent.partnerId || agent.partnerCode
                  ? `${agent.partnerId || agent.partnerCode} - ${agent.firmName || agent.name}`
                  : agent.firmName
                    ? `${agent.firmName} - ${agent.name}`
                    : agent.name,
              }))}
              placeholder={request.partnerReference ? `Unmatched: ${request.partnerReference}` : "No partner"}
              wide
            />
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => { }} wide readOnly />
            <Field label="Machine Code" value={form.machineId} onChange={(value) => updateForm("machineId", value)} wide />
            <Field label="Tally License" value={form.tallyLicense} onChange={(value) => updateForm("tallyLicense", value)} wide />
            <Field label="Start Date" type="date" value={form.startDate} onChange={(value) => updateForm("startDate", value)} />
            <Field label="End Date" type="date" value={form.endDate} onChange={(value) => updateForm("endDate", value)} />
            <button type="button" className="ghost-button" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="primary-button" onClick={generateFromRequest} disabled={saving}>
              <KeyRound size={18} />
              {saving ? "Generating..." : "Generate License"}
            </button>
          </div>
        )}

        {generated && (
          <div className="generated-box">
            <CheckCircle2 size={42} />
            <h3>Request completed and license saved</h3>
            <EmailDeliveryNote email={generated.email} />
            <code>{generated.licenseKey}</code>
            <div className="panel-actions">
              <button type="button" className="ghost-button" onClick={() => navigator.clipboard.writeText(generated.licenseKey)}>
                <Copy size={16} />
                Copy Key
              </button>
              <button type="button" className="primary-button" onClick={() => downloadText(`${generated.payload.licenseNumber.replace(/,\s*/g, "_")}.lic`, generated.licenseJson)}>
                <Download size={16} />
                Download .lic
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function LicenseGenerationPanel({ agents, onClose, onSaved }) {
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [savedCustomer, setSavedCustomer] = useState(null);
  const [licenseForm, setLicenseForm] = useState(emptyLicense);
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const customerValid = useMemo(
    () => customer.name.trim() && customer.company.trim(),
    [customer]
  );

  const licenseValid = useMemo(
    () => {
      return (
        licenseForm.machineId.trim() &&
        licenseForm.tallyLicense.trim() &&
        licenseForm.startDate &&
        licenseForm.endDate &&
        licenseForm.endDate >= licenseForm.startDate
      );
    },
    [licenseForm]
  );

  const updateCustomer = (field, value) => {
    setCustomer((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const updateLicense = (field, value) => {
    setLicenseForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const saveCustomerAndNext = async () => {
    if (!customerValid) {
      setError("Customer name and company are required.");
      return;
    }

    setSaving(true);
    try {
      const nextCustomer = await api.createCustomer(customer);
      setSavedCustomer(nextCustomer);
      setStep(2);
    } catch (err) {
      setError(err.message || "Unable to save customer.");
    } finally {
      setSaving(false);
    }
  };

  const generateAndSave = async () => {
    if (!licenseValid) {
      setError("Enter valid license details before generating.");
      return;
    }

    setSaving(true);
    try {
      const nextLicense = await api.generateLicense({
        ...licenseForm,
        licenseNumber: buildLicenseNumber(licenseForm.tallyLicense),
      });

      const savedLicense = await api.createLicense({
        customerId: savedCustomer.id,
        licenseNumber: nextLicense.payload.licenseNumber,
        machineId: nextLicense.payload.machineId,
        tallyLicense: nextLicense.payload.tallyLicense,
        startDate: nextLicense.payload.startDate,
        endDate: nextLicense.payload.endDate,
        licenseKey: nextLicense.licenseKey,
        licenseJson: nextLicense.licenseJson,
      });

      setGenerated({ ...(savedLicense?.generatedLicense || nextLicense), email: savedLicense?.email });
      await onSaved();
      setStep(3);
    } catch (err) {
      setError(err.message || "Unable to generate license.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-backdrop">
      <section className="generation-panel">
        <div className="panel-head">
          <div>
            <h2>Generate New License</h2>
            <p>Step {step} of 3</p>
          </div>
          <button type="button" className="icon-action" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="step-tabs">
          <span className={step >= 1 ? "active" : ""}>Customer</span>
          <span className={step >= 2 ? "active" : ""}>License</span>
          <span className={step >= 3 ? "active" : ""}>Done</span>
        </div>

        {error && <div className="form-error">{error}</div>}

        {step === 1 && (
          <div className="form-grid">
            <SelectField
              label="Partner"
              value={customer.agentId}
              onChange={(value) => updateCustomer("agentId", value)}
              options={agents.map((agent) => ({
                value: String(agent.id),
                label: agent.firmName ? `${agent.firmName} - ${agent.name}` : agent.name,
              }))}
              placeholder="No partner"
              wide
            />
            <Field label="Customer Name" value={customer.name} onChange={(value) => updateCustomer("name", value)} />
            <Field label="Company" value={customer.company} onChange={(value) => updateCustomer("company", value)} />
            <Field label="Email" value={customer.email} onChange={(value) => updateCustomer("email", value)} />
            <Field label="Phone" value={customer.phone} onChange={(value) => updateCustomer("phone", value)} />
            <label className="form-field wide">
              <span>Notes</span>
              <textarea value={customer.notes} onChange={(event) => updateCustomer("notes", event.target.value)} />
            </label>
            <button type="button" className="primary-button wide" onClick={saveCustomerAndNext} disabled={saving}>
              {saving ? "Saving..." : "Save Customer & Next"}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="form-grid">
            <div className="saved-customer wide">
              <Users size={18} />
              <div>
                <strong>{savedCustomer?.name}</strong>
                <span>{savedCustomer?.company}</span>
              </div>
            </div>
            <Field label="License Number" value={buildLicenseNumber(licenseForm.tallyLicense)} onChange={() => { }} readOnly />
            <Field label="Machine Code" value={licenseForm.machineId} onChange={(value) => updateLicense("machineId", value)} />
            <Field label="Start Date" type="date" value={licenseForm.startDate} onChange={(value) => updateLicense("startDate", value)} />
            <Field label="End Date" type="date" value={licenseForm.endDate} onChange={(value) => updateLicense("endDate", value)} />
            <Field label="Tally License" value={licenseForm.tallyLicense} onChange={(value) => updateLicense("tallyLicense", value)} wide />
            <button type="button" className="ghost-button" onClick={() => setStep(1)}>
              Back
            </button>
            <button type="button" className="primary-button" onClick={generateAndSave} disabled={saving}>
              <KeyRound size={18} />
              {saving ? "Generating..." : "Generate & Save"}
            </button>
          </div>
        )}

        {step === 3 && generated && (
          <div className="generated-box">
            <CheckCircle2 size={42} />
            <h3>License generated and saved</h3>
            <EmailDeliveryNote email={generated.email} />
            <code>{generated.licenseKey}</code>
            <div className="panel-actions">
              <button type="button" className="ghost-button" onClick={() => navigator.clipboard.writeText(generated.licenseKey)}>
                <Copy size={16} />
                Copy Key
              </button>
              <button type="button" className="primary-button" onClick={() => downloadText(`${generated.payload.licenseNumber.replace(/,\s*/g, "_")}.lic`, generated.licenseJson)}>
                <Download size={16} />
                Download .lic
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", wide = false, readOnly = false, placeholder = "" }) {
  return (
    <label className={`form-field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        readOnly={readOnly}
      />
    </label>
  );
}

function SelectField({ label, value, onChange, options, disabled = false, placeholder, wide = false }) {
  return (
    <label className={`form-field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <select value={value} disabled onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmailDeliveryNote({ email }) {
  if (!email) return null;

  return (
    <p className={`email-delivery ${email.sent ? "sent" : "failed"}`}>
      {email.sent
        ? "License email sent to customer."
        : `License saved, but email was not sent: ${email.error}`}
    </p>
  );
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default LicenseAdminApp;
