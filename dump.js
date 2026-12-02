router.get("/add_api", checkAdmin, async (req, res) => {




router.post("/add_api", checkAdmin, async (req, res) => {




router.post("/add_api/update", checkAdmin, async (req, res) => {




router.post("/add_api/delete", checkAdmin, async (req, res) => {








app.use((req, res, next) => {
    res.locals.currentUserRole = req.session?.role || null;

    next();
});








<ul class="sidebar-nav">
    <li>
        <a href="/" class="sidebar-link">
            <span class="sidebar-link-icon">⌂</span>
            <span>Dashboard</span>
        </a>
    </li>

    <li>
        <a href="/upload" class="sidebar-link">
            <span class="sidebar-link-icon">＋</span>
            <span>Upload Documents</span>
        </a>
    </li>

    <% if (currentUserRole === "admin") { %>

        <li>
            <a href="/add_api" class="sidebar-link">
                <span class="sidebar-link-icon">🗐</span>
                <span>Manage API Name</span>
            </a>
        </li>

        <li>
            <a href="/upload_config" class="sidebar-link">
                <span class="sidebar-link-icon">⛭</span>
                <span>Upload Config</span>
            </a>
        </li>

    <% } %>
</ul>