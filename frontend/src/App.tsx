
import { useState, useEffect } from "react";
import type { FormEvent } from "react";

import {
    Routes,
    Route,
    Link,
    Navigate,
    useNavigate,
    useParams
} from "react-router";

import ManagementDashboard from "./ManagementDashboard";
import JobsPage from "./jobsPage";
import { API, apiFetch } from "./api";

// TypeScript Interfaces

interface User {
    id: string;
    name: string;
    email: string;
    role: "jobseeker" | "recruiter" | "admin";
}

interface AuthSession {
    token: string;
    user: User;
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
}

interface Application {
    _id: string;
    job: Job | null;
    coverLetter: string;
    status: "pending" | "shortlisted" | "accepted" | "rejected";
    resume?: string;
    resumeSize?: number;
    createdAt: string;
}

interface ApiResponse {
    success: boolean;
    message?: string;
    token?: string;
    user?: User;
    jobs?: Job[];
    job?: Job;
    applications?: Application[];
}

// Common API function

async function apiRequest(
    endpoint: string,
    options: RequestInit = {}
): Promise<ApiResponse> {

    const response = await apiFetch(
        `${API}${endpoint}`,
        options
    );

    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(
            data.message || "Request failed"
        );
    }

    return data;
}

function getError(error: unknown) {
    return error instanceof Error
        ? error.message
        : "Something went wrong";
}

function getSession(): AuthSession | null {
    try {

        const saved = sessionStorage.getItem(
            "jobPortalAuth"
        );

        return saved ? JSON.parse(saved) : null;

    } catch {
        return null;
    }
}

// Login and Registration Page

function AuthPage({
    mode,
    onLogin
}: {
    mode: "login" | "register";
    onLogin: (session: AuthSession) => void;
}) {

    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("jobseeker");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const isRegister = mode === "register";

    const handleSubmit = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        setLoading(true);
        setMessage("");

        try {

            const body = isRegister
                ? { name, email, password, role }
                : { email, password };

            const data = await apiRequest(
                `/auth/${mode}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(body)
                }
            );

            if (isRegister) {

                navigate("/login");

            } else {

                if (!data.token || !data.user) {
                    throw new Error(
                        "Invalid login response"
                    );
                }

                onLogin({
                    token: data.token,
                    user: data.user
                });

                navigate("/dashboard");
            }

        } catch (error) {

            setMessage(getError(error));

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="auth-wrapper">

            <form
                className="auth-card"
                onSubmit={handleSubmit}
            >

                <h1>
                    {isRegister
                        ? "Create your account"
                        : "Welcome back"}
                </h1>

                <p className="muted">
                    {isRegister
                        ? "Start your career journey."
                        : "Sign in to JobPortal."}
                </p>

                {isRegister && (

                    <label>
                        Full name

                        <input
                            value={name}
                            onChange={e =>
                                setName(e.target.value)
                            }
                            required
                        />

                    </label>

                )}

                <label>
                    Email address

                    <input
                        type="email"
                        value={email}
                        onChange={e =>
                            setEmail(e.target.value)
                        }
                        required
                    />

                </label>

                <label>
                    Password

                    <input
                        type="password"
                        value={password}
                        onChange={e =>
                            setPassword(e.target.value)
                        }
                        required
                    />

                </label>

                {isRegister && (

                    <label>
                        Account type

                        <select
                            value={role}
                            onChange={e =>
                                setRole(e.target.value)
                            }
                        >

                            <option value="jobseeker">
                                Job Seeker
                            </option>

                            <option value="recruiter">
                                Recruiter
                            </option>

                        </select>

                    </label>

                )}

                {message && (
                    <p className="error">
                        {message}
                    </p>
                )}

                <button disabled={loading}>

                    {loading
                        ? "Please wait..."
                        : isRegister
                        ? "Create account"
                        : "Sign in"}

                </button>

                <p className="auth-footer">

                    {isRegister
                        ? "Already registered? "
                        : "Don't have an account? "}

                    <Link
                        to={isRegister
                            ? "/login"
                            : "/register"}
                    >

                        {isRegister
                            ? "Sign in"
                            : "Register"}

                    </Link>

                </p>

            </form>

        </div>
    );
}

// Home Page

function Home() {
    return <JobsPage />;
}

// Job Details and Apply Page

function JobDetails({
    session
}: {
    session: AuthSession | null;
}) {

    const { id } = useParams();
    const navigate = useNavigate();

    const [job, setJob] =
        useState<Job | null>(null);

    const [coverLetter, setCoverLetter] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");

    useEffect(() => {

        setLoading(true);
        setError("");
        setJob(null);

        apiRequest(`/jobs/${id}`)

            .then(data =>
                setJob(data.job || null)
            )

            .catch(error =>
                setError(getError(error))
            )

            .finally(() =>
                setLoading(false)
            );

    }, [id]);

    const handleApply = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (
            !session ||
            session.user.role !== "jobseeker"
        ) {
            return;
        }

        setSubmitting(true);
        setError("");

        try {

            await apiRequest("/applications", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.token}`
                },

                body: JSON.stringify({
                    jobId: id,
                    coverLetter
                })
            });

            navigate("/dashboard");

        } catch (error) {

            setError(getError(error));

        } finally {

            setSubmitting(false);
        }
    };

    if (loading) {

        return (
            <main className="container dashboard">
                Loading...
            </main>
        );
    }

    if (!job) {

        return (

            <main className="container dashboard">

                <p className="error">
                    {error || "Job not found"}
                </p>

                <Link to="/">
                    Back to jobs
                </Link>

            </main>
        );
    }

    return (

        <main className="container dashboard">

            <Link
                className="back-link"
                to="/"
            >
                ← Back to jobs
            </Link>

            <div className="detail-layout">

                <section className="panel">

                    <div className="company-logo">
                        {job.company[0]}
                    </div>

                    <h1>{job.title}</h1>

                    <p className="muted">
                        {job.company} · {job.location}
                    </p>

                    <div className="tags">

                        <span>{job.jobType}</span>

                        <span>{job.experience}</span>

                        <span>
                            {job.vacancies} vacancies
                        </span>

                    </div>

                    <h2>
                        ₹{job.salary.toLocaleString("en-IN")}
                        {" / year"}
                    </h2>

                    <hr />

                    <h2>Job description</h2>

                    <p className="description">
                        {job.description}
                    </p>

                    <h2>Required skills</h2>

                    <div className="tags">

                        {job.skills.map((skill, index) => (

                            <span key={index}>
                                {skill}
                            </span>

                        ))}

                    </div>

                </section>

                <section className="panel">

                    <h2>Apply for this job</h2>

                    {!session ? (

                        <>

                            <p>
                                Sign in to submit your application.
                            </p>

                            <Link
                                className="primary-link"
                                to="/login"
                            >
                                Login to apply
                            </Link>

                        </>

                    ) : session.user.role === "jobseeker" ? (

                        <form onSubmit={handleApply}>

                            <p className="muted">
                                Applying as {session.user.name}
                            </p>

                            <label htmlFor="coverLetter">
                                Cover letter
                            </label>

                            <textarea
                                id="coverLetter"
                                placeholder="Why are you interested in this position?"
                                value={coverLetter}
                                maxLength={5000}
                                onChange={e =>
                                    setCoverLetter(e.target.value)
                                }
                                rows={6}
                            />

                            {error && (

                                <p className="error">
                                    {error}
                                </p>

                            )}

                            <button disabled={submitting}>

                                {submitting
                                    ? "Submitting..."
                                    : "Submit application"}

                            </button>

                            <p>

                                <Link
                                    className="back-link"
                                    to="/dashboard"
                                >
                                    View my applications
                                </Link>

                            </p>

                        </form>

                    ) : (

                        <p>
                            Only job seeker accounts can apply.
                        </p>

                    )}

                </section>

            </div>

        </main>
    );
}

// Resume Upload and Download

function ResumeUpload({
    application,
    token,
    onUploaded
}: {
    application: Application;
    token: string;
    onUploaded: () => void;
}) {

    const [loading, setLoading] =
        useState(false);

    const [downloading, setDownloading] =
        useState(false);

    const [message, setMessage] =
        useState("");

    const [failed, setFailed] =
        useState(false);

    const handleUpload = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        const form = e.currentTarget;

        const formData = new FormData(form);

        const file = formData.get("resume");

        setMessage("");
        setFailed(false);

        if (!(file instanceof File) || !file.size) {

            setFailed(true);
            setMessage("Please select a PDF file");
            return;
        }

        if (
            !file.name.toLowerCase().endsWith(".pdf")
        ) {

            setFailed(true);
            setMessage("Only PDF files are allowed");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            setFailed(true);

            setMessage(
                "File must not exceed 5 MB"
            );

            return;
        }

        setLoading(true);

        try {

            const data = await apiRequest(

                `/applications/${application._id}/resume`,

                {
                    method: "POST",

                    headers: {
                        Authorization: `Bearer ${token}`
                    },

                    body: formData
                }
            );

            setMessage(
                data.message ||
                "Resume uploaded successfully"
            );

            form.reset();

            onUploaded();

        } catch (error) {

            setFailed(true);
            setMessage(getError(error));

        } finally {

            setLoading(false);
        }
    };

    const handleDownload = async () => {

        setDownloading(true);
        setMessage("");
        setFailed(false);

        try {

            const response = await apiFetch(

                `${API}/applications/${application._id}/resume`,

                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Unable to download resume"
                );
            }

            const blob = await response.blob();

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = "resume.pdf";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url),
                1000
            );

        } catch (error) {

            setFailed(true);

            setMessage(getError(error));

        } finally {

            setDownloading(false);
        }
    };

    return (

        <div className="resume-section">

            <h3>Resume</h3>

            {application.resume && (

                <div className="resume-file">

                    <div>

                        <strong>
                            {application.resume}
                        </strong>

                        <p className="muted">
                            Resume uploaded
                        </p>

                    </div>

                    <button
                        className="secondary-button"
                        disabled={downloading}
                        onClick={handleDownload}
                    >

                        {downloading
                            ? "Downloading..."
                            : "Download"}

                    </button>

                </div>

            )}

            <form onSubmit={handleUpload}>

                <label>

                    {application.resume
                        ? "Replace resume"
                        : "Upload PDF resume"}

                    <input
                        type="file"
                        name="resume"
                        accept=".pdf,application/pdf"
                        required
                        disabled={loading}
                    />

                </label>

                <p className="muted">
                    PDF only, maximum 5 MB.
                </p>

                <button disabled={loading}>

                    {loading
                        ? "Uploading..."
                        : "Upload resume"}

                </button>

            </form>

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

        </div>
    );
}

// Job Seeker Dashboard

function JobSeekerDashboard({
    session
}: {
    session: AuthSession;
}) {

    const [applications, setApplications] =
        useState<Application[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refresh, setRefresh] =
        useState(0);

    useEffect(() => {

        setLoading(true);
        setError("");

        apiRequest("/applications/my", {

            headers: {
                Authorization: `Bearer ${session.token}`
            }

        })

            .then(data =>
                setApplications(data.applications || [])
            )

            .catch(error =>
                setError(getError(error))
            )

            .finally(() =>
                setLoading(false)
            );

    }, [session.token, refresh]);

    const stats = [

        {
            label: "Total applications",
            value: applications.length
        },

        {
            label: "Pending",

            value: applications.filter(
                a => a.status === "pending"
            ).length
        },

        {
            label: "Shortlisted",

            value: applications.filter(
                a => a.status === "shortlisted"
            ).length
        },

        {
            label: "Accepted",

            value: applications.filter(
                a => a.status === "accepted"
            ).length
        },

        {
            label: "Rejected",

            value: applications.filter(
                a => a.status === "rejected"
            ).length
        }
    ];

    const reload = () =>
        setRefresh(previous => previous + 1);

    return (

        <main className="container dashboard">

            <div className="section-header">

                <div>

                    <h1>
                        Welcome, {session.user.name}
                    </h1>

                    <p className="muted">
                        Track and manage your job applications.
                    </p>

                </div>

                <Link
                    className="primary-link"
                    to="/"
                >
                    Find jobs
                </Link>

            </div>

            <div className="stats-grid">

                {stats.map(stat => (

                    <div
                        className="stat-card"
                        key={stat.label}
                    >

                        <span className="muted">
                            {stat.label}
                        </span>

                        <strong>
                            {stat.value}
                        </strong>

                    </div>

                ))}

            </div>

            <div className="section-header applications-heading">

                <h2>My Applications</h2>

                <button
                    className="secondary-button"
                    onClick={reload}
                    disabled={loading}
                >

                    {loading
                        ? "Loading..."
                        : "Refresh"}

                </button>

            </div>

            {error && (

                <p className="error">
                    {error}
                </p>

            )}

            {loading && (

                <p>
                    Loading applications...
                </p>

            )}

            {!loading &&
                !error &&
                applications.length === 0 && (

                    <div className="panel">

                        <h2>
                            No applications yet
                        </h2>

                        <p>
                            Explore jobs and submit your first application.
                        </p>

                        <Link
                            className="primary-link"
                            to="/"
                        >
                            Explore jobs
                        </Link>

                    </div>

            )}

            <div className="application-list">

                {applications.map(application => (

                    <article
                        className="application-card"
                        key={application._id}
                    >

                        <div className="application-header">

                            <div>

                                <h2>

                                    {application.job?.title ||
                                        "Job no longer available"}

                                </h2>

                                <p className="muted">

                                    {application.job?.company}
                                    {" · "}
                                    {application.job?.location}

                                </p>

                                <p className="muted">

                                    Applied on{" "}

                                    {new Date(
                                        application.createdAt
                                    ).toLocaleDateString("en-IN")}

                                </p>

                            </div>

                            <span
                                className={`status ${application.status}`}
                            >
                                {application.status}
                            </span>

                        </div>

                        <ResumeUpload
                            application={application}
                            token={session.token}
                            onUploaded={reload}
                        />

                    </article>

                ))}

            </div>

        </main>
    );
}

// Recruiter and Admin Dashboard

function OtherDashboard({
    session
}: {
    session: AuthSession;
}) {

    return (
        <ManagementDashboard session={session} />
    );
}

// Main App

function App() {

    const navigate = useNavigate();

    const [session, setSession] =
        useState<AuthSession | null>(getSession);

    // Expired session handling

    useEffect(() => {

        const handleExpiredSession = () => {

            setSession(null);

            navigate("/login", {
                replace: true
            });
        };

        window.addEventListener(

            "jobportal:session-expired",

            handleExpiredSession
        );

        return () => {

            window.removeEventListener(

                "jobportal:session-expired",

                handleExpiredSession
            );
        };

    }, [navigate]);

    // Login

    const handleLogin = (
        newSession: AuthSession
    ) => {

        sessionStorage.setItem(

            "jobPortalAuth",

            JSON.stringify(newSession)
        );

        setSession(newSession);
    };

    // Logout

    const handleLogout = () => {

        sessionStorage.removeItem(
            "jobPortalAuth"
        );

        setSession(null);

        navigate("/login");
    };

    return (

        <>

            <header className="navbar">

                <div className="container nav-content">

                    <Link
                        className="brand"
                        to="/"
                    >

                        Job<span>Portal</span>

                    </Link>

                    <nav>

                        <Link to="/">
                            Find jobs
                        </Link>

                        {session ? (

                            <>

                                <Link to="/dashboard">
                                    Dashboard
                                </Link>

                                <button
                                    className="logout"
                                    onClick={handleLogout}
                                >
                                    Logout
                                </button>

                            </>

                        ) : (

                            <>

                                <Link to="/login">
                                    Login
                                </Link>

                                <Link
                                    className="primary-link"
                                    to="/register"
                                >
                                    Register
                                </Link>

                            </>

                        )}

                    </nav>

                </div>

            </header>

            <Routes>

                <Route
                    path="/"
                    element={<Home />}
                />

                <Route
                    path="/jobs/:id"
                    element={
                        <JobDetails session={session} />
                    }
                />

                <Route
                    path="/login"
                    element={

                        session

                            ? <Navigate
                                to="/dashboard"
                                replace
                              />

                            : <AuthPage
                                key="login"
                                mode="login"
                                onLogin={handleLogin}
                              />
                    }
                />

                <Route
                    path="/register"
                    element={

                        session

                            ? <Navigate
                                to="/dashboard"
                                replace
                              />

                            : <AuthPage
                                key="register"
                                mode="register"
                                onLogin={handleLogin}
                              />
                    }
                />

                <Route
                    path="/dashboard"
                    element={

                        !session

                            ? <Navigate
                                to="/login"
                                replace
                              />

                            : session.user.role === "jobseeker"

                                ? <JobSeekerDashboard
                                    session={session}
                                  />

                                : <OtherDashboard
                                    session={session}
                                  />
                    }
                />

                <Route
                    path="*"
                    element={
                        <Navigate to="/" replace />
                    }
                />

            </Routes>

        </>
    );
}

export default App;
