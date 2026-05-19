import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Copy,
  Trash2,

  Download,
  FileKey2,
  Inbox,
  KeyRound,
  LayoutDashboard,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";

const api = window.licenseAdmin;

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

const buildLicenseNumber = (tallyLicense) =>
  String(tallyLicense || "").trim() ? `FSCLN${String(tallyLicense).trim().toUpperCase()}` : "";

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

  const loadData = async () => {
    setLoading(true);
    const [
      nextDashboard,
      nextActivations,
      nextActivationRequests,
      nextCustomers,
      nextAgents,
      nextEmailStatus,
    ] = await Promise.all([
      api.getDashboard(),
      api.listActivations(),
      api.listActivationRequests(),
      api.listCustomers(),
      api.listAgents(),
      api.getActivationEmailStatus(),
    ]);
    setDashboard(nextDashboard);
    setActivations(nextActivations);
    setActivationRequests(nextActivationRequests);
    setCustomers(nextCustomers);
    setAgents(nextAgents);
    setEmailStatus(nextEmailStatus);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!api.onActivationRequestsChanged) return undefined;
    return api.onActivationRequestsChanged(() => loadData());
  }, []);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "activations", label: "Activations", icon: FileKey2 },
    { id: "requests", label: "Activation Requests", icon: Inbox },
    { id: "customers", label: "Customers", icon: Users },
    { id: "agents", label: "Agents", icon: UserRoundPlus },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand-block">
          <div className="brand-logo-slot">Logo</div>
          <div>
            <strong>License Admin</strong>
            <span>AR Infotech</span>
          </div>
        </div>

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
        <header className="admin-topbar">
          <div className="topbar-logo-space">Logo</div>
          <div>
            <h1>AR Infotech License Generator</h1>
            <p>Generate and manage customer license activations</p>
          </div>
          <button type="button" className="icon-action" onClick={loadData} title="Refresh">
            <RefreshCw size={18} />
          </button>
        </header>

        <section className="admin-content">
          {activeMenu === "dashboard" && (
            <DashboardView
              dashboard={dashboard}
              recentActivations={activations.slice(0, 5)}
              loading={loading}
              onGenerate={() => setGeneratorOpen(true)}
              onRenew={setRenewActivation}
              onEdit={setEditActivation}
              onOpenActivations={() => setActiveMenu("activations")}
            />
          )}

          {activeMenu === "activations" && (
            <ActivationsView
              activations={activations}
              loading={loading}
              onGenerate={() => setGeneratorOpen(true)}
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
                await loadData();
              }}
              onGenerate={setRequestToGenerate}
            />
          )}

          {activeMenu === "customers" && (
            <CustomersView loadData={loadData} customers={customers} loading={loading} />
          )}

          {activeMenu === "agents" && (
            <AgentsView agents={agents} loading={loading} onAgentCreated={loadData} />
          )}
        </section>
      </main>

      {isGeneratorOpen && (
        <LicenseGenerationPanel
          agents={agents}
          onClose={() => setGeneratorOpen(false)}
          onSaved={async () => {
            await loadData();
            setActiveMenu("activations");
          }}
        />
      )}

      {renewActivation && (
        <RenewLicensePanel
          activation={renewActivation}
          onClose={() => setRenewActivation(null)}
          onSaved={async () => {
            await loadData();
            setActiveMenu("activations");
          }}
        />
      )}

      {requestToGenerate && (
        <RequestLicensePanel
          request={requestToGenerate}
          onClose={() => setRequestToGenerate(null)}
          onSaved={async () => {
            await loadData();
            setActiveMenu("activations");
          }}
        />
      )}

      {editActivation && (
        <EditActivationPanel
          activation={editActivation}
          onClose={() => setEditActivation(null)}
          onSaved={async () => {
            await loadData();
            setActiveMenu("activations");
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
              <Icon size={22} />
              <span>{card.label}</span>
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
  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Activations</h2>
          <p>List of generated customer license files.</p>
        </div>
        <button type="button" className="primary-button" onClick={onGenerate}>
          <Plus size={18} />
          Generate New License
        </button>
      </div>

      <section className="data-card">
        <ActivationTable
          activations={loading ? [] : activations}
          emptyText={loading ? "Loading activations..." : "No activations generated yet."}
          onRenew={onRenew}
          onEdit={onEdit}
        />
      </section>
    </div>
  );
}

function ActivationRequestsView({ requests, emailStatus, loading, onRefresh, onGenerate }) {
  const pendingRequests = requests.filter((request) => request.status === "Pending");

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Email Requests</h2>
          <p>Activation requests received from mailbox attachments.</p>
        </div>
        <button type="button" className="primary-button" onClick={onRefresh}>
          <MailCheck size={18} />
          Check Mail
        </button>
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
            <p>{pendingRequests.length} request{pendingRequests.length === 1 ? "" : "s"} waiting</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="admin-table request-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Machine Code</th>
                <th>Tally License</th>
                <th>Source</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(loading ? [] : requests).map((request) => (
                <tr key={request.id}>
                  <td>{request.customerName}</td>
                  <td>{request.company}</td>
                  <td className="mono-cell">{request.machineId}</td>
                  <td>{request.tallyLicense}</td>
                  <td>
                    <div className="source-cell">
                      <strong>{request.sourceSubject || "-"}</strong>
                      <span>{request.sourceEmail || formatDateTime(request.createdAt)}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-pill ${request.status === "Completed" ? "" : "pending"}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="primary-button compact"
                      onClick={() => onGenerate(request)}
                      disabled={request.status !== "Pending"}
                    >
                      <KeyRound size={16} />
                      Generate
                    </button>
                  </td>
                </tr>
              ))}
              {!requests.length && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    {loading ? "Loading requests..." : "No activation requests received yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
function CustomersView({ loadData,customers, loading }) {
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
                <th>Agent</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr className="group" key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.company}</td>
                  <td>{customer.email || "-"}</td>
                  <td>{customer.phone || "-"}</td>
                  <td>{customer.agentName || "-"}</td>
                  <td>{formatDate(customer.createdAt || customer.created_at)}</td>
                  <td>
                    <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                      onClick={() => {
                        const confirmed = window.confirm("Do you want to delete this customer?");
                        if (confirmed) {
                          deleteCustomer(customer.id);
                        }
                      }}
                    >
                      <Trash2 color="#ff5454" size={21} />
                    </button>
                  </td>
                </tr>
              ))}
              {!customers.length && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    {loading ? "Loading customers..." : "No customers saved yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AgentsView({ agents, loading, onAgentCreated }) {
  const [agent, setAgent] = useState({ name: "", email: "", phone: "", notes: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateAgent = (field, value) => {
    setAgent((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const saveAgent = async () => {
    if (!agent.name.trim()) {
      setError("Agent name is required.");
      return;
    }

    setSaving(true);
    try {
      await api.createAgent(agent);
      setAgent({ name: "", email: "", phone: "", notes: "" });
      await onAgentCreated();
    } catch (err) {
      setError(err.message || "Unable to save agent.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="view-stack">
      <div className="page-heading-row">
        <div>
          <h2>Agents</h2>
          <p>Add agents and link them with customers during license generation.</p>
        </div>
      </div>

      <section className="data-card agent-create-card">
        <div className="data-card-head">
          <div>
            <h3>Add Agent</h3>
            <p>Create an agent profile for customer linking.</p>
          </div>
        </div>
        <div className="agent-form">
          {error && <div className="form-error wide">{error}</div>}
          <Field label="Agent Name" value={agent.name} onChange={(value) => updateAgent("name", value)} />
          <Field label="Email" value={agent.email} onChange={(value) => updateAgent("email", value)} />
          <Field label="Phone" value={agent.phone} onChange={(value) => updateAgent("phone", value)} />
          <label className="form-field">
            <span>Notes</span>
            <textarea value={agent.notes} onChange={(event) => updateAgent("notes", event.target.value)} />
          </label>
          <button type="button" className="primary-button" onClick={saveAgent} disabled={saving}>
            <Plus size={18} />
            {saving ? "Saving..." : "Add Agent"}
          </button>
        </div>
      </section>

      <section className="data-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Notes</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.email || "-"}</td>
                  <td>{item.phone || "-"}</td>
                  <td>{item.notes || "-"}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
              {!agents.length && (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    {loading ? "Loading agents..." : "No agents saved yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ActivationTable({ activations, emptyText, onRenew, onEdit }) {
  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>License No</th>
            <th>Customer</th>
            <th>Company</th>
            <th>Machine Code</th>
            <th>Tally License</th>
            <th>Expiry</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {activations.map((activation) => (
            <tr key={activation.id}>
              <td>{activation.licenseNumber}</td>
              <td>{activation.customerName}</td>
              <td>{activation.company}</td>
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
              <td colSpan={8} className="empty-cell">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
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
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => {}} wide readOnly />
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

      setGenerated({ ...nextLicense, email: savedLicense?.email });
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
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => {}} wide readOnly />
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

function RequestLicensePanel({ request, onClose, onSaved }) {
  const [form, setForm] = useState({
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
        licenseNumber: nextLicense.payload.licenseNumber,
        machineId: nextLicense.payload.machineId,
        tallyLicense: nextLicense.payload.tallyLicense,
        startDate: nextLicense.payload.startDate,
        endDate: nextLicense.payload.endDate,
        licenseKey: nextLicense.licenseKey,
        licenseJson: nextLicense.licenseJson,
      });

      setGenerated({ ...nextLicense, email: savedLicense?.email });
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
            <h2>Generate From Request</h2>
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
                <strong>{request.sourceSubject || "Activation request email"}</strong>
                <span>{request.sourceEmail || formatDateTime(request.createdAt)}</span>
              </div>
            </div>
            <Field label="License Number" value={buildLicenseNumber(form.tallyLicense)} onChange={() => {}} wide readOnly />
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

      setGenerated({ ...nextLicense, email: savedLicense?.email });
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
              label="Agent"
              value={customer.agentId}
              onChange={(value) => updateCustomer("agentId", value)}
              options={agents.map((agent) => ({ value: String(agent.id), label: agent.name }))}
              placeholder="No agent"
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
            <Field label="License Number" value={buildLicenseNumber(licenseForm.tallyLicense)} onChange={() => {}} readOnly />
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

function Field({ label, value, onChange, type = "text", wide = false, readOnly = false }) {
  return (
    <label className={`form-field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={readOnly}
      />
    </label>
  );
}

function SelectField({ label, value, onChange, options, placeholder, wide = false }) {
  return (
    <label className={`form-field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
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
