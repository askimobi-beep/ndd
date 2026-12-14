import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  XCircleIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import TopNavbar from "../components/TopNavbar";
import RegisterUserModal from "../components/RegisterUserModal";
import { apiRequest } from "../utils/api";
import { getAuthUser, hasAnyRole } from "../utils/auth";

export default function AgentPage() {
  const user = getAuthUser();
  const canManageAgents = hasAnyRole(user?.role, ["SUPERVISOR"]);
  const canViewAgents = hasAnyRole(user?.role, ["ADMIN", "SUPERVISOR"]);
  const canApproveUsers = hasAnyRole(user?.role, ["ADMIN"]);
  const canEditAgents = hasAnyRole(user?.role, ["SUPERVISOR"]);
  const canBlockAgents = hasAnyRole(user?.role, ["ADMIN", "SUPERVISOR"]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notification, setNotification] = useState({ text: "", type: "success" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [editingUserId, setEditingUserId] = useState("");
  const [editFormData, setEditFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    office: "",
  });
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showAssignSupervisorModal, setShowAssignSupervisorModal] = useState(false);
  const [assigningAgent, setAssigningAgent] = useState(null);
  const [assignableSupervisors, setAssignableSupervisors] = useState([]);
  const [assignSupervisorSearch, setAssignSupervisorSearch] = useState("");
  const [selectedSupervisorId, setSelectedSupervisorId] = useState("");
  const [isAssignSupervisorsLoading, setIsAssignSupervisorsLoading] = useState(false);
  const [isAssigningSupervisor, setIsAssigningSupervisor] = useState(false);
  const [formData, setFormData] = useState({
    userRole: "AGENT",
    office: "Jenkintown, PA 19046",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
  });

  const generatePassword = () => {
    const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
    let generated = "";

    for (let index = 0; index < 10; index += 1) {
      generated += charset[Math.floor(Math.random() * charset.length)];
    }

    setFormData((prev) => ({ ...prev, password: generated }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({
      userRole: "AGENT",
      office: "Jenkintown, PA 19046",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
    });
  };

  const loadAgents = useCallback(async () => {
    if (!canViewAgents) {
      return;
    }

    try {
      setIsLoading(true);
      const data = await apiRequest("/api/users?role=AGENT");
      setRecords(data.users || []);
    } catch (error) {
      setNotification({ text: error.message || "Unable to load agents", type: "error" });
    } finally {
      setIsLoading(false);
    }
  }, [canViewAgents]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return records;
    }

    return records.filter((record) => {
      const fullName = `${record.firstName || ""} ${record.lastName || ""}`.toLowerCase();
      return (
        fullName.includes(query) ||
        String(record.email || "").toLowerCase().includes(query) ||
        String(record.phone || "").toLowerCase().includes(query)
      );
    });
  }, [records, search]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      const data = await apiRequest("/api/users/agents", {
        method: "POST",
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          office: formData.office,
        }),
      });

      setNotification({ text: data.message || "Agent created successfully", type: "success" });
      setIsModalOpen(false);
      resetForm();
      await loadAgents();
    } catch (error) {
      setNotification({ text: error.message || "Unable to create agent", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (record) => {
    setEditingUserId(record._id);
    setEditFormData({
      firstName: record.firstName || "",
      lastName: record.lastName || "",
      email: record.email || "",
      phone: record.phone || "",
      office: record.office || "",
    });
    setIsEditOpen(true);
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsEditSubmitting(true);
      const data = await apiRequest(`/api/users/${editingUserId}`, {
        method: "PATCH",
        body: JSON.stringify(editFormData),
      });

      if (data.user) {
        setRecords((prev) => prev.map((record) => (record._id === data.user._id ? data.user : record)));
      }

      setNotification({ text: data.message || "Agent updated successfully", type: "success" });
      setIsEditOpen(false);
    } catch (error) {
      setNotification({ text: error.message || "Unable to update agent", type: "error" });
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const toggleStatus = async (record) => {
    try {
      const data = await apiRequest(`/api/users/${record._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !record.isActive }),
      });

      if (data.user) {
        setRecords((prev) => prev.map((item) => (item._id === data.user._id ? data.user : item)));
      }

      setNotification({
        text: data.user?.isActive ? "Agent activated successfully" : "Agent blocked successfully",
        type: "success",
      });
    } catch (error) {
      setNotification({ text: error.message || "Unable to update agent status", type: "error" });
    }
  };

  const approveUser = async (record) => {
    try {
      const data = await apiRequest(`/api/users/${record._id}/approval`, {
        method: "PATCH",
        body: JSON.stringify({ isApprovedByAdmin: true }),
      });

      if (data.user) {
        setRecords((prev) => prev.map((item) => (item._id === data.user._id ? data.user : item)));
      }

      setNotification({ text: data.message || "Agent approved successfully", type: "success" });
    } catch (error) {
      setNotification({ text: error.message || "Unable to approve agent", type: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deletingRecord?._id) return;
    try {
      setIsDeleting(true);
      await apiRequest(`/api/users/${deletingRecord._id}`, { method: "DELETE" });
      setRecords((prev) => prev.filter((r) => r._id !== deletingRecord._id));
      setNotification({ text: "Agent deleted successfully", type: "success" });
      setShowDeleteModal(false);
      setDeletingRecord(null);
    } catch (error) {
      setNotification({ text: error.message || "Unable to delete agent", type: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  const openAssignSupervisorModal = async (record) => {
    try {
      setShowAssignSupervisorModal(true);
      setAssigningAgent(record);
      setAssignSupervisorSearch("");
      setSelectedSupervisorId("");
      setIsAssignSupervisorsLoading(true);

      const data = await apiRequest("/api/users?role=SUPERVISOR");
      const availableSupervisors = Array.isArray(data.users)
        ? data.users.filter((supervisor) => Boolean(supervisor?.isActive))
        : [];

      setAssignableSupervisors(availableSupervisors);
    } catch (error) {
      setNotification({ text: error.message || "Unable to load supervisors", type: "error" });
      setShowAssignSupervisorModal(false);
      setAssigningAgent(null);
    } finally {
      setIsAssignSupervisorsLoading(false);
    }
  };

  const closeAssignSupervisorModal = () => {
    setShowAssignSupervisorModal(false);
    setAssigningAgent(null);
    setAssignableSupervisors([]);
    setAssignSupervisorSearch("");
    setSelectedSupervisorId("");
    setIsAssignSupervisorsLoading(false);
    setIsAssigningSupervisor(false);
  };

  const filteredAssignableSupervisors = useMemo(() => {
    const query = String(assignSupervisorSearch || "").trim().toLowerCase();
    if (!query) {
      return assignableSupervisors;
    }

    return assignableSupervisors.filter((supervisor) => {
      const fullName = `${supervisor.firstName || ""} ${supervisor.lastName || ""}`.trim().toLowerCase();
      const email = String(supervisor.email || "").toLowerCase();
      return fullName.includes(query) || email.includes(query);
    });
  }, [assignableSupervisors, assignSupervisorSearch]);

  const assignSupervisorToAgent = async () => {
    if (!assigningAgent?._id || !selectedSupervisorId) {
      setNotification({ text: "Please select a supervisor", type: "error" });
      return;
    }

    try {
      setIsAssigningSupervisor(true);
      const data = await apiRequest(`/api/users/${assigningAgent._id}/assign-supervisor`, {
        method: "PATCH",
        body: JSON.stringify({ supervisorId: selectedSupervisorId }),
      });

      if (data.user) {
        setRecords((prev) => prev.map((item) => (item._id === data.user._id ? data.user : item)));
      }

      const selectedSupervisor = assignableSupervisors.find((supervisor) => String(supervisor._id) === String(selectedSupervisorId));
      const supervisorName = `${selectedSupervisor?.firstName || ""} ${selectedSupervisor?.lastName || ""}`.trim() || selectedSupervisor?.email || "Supervisor";
      const agentName = `${assigningAgent?.firstName || ""} ${assigningAgent?.lastName || ""}`.trim() || "Agent";

      setNotification({
        text: data.message || `${supervisorName} assigned to ${agentName} successfully`,
        type: "success",
      });
      closeAssignSupervisorModal();
    } catch (error) {
      setNotification({ text: error.message || "Unable to assign supervisor", type: "error" });
    } finally {
      setIsAssigningSupervisor(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-accent">
      <TopNavbar />

      <div className="flex-1 px-6 py-8 lg:px-8">
        <div className="w-full space-y-8">
          <div className="rounded-[28px] bg-gradient-to-r from-primary via-secondary to-[#1f3c97] p-5 text-white shadow-[0_16px_40px_rgba(0,87,231,0.20)]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-2xl font-semibold lg:text-3xl">Agent Management</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                  Manage agent records and account access.
                </p>
              </div>

              {canManageAgents && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-base font-semibold text-primary transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-100 hover:shadow-xl"
                >
                  <PlusIcon className="h-5 w-5" />
                  Add Agent
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_14px_40px_rgba(15,23,42,0.08)] lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">Filters</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">Refine agent records</h3>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 focus-within:border-primary focus-within:bg-white focus-within:ring-4 focus-within:ring-primary/10 sm:min-w-[240px]">
                <MagnifyingGlassIcon className="h-5 w-5 flex-shrink-0 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search agents…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary">Last Week</button>
              <button className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary">Last Month</button>
              <button className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary">Last 2 Months</button>
              <button className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary hover:bg-primary/5 hover:text-primary">Last 6 Months</button>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_14px_40px_rgba(15,23,42,0.08)] lg:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-semibold text-slate-900">Agent Table</h3>
              {isLoading && <p className="text-sm text-slate-500">Loading...</p>}
            </div>

            {canViewAgents && filteredRecords.length > 0 && (
              <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Supervisor</th>
                      <th className="px-4 py-3 font-semibold">Phone</th>
                      <th className="px-4 py-3 font-semibold">Office</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Approval</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr key={record._id} className="border-t border-slate-100">
                        <td className="px-4 py-3 text-slate-700">{`${record.firstName || ""} ${record.lastName || ""}`.trim()}</td>
                        <td className="px-4 py-3 text-slate-700">{record.email || "-"}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {record.createdBy
                            ? `${record.createdBy.firstName || ""} ${record.createdBy.lastName || ""}`.trim() || record.createdBy.email || "-"
                            : "Unassigned"}
                          <div className="mt-1">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${record.createdBy ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                            >
                              {record.createdBy ? "Assigned" : "Unassigned"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{record.phone || "-"}</td>
                        <td className="px-4 py-3 text-slate-700">{record.office || "-"}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${record.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                            {record.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {record.requiresAdminApproval ? (
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${record.isApprovedByAdmin ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {record.isApprovedByAdmin ? "Approved" : "Pending"}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Not Required</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {canApproveUsers && record.requiresAdminApproval && !record.isApprovedByAdmin && (
                              <button
                                onClick={() => approveUser(record)}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            )}
                            {canEditAgents && (
                              <button
                                onClick={() => openEditModal(record)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-primary hover:text-primary"
                              >
                                <PencilSquareIcon className="h-4 w-4" />
                                Edit
                              </button>
                            )}
                            {canBlockAgents && (
                              <button
                                onClick={() => toggleStatus(record)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${record.isActive ? "bg-red-500 hover:bg-red-600" : "bg-emerald-600 hover:bg-emerald-700"}`}
                              >
                                {record.isActive ? "Block" : "Activate"}
                              </button>
                            )}
                            {canApproveUsers && (
                              <button
                                onClick={() => { setDeletingRecord(record); setShowDeleteModal(true); }}
                                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                              >
                                Delete
                              </button>
                            )}
                            {canApproveUsers && !record.createdBy && (
                              <button
                                onClick={() => openAssignSupervisorModal(record)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                              >
                                <UserPlusIcon className="h-4 w-4" />
                                Assign Supervisor
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {canViewAgents && !isLoading && filteredRecords.length === 0 && (
              <div className="mt-8 rounded-2xl border border-dashed border-primary/20 bg-slate-50 p-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <XCircleIcon className="h-8 w-8" />
                </div>
                <h4 className="mt-4 text-xl font-semibold text-slate-900">No Agent Records Found</h4>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">No agent records available right now.</p>
              </div>
            )}

            {notification.text && (
              <p className={`mx-auto mt-6 max-w-xl rounded-2xl px-4 py-3 text-sm font-medium ${notification.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                {notification.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 px-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-semibold text-slate-900">Edit Agent</h3>
              <button
                onClick={() => setIsEditOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-primary hover:text-primary"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">First Name</label>
                  <input name="firstName" value={editFormData.firstName} onChange={handleEditChange} placeholder="First Name" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white" required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Last Name</label>
                  <input name="lastName" value={editFormData.lastName} onChange={handleEditChange} placeholder="Last Name" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white" required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
                  <input name="email" value={editFormData.email} onChange={handleEditChange} placeholder="Email" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white" required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Phone</label>
                  <input name="phone" value={editFormData.phone} onChange={handleEditChange} placeholder="Phone" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white" />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Office</label>
                <input name="office" value={editFormData.office} onChange={handleEditChange} placeholder="Office" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white" />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsEditOpen(false)} className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-primary hover:text-primary">Cancel</button>
                <button type="submit" disabled={isEditSubmitting} className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-70">
                  {isEditSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <RegisterUserModal
        isOpen={isModalOpen}
        title="Register New Agent"
        submitLabel="Save Agent"
        formData={formData}
        showOfficeField
        onClose={() => setIsModalOpen(false)}
        onChange={handleChange}
        onGeneratePassword={generatePassword}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />

      {showDeleteModal && deletingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-base font-semibold text-slate-900">Delete Agent?</h3>
            </div>
            <div className="p-5">
              <p className="text-sm text-slate-600">
                Permanently delete <strong>{`${deletingRecord.firstName || ""} ${deletingRecord.lastName || ""}`.trim()}</strong>? This action cannot be undone.
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => { setShowDeleteModal(false); setDeletingRecord(null); }}
                  disabled={isDeleting}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAssignSupervisorModal && assigningAgent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Assign Supervisor - {`${assigningAgent.firstName || ""} ${assigningAgent.lastName || ""}`.trim() || "Agent"}
              </h3>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Search Supervisor</label>
                <input
                  type="text"
                  value={assignSupervisorSearch}
                  onChange={(event) => setAssignSupervisorSearch(event.target.value)}
                  placeholder="Search by name or email"
                  disabled={isAssignSupervisorsLoading || isAssigningSupervisor}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </div>

              <label className="block text-sm font-semibold text-slate-700">Select Supervisor</label>
              <select
                value={selectedSupervisorId}
                onChange={(event) => setSelectedSupervisorId(event.target.value)}
                disabled={isAssignSupervisorsLoading || isAssigningSupervisor}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                <option value="">Choose a supervisor</option>
                {filteredAssignableSupervisors.map((supervisor) => (
                  <option key={supervisor._id} value={supervisor._id}>
                    {`${supervisor.firstName || ""} ${supervisor.lastName || ""}`.trim() || supervisor.email || "Supervisor"}
                  </option>
                ))}
              </select>

              {!isAssignSupervisorsLoading && filteredAssignableSupervisors.length === 0 && (
                <p className="text-xs text-slate-500">No active supervisors available for assignment.</p>
              )}

              <div className="mt-5 flex gap-3">
                <button
                  onClick={closeAssignSupervisorModal}
                  disabled={isAssigningSupervisor}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  onClick={assignSupervisorToAgent}
                  disabled={!selectedSupervisorId || isAssigningSupervisor || isAssignSupervisorsLoading}
                  className="flex-1 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAssigningSupervisor ? "Assigning..." : "Assign"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}