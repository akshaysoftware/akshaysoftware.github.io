async function refreshContributionStats() {
    const query = new URL(document.getElementById('oss-merged-link').href).searchParams.get('q');
    const endpoint = new URL('https://api.github.com/search/issues');
    endpoint.searchParams.set('q', query);
    endpoint.searchParams.set('per_page', '100');

    const repositories = new Set();
    const items = new Set();
    let total;

    for (let page = 1; page <= 10; page += 1) {
        endpoint.searchParams.set('page', String(page));
        const response = await fetch(endpoint, { credentials: 'omit' });
        if (!response.ok) return;

        const result = await response.json();
        if (result.incomplete_results || !Array.isArray(result.items)) return;
        if (page === 1) total = result.total_count;
        if (!Number.isInteger(total) || total < 0 || total > 1000 || result.total_count !== total) return;

        for (const item of result.items) {
            if (!item.repository_url || !item.html_url) return;
            repositories.add(item.repository_url);
            items.add(item.html_url);
        }

        if (items.size === total) {
            document.getElementById('oss-merged-count').textContent = String(total);
            document.getElementById('oss-repo-count').textContent = String(repositories.size);
            document.getElementById('oss-stats-snapshot').hidden = true;
            document.getElementById('oss-stats-live').hidden = false;
            return;
        }

        if (result.items.length < 100) return;
    }
}

// Keep the dated snapshot visible if the live lookup fails or is incomplete.
refreshContributionStats().catch(() => {});
