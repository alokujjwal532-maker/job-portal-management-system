
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { API, apiFetch } from "./api";


interface Session {
    token: string;
    user: {
        name: string;
        role: string;
    };
}

interface Job {
    _id: string;
    title: string;
    description: string;
    company: string;
    location: string;
    salary: number;
    jobType: string;
    experience: string;
    skills: string[];
    vacancies: number;
    status: "open" | "closed";
    postedBy?: {
        name: string;
        email: string;
    } | null;
}

interface Candidate {
    _id: string;
    applicant: {
        name: string;
        email: string;
    } | null;
    coverLetter: string;
    status: string;
    resume?: string;
}

interface PortalUser {
    _id: string;
    name: string;
    email: string;
    role: string;
}

interface JobForm {
    title: string;
    description: string;
    company: string;
    location: string;
    salary: string;
    jobType: string;
    experience: string;
    skills: string;
    vacancies: string;
}

const emptyForm: JobForm = {
    title: "",
    description: "",
    company: "",
    location: "",
    salary: "",
    jobType: "Full-time",
    experience: "",
    skills: "",
    vacancies: "1"
};

// Common API request

async function request<T>(
    token: string,
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {

    const headers = new Headers(options.headers);

    headers.set(
        "Authorization",
        `Bearer ${token}`
    );

    if (options.body) {
        headers.set(
            "Content-Type",
            "application/json"
        );
    }

    const response = await apiFetch(`${API}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(
            data.message || "Request failed"
        );
    }

    return data as T;
}

const errorMessage = (error: unknown) =>
    error instanceof Error
        ? error.message
        : "Something went wrong";

export default function ManagementDashboard({
    session
}: {
    session: Session;
}) {

    const isAdmin = session.user.role === "admin";
    const token = session.token;

    const [jobs, setJobs] = useState<Job[]>([]);
    const [users, setUsers] = useState<PortalUser[]>([]);
    const [candidates, setCandidates] = useState<Candidate[]>([]);

    const [form, setForm] = useState<JobForm>(emptyForm);
    const [showForm, setShowForm] = useState(false);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [selectedJobId, setSelectedJobId] = useState("");

    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);

    const [loading, setLoading] = useState(true);
    const [loadingCandidates, setLoadingCandidates] = useState(false);
    const [busy, setBusy] = useState(false);
    const [refresh, setRefresh] = useState(0);

    const [tab, setTab] = useState<"jobs" | "users">("jobs");

    const reload = () => setRefresh(previous => previous + 1);

    // Get dashboard data

    useEffect(() => {

        let active = true;

        setLoading(true);

        Promise.all([
            request<{ jobs: Job[] }>(
                token,
                "/management/jobs"
            ),

            isAdmin
                ? request<{ users: PortalUser[] }>(
                    token,
                    "/management/users"
                  )
                : Promise.resolve({ users: [] as PortalUser[] })
        ])

            .then(([jobsData, usersData]) => {

                if (!active) return;

                setJobs(jobsData.jobs);
                setUsers(usersData.users);
            })

            .catch(error => {

                if (!active) return;

                setFailed(true);
                setMessage(errorMessage(error));
            })

            .finally(() => {

                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };

    }, [token, isAdmin, refresh]);

    // Get applicants for selected job

    useEffect(() => {

        if (!selectedJobId || isAdmin) {
            setCandidates([]);
            setLoadingCandidates(false);
            return;
        }

        let active = true;

        setLoadingCandidates(true);

        request<{ applications: Candidate[] }>(
            token,
            `/applications/job/${selectedJobId}`
        )

            .then(data => {

                if (active) {
                    setCandidates(data.applications);
                }
            })

            .catch(error => {

                if (!active) return;

                setCandidates([]);
                setFailed(true);
                setMessage(errorMessage(error));
            })

            .finally(() => {

                if (active) {
                    setLoadingCandidates(false);
                }
            });

        return () => {
            active = false;
        };

    }, [token, selectedJobId, isAdmin, refresh]);

    const updateField = (
        field: keyof JobForm,
        value: string
    ) => {

        setForm(previous => ({
            ...previous,
            [field]: value
        }));
    };

    // Create or update job

    const handleSaveJob = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        setBusy(true);
        setMessage("");
        setFailed(false);

        try {

            const body = {
                ...form,
                salary: Number(form.salary),
                vacancies: Number(form.vacancies),
                skills: form.skills
                    .split(",")
                    .map(skill => skill.trim())
                    .filter(Boolean)
            };

            const endpoint = editingId
                ? `/jobs/${editingId}`
                : "/jobs";

            await request(token, endpoint, {
                method: editingId ? "PUT" : "POST",
                body: JSON.stringify(body)
            });

            setMessage(
                editingId
                    ? "Job updated successfully"
                    : "Job posted successfully"
            );

            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
            reload();

        } catch (error) {

            setFailed(true);
            setMessage(errorMessage(error));

        } finally {
            setBusy(false);
        }
    };

    // Open edit form

    const handleEdit = (job: Job) => {

        setEditingId(job._id);

        setForm({
            title: job.title,
            description: job.description,
            company: job.company,
            location: job.location,
            salary: String(job.salary),
            jobType: job.jobType,
            experience: job.experience,
            skills: job.skills.join(", "),
            vacancies: String(job.vacancies)
        });

        setShowForm(true);
    };

    // Delete job

    const handleDelete = async (id: string) => {

        if (!window.confirm("Delete this job permanently?")) {
            return;
        }

        setBusy(true);
        setMessage("");
        setFailed(false);

        try {

            await request(
                token,
                `/jobs/${id}`,
                { method: "DELETE" }
            );

            if (selectedJobId === id) {
                setSelectedJobId("");
            }

            setMessage("Job deleted successfully");
            reload();

        } catch (error) {

            setFailed(true);
            setMessage(errorMessage(error));

        } finally {
            setBusy(false);
        }
    };

    // Close or reopen job

    const handleJobStatus = async (job: Job) => {

        setBusy(true);
        setMessage("");
        setFailed(false);

        const status = job.status === "open"
            ? "closed"
            : "open";

        try {

            await request(
                token,
                `/management/jobs/${job._id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status })
                }
            );

            setMessage(`Job ${status} successfully`);
            reload();

        } catch (error) {

            setFailed(true);
            setMessage(errorMessage(error));

        } finally {
            setBusy(false);
        }
    };

    // Update candidate application status

    const handleCandidateStatus = async (
        id: string,
        status: string
    ) => {

        setBusy(true);
        setMessage("");
        setFailed(false);

        try {

            await request(
                token,
                `/applications/${id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status })
                }
            );

            setMessage("Application status updated");
            reload();

        } catch (error) {

            setFailed(true);
            setMessage(errorMessage(error));

        } finally {
            setBusy(false);
        }
    };

    // Download candidate resume

    const downloadResume = async (id: string) => {

        setMessage("");
        setFailed(false);

        try {

            const response = await fetch(
                `${API}/applications/${id}/resume`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    "Resume not available or access denied"
                );
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = "candidate-resume.pdf";

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url),
                1000
            );

        } catch (error) {

            setFailed(true);
            setMessage(errorMessage(error));
        }
    };

    const selectedJob = jobs.find(
        job => job._id === selectedJobId
    );

    const stats = [
        {
            label: "Total jobs",
            value: jobs.length
        },
        {
            label: "Open jobs",
            value: jobs.filter(job => job.status === "open").length
        },
        {
            label: "Closed jobs",
            value: jobs.filter(job => job.status === "closed").length
        }
    ];

    if (isAdmin) {

        stats.push(
            {
                label: "Total users",
                value: users.length
            },
            {
                label: "Job seekers",
                value: users.filter(
                    user => user.role === "jobseeker"
                ).length
            },
            {
                label: "Recruiters",
                value: users.filter(
                    user => user.role === "recruiter"
                ).length
            }
        );
    }

    return (

        <main className="container dashboard">

            <div className="section-header">

                <div>

                    <h1>
                        {isAdmin
                            ? "Admin Dashboard"
                            : "Recruiter Dashboard"}
                    </h1>

                    <p className="muted">
                        Welcome, {session.user.name}
                    </p>

                </div>

                {!isAdmin && (

                    <button onClick={() => {

                        setForm(emptyForm);
                        setEditingId(null);
                        setShowForm(true);

                    }}>
                        + Post new job
                    </button>
                )}

            </div>

            {/* Statistics */}

            <div className="stats-grid">

                {stats.map(stat => (

                    <div
                        className="stat-card"
                        key={stat.label}
                    >
                        <span className="muted">
                            {stat.label}
                        </span>

                        <strong>{stat.value}</strong>
                    </div>

                ))}

            </div>

            {message && (

                <p
                    className={
                        failed
                            ? "error"
                            : "success-message"
                    }
                    role="status"
                >
                    {message}
                </p>

            )}

            {/* Create and edit job form */}

            {!isAdmin && showForm && (

                <section className="panel">

                    <div className="section-header">

                        <h2>
                            {editingId
                                ? "Edit job"
                                : "Post a new job"}
                        </h2>

                        <button
                            className="secondary-button"
                            disabled={busy}
                            onClick={() => setShowForm(false)}
                        >
                            Cancel
                        </button>

                    </div>

                    <form onSubmit={handleSaveJob}>

                        <div className="management-form">

                            <label>
                                Job title
                                <input
                                    value={form.title}
                                    onChange={e =>
                                        updateField("title", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Company name
                                <input
                                    value={form.company}
                                    onChange={e =>
                                        updateField("company", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Location
                                <input
                                    value={form.location}
                                    onChange={e =>
                                        updateField("location", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Annual salary (INR)
                                <input
                                    type="number"
                                    min="0"
                                    value={form.salary}
                                    onChange={e =>
                                        updateField("salary", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Job type
                                <select
                                    value={form.jobType}
                                    onChange={e =>
                                        updateField("jobType", e.target.value)
                                    }
                                >
                                    <option>Full-time</option>
                                    <option>Part-time</option>
                                    <option>Internship</option>
                                    <option>Contract</option>
                                </select>
                            </label>

                            <label>
                                Experience
                                <input
                                    placeholder="0-2 years"
                                    value={form.experience}
                                    onChange={e =>
                                        updateField("experience", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Vacancies
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={form.vacancies}
                                    onChange={e =>
                                        updateField("vacancies", e.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                Skills (comma separated)
                                <input
                                    placeholder="React, JavaScript, Node.js"
                                    value={form.skills}
                                    onChange={e =>
                                        updateField("skills", e.target.value)
                                    }
                                />
                            </label>

                        </div>

                        <label>
                            Job description
                            <textarea
                                value={form.description}
                                onChange={e =>
                                    updateField("description", e.target.value)
                                }
                                rows={5}
                                required
                            />
                        </label>

                        <button disabled={busy}>
                            {busy
                                ? "Saving..."
                                : editingId
                                ? "Save changes"
                                : "Publish job"}
                        </button>

                    </form>

                </section>

            )}

            {/* Admin tabs */}

            {isAdmin && (

                <div className="management-tabs">

                    <button
                        className={tab === "jobs" ? "" : "secondary-button"}
                        onClick={() => setTab("jobs")}
                    >
                        Manage jobs
                    </button>

                    <button
                        className={tab === "users" ? "" : "secondary-button"}
                        onClick={() => setTab("users")}
                    >
                        All users
                    </button>

                </div>

            )}

            {/* Jobs listing */}

            {tab === "jobs" && (

                <section className="panel">

                    <div className="section-header">

                        <h2>
                            {isAdmin ? "All jobs" : "My posted jobs"}
                        </h2>

                        <button
                            className="secondary-button"
                            onClick={reload}
                            disabled={loading}
                        >
                            Refresh
                        </button>

                    </div>

                    {loading && <p>Loading jobs...</p>}

                    {!loading && jobs.length === 0 && (
                        <p className="muted">No jobs found.</p>
                    )}

                    {jobs.map(job => (

                        <div
                            className="managed-job"
                            key={job._id}
                        >

                            <div>

                                <h3>{job.title}</h3>

                                <p className="muted">
                                    {job.company} · {job.location}
                                </p>

                                <p className="muted">
                                    ₹{job.salary.toLocaleString("en-IN")}
                                    {" / year"}
                                </p>

                                {isAdmin && (
                                    <p className="muted">
                                        Posted by: {job.postedBy?.name || "Unknown"}
                                    </p>
                                )}

                                <span className={`status ${job.status}`}>
                                    {job.status}
                                </span>

                            </div>

                            <div className="management-actions">

                                {!isAdmin && (

                                    <>

                                        <button
                                            className="secondary-button"
                                            onClick={() => handleEdit(job)}
                                            disabled={busy}
                                        >
                                            Edit
                                        </button>

                                        <button onClick={() => {

                                            setCandidates([]);
                                            setSelectedJobId(job._id);

                                        }}>
                                            Applicants
                                        </button>

                                    </>

                                )}

                                <button
                                    className="secondary-button"
                                    disabled={busy}
                                    onClick={() => handleJobStatus(job)}
                                >
                                    {job.status === "open"
                                        ? "Close"
                                        : "Reopen"}
                                </button>

                                <button
                                    className="danger-button"
                                    disabled={busy}
                                    onClick={() => handleDelete(job._id)}
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                    ))}

                </section>

            )}

            {/* Recruiter applicants */}

            {!isAdmin && selectedJobId && (

                <section className="panel">

                    <div className="section-header">

                        <h2>
                            Applicants – {selectedJob?.title || "Selected job"}
                        </h2>

                        <button
                            className="secondary-button"
                            onClick={() => setSelectedJobId("")}
                        >
                            Close
                        </button>

                    </div>

                    {loadingCandidates && (
                        <p>Loading candidates...</p>
                    )}

                    {!loadingCandidates &&
                        candidates.length === 0 && (
                            <p>No applications found.</p>
                        )}

                    {!loadingCandidates && candidates.map(candidate => (

                        <div
                            className="candidate-card"
                            key={candidate._id}
                        >

                            <div className="section-header">

                                <div>

                                    <h3>
                                        {candidate.applicant?.name ||
                                            "Unknown candidate"}
                                    </h3>

                                    <p className="muted">
                                        {candidate.applicant?.email}
                                    </p>

                                </div>

                                <span
                                    className={`status ${candidate.status}`}
                                >
                                    {candidate.status}
                                </span>

                            </div>

                            <p>
                                {candidate.coverLetter ||
                                    "No cover letter provided."}
                            </p>

                            <div className="management-actions">

                                {candidate.resume && (

                                    <button
                                        className="secondary-button"
                                        onClick={() =>
                                            downloadResume(candidate._id)
                                        }
                                    >
                                        Download resume
                                    </button>

                                )}

                                {candidate.status === "pending" && (

                                    <button
                                        disabled={busy}
                                        onClick={() =>
                                            handleCandidateStatus(
                                                candidate._id,
                                                "shortlisted"
                                            )
                                        }
                                    >
                                        Shortlist
                                    </button>

                                )}

                                {candidate.status === "shortlisted" && (

                                    <button
                                        className="accept-button"
                                        disabled={busy}
                                        onClick={() =>
                                            handleCandidateStatus(
                                                candidate._id,
                                                "accepted"
                                            )
                                        }
                                    >
                                        Accept
                                    </button>

                                )}

                                {["pending", "shortlisted"].includes(
                                    candidate.status
                                ) && (

                                    <button
                                        className="danger-button"
                                        disabled={busy}
                                        onClick={() =>
                                            handleCandidateStatus(
                                                candidate._id,
                                                "rejected"
                                            )
                                        }
                                    >
                                        Reject
                                    </button>

                                )}

                            </div>

                        </div>

                    ))}

                </section>

            )}

            {/* Admin users list */}

            {isAdmin && tab === "users" && (

                <section className="panel">

                    <h2>Registered users</h2>

                    {loading && <p>Loading users...</p>}

                    {!loading && users.length === 0 && (
                        <p>No users found.</p>
                    )}

                    <div className="table-wrapper">

                        <table className="management-table">

                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                </tr>
                            </thead>

                            <tbody>

                                {users.map(user => (

                                    <tr key={user._id}>

                                        <td>{user.name}</td>
                                        <td>{user.email}</td>

                                        <td>
                                            <span className="role-badge">
                                                {user.role}
                                            </span>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                </section>

            )}

        </main>
    );
}
