
import { useState, useEffect } from "react";
import type { FormEvent } from "react";

import { Link } from "react-router";
import { API, apiFetch } from "./api";

interface Job {
    _id: string;
    title: string;
    company: string;
    description: string;
    location: string;
    salary: number;
    jobType: string;
    experience: string;
    skills: string[];
    vacancies: number;
}

interface Filters {
    search: string;
    location: string;
    jobType: string;
    minSalary: string;
    maxSalary: string;
    sort: string;
}

const initialFilters: Filters = {
    search: "",
    location: "",
    jobType: "",
    minSalary: "",
    maxSalary: "",
    sort: "latest"
};

export default function JobsPage() {

    const [jobs, setJobs] = useState<Job[]>([]);

    const [draft, setDraft] =
        useState<Filters>(initialFilters);

    const [filters, setFilters] =
        useState<Filters>(initialFilters);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalJobs, setTotalJobs] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filterError, setFilterError] = useState("");

    const limit = 6;

    // Load filtered jobs from backend

    useEffect(() => {

        const controller = new AbortController();

        const loadJobs = async () => {

            setLoading(true);
            setError("");

            try {

                const query = new URLSearchParams({
                    ...filters,
                    page: String(page),
                    limit: String(limit)
                });

                const response = await apiFetch(
                    `${API}/jobs?${query.toString()}`,
                    {
                        signal: controller.signal
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to load jobs"
                    );
                }

                if (controller.signal.aborted) return;

                // Reset to first page if results changed
                // and current page no longer exists
                if (page > 1 && page > data.totalPages) {
                    setPage(1);
                    return;
                }

                setJobs(data.jobs);
                setTotalJobs(data.totalJobs);
                setTotalPages(data.totalPages);

            } catch (error) {

                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadJobs();

        return () => controller.abort();

    }, [filters, page]);

    const updateFilter = (
        field: keyof Filters,
        value: string
    ) => {

        setDraft(previous => ({
            ...previous,
            [field]: value
        }));
    };

    // Apply search and filters

    const handleSearch = (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();
        setFilterError("");

        if (
            draft.minSalary &&
            draft.maxSalary &&
            Number(draft.minSalary) >
            Number(draft.maxSalary)
        ) {
            setFilterError(
                "Maximum salary must be greater than or equal to minimum salary"
            );
            return;
        }

        setPage(1);
        setFilters({ ...draft });
    };

    // Reset filters

    const resetFilters = () => {

        setDraft({ ...initialFilters });
        setFilters({ ...initialFilters });

        setFilterError("");
        setPage(1);
    };

    // Change sorting

    const handleSort = (value: string) => {

        setDraft(previous => ({
            ...previous,
            sort: value
        }));

        setFilters(previous => ({
            ...previous,
            sort: value
        }));

        setPage(1);
    };

    return (

        <>

            {/* Search banner */}

            <section className="hero">

                <div className="container">

                    <h1>Find your next opportunity.</h1>

                    <p>
                        Discover jobs that match your
                        skills and career goals.
                    </p>

                </div>

            </section>

            <main className="container jobs-section">

                {/* Search and filters */}

                <form
                    className="filter-panel"
                    onSubmit={handleSearch}
                >

                    <div className="search-row">

                        <label>
                            Search jobs

                            <input
                                placeholder="Job title, company or skill"
                                value={draft.search}
                                maxLength={100}
                                onChange={e =>
                                    updateFilter(
                                        "search",
                                        e.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Location

                            <input
                                placeholder="Noida, Delhi, Remote"
                                value={draft.location}
                                maxLength={100}
                                onChange={e =>
                                    updateFilter(
                                        "location",
                                        e.target.value
                                    )
                                }
                            />
                        </label>

                    </div>

                    <div className="filter-grid">

                        <label>
                            Job type

                            <select
                                value={draft.jobType}
                                onChange={e =>
                                    updateFilter(
                                        "jobType",
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">
                                    All job types
                                </option>

                                <option>Full-time</option>
                                <option>Part-time</option>
                                <option>Internship</option>
                                <option>Contract</option>
                            </select>
                        </label>

                        <label>
                            Min. annual salary (₹)

                            <input
                                type="number"
                                min="0"
                                placeholder="300000"
                                value={draft.minSalary}
                                onChange={e =>
                                    updateFilter(
                                        "minSalary",
                                        e.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Max. annual salary (₹)

                            <input
                                type="number"
                                min="0"
                                placeholder="1500000"
                                value={draft.maxSalary}
                                onChange={e =>
                                    updateFilter(
                                        "maxSalary",
                                        e.target.value
                                    )
                                }
                            />
                        </label>

                    </div>

                    {filterError && (
                        <p className="error">
                            {filterError}
                        </p>
                    )}

                    <div className="filter-actions">

                        <button
                            type="button"
                            className="secondary-button"
                            onClick={resetFilters}
                        >
                            Clear filters
                        </button>

                        <button type="submit">
                            Search jobs
                        </button>

                    </div>

                </form>

                {/* Results and sorting */}

                <div className="results-header">

                    <div>

                        <h2>Available jobs</h2>

                        <p className="muted">

                            {loading
                                ? "Searching..."
                                : `${totalJobs} matching jobs`}

                        </p>

                    </div>

                    <label className="sort-control">

                        Sort by

                        <select
                            value={filters.sort}
                            onChange={e =>
                                handleSort(e.target.value)
                            }
                        >

                            <option value="latest">
                                Latest first
                            </option>

                            <option value="salaryHigh">
                                Highest salary
                            </option>

                            <option value="salaryLow">
                                Lowest salary
                            </option>

                        </select>

                    </label>

                </div>

                {/* Loading and errors */}

                {loading && (
                    <div className="panel">
                        Loading jobs...
                    </div>
                )}

                {!loading && error && (

                    <div className="error">

                        <p>{error}</p>

                        <button onClick={() =>
                            setFilters({ ...filters })
                        }>
                            Try again
                        </button>

                    </div>

                )}

                {/* Empty results */}

                {!loading && !error &&
                    jobs.length === 0 && (

                    <div className="empty-results">

                        <h2>No matching jobs found</h2>

                        <p className="muted">
                            Try a different keyword or
                            remove some filters.
                        </p>

                        <button onClick={resetFilters}>
                            Clear filters
                        </button>

                    </div>

                )}

                {/* Job cards */}

                {!loading && !error && (

                    <div className="job-grid">

                        {jobs.map(job => (

                            <article
                                className="job-card"
                                key={job._id}
                            >

                                <div className="company-logo">
                                    {job.company[0]}
                                </div>

                                <h2>{job.title}</h2>

                                <p className="muted">
                                    {job.company} · {job.location}
                                </p>

                                <div className="tags">

                                    <span>{job.jobType}</span>

                                    <span>{job.experience}</span>

                                </div>

                                <p className="job-summary">
                                    {job.description}
                                </p>

                                <p className="salary">
                                    ₹{job.salary.toLocaleString("en-IN")}
                                    {" / year"}
                                </p>

                                <div className="tags">

                                    {job.skills.map((skill, index) => (

                                        <span key={index}>
                                            {skill}
                                        </span>

                                    ))}

                                </div>

                                <p className="muted">
                                    {job.vacancies} vacancies
                                </p>

                                <Link
                                    className="primary-link"
                                    to={`/jobs/${job._id}`}
                                >
                                    View details
                                </Link>

                            </article>

                        ))}

                    </div>

                )}

                {/* Pagination */}

                {!loading && !error && totalPages > 0 && (

                    <div className="pagination">

                        <span className="muted">

                            Showing {(page - 1) * limit + 1}
                            {"–"}
                            {Math.min(page * limit, totalJobs)}
                            {" of "}
                            {totalJobs} jobs

                        </span>

                        <div className="pagination-buttons">

                            <button
                                className="secondary-button"
                                disabled={page === 1}
                                onClick={() =>
                                    setPage(previous => previous - 1)
                                }
                            >
                                Previous
                            </button>

                            <span>
                                Page {page} of {totalPages}
                            </span>

                            <button
                                disabled={page >= totalPages}
                                onClick={() =>
                                    setPage(previous => previous + 1)
                                }
                            >
                                Next
                            </button>

                        </div>

                    </div>

                )}

            </main>

        </>
    );
}
