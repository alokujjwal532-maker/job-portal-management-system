export const API =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";
).replace(/\/+$/, "");

// Common fetch function with session handling
export async function apiFetch(
    url: string,
    options: RequestInit = {}
): Promise<Response> {

    const response = await fetch(url, options);

    const authHeader = new Headers(
        options.headers
    ).get("Authorization");

    // Logout only if an authenticated
    // request fails with 401

    if (response.status === 401 && authHeader) {

        try {

            const saved = sessionStorage.getItem(
                "jobPortalAuth"
            );

            const session = saved
                ? JSON.parse(saved)
                : null;

            if (
                session &&
                authHeader === `Bearer ${session.token}`
            ) {
                sessionStorage.removeItem(
                    "jobPortalAuth"
                );

                window.dispatchEvent(
                    new Event("jobportal:session-expired")
                );
            }

        } catch {
            // Ignore invalid saved session data
        }
    }

    return response;
}