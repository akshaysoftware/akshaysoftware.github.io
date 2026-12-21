async function refreshContributionStats() {
    const query = new URL(document.getElementById('oss-merged-link').href).searchParams.get('q');
    const endpoint = new URL('https://api.github.com/search/issues');
    endpoint.searchParams.set('q', query);
    endpoint.searchParams.set('per_page', '100');

    const repositories = new Map();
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
            const name = item.repository_url?.match(/^https:\/\/api\.github\.com\/repos\/([\w.-]+\/[\w.-]+)$/)?.[1];
            if (!name || !item.html_url) return;
            repositories.set(name.toLowerCase(), name);
            items.add(item.html_url);
        }

        if (items.size === total) {
            const projects = [...repositories.values()].sort((a, b) => a.localeCompare(b)).map(name => {
                const li = document.createElement('li');
                const link = document.createElement('a');
                link.href = 'https://github.com/' + name;
                link.target = '_blank';
                link.rel = 'noopener';
                link.textContent = name;
                li.append(link);
                return li;
            });
            document.getElementById('oss-project-list').replaceChildren(...projects);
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
