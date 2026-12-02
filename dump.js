app.use((req, res, next) => {
    res.locals.currentUserRole = req.session?.role || null;
    res.locals.currentUsername = req.session?.username || null;

    next();
});






<link rel="stylesheet" href="/style/style.css">

<aside class="app-sidebar d-flex flex-column">
  <a href="/" class="sidebar-brand">
    <span class="sidebar-brand-icon">D</span>
    <span class="sidebar-brand-title">Document Hub</span>
  </a>

  <!-- Informasi user yang sedang login -->
  <% if (currentUsername) { %>
    <div class="sidebar-user">
      <div class="sidebar-user-label">Signed in as</div>
      <div class="sidebar-user-info">
        <span class="sidebar-user-icon">👤</span>
        <span class="sidebar-user-name"><%= currentUsername %></span>
      </div>
    </div>
  <% } %>

  <div class="sidebar-caption">Main Menu</div>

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

  <div class="sidebar-footer mt-auto">
    <form action="/logout" method="POST" class="d-inline w-100">
      <input type="hidden" name="_csrf" value="<%= csrfToken %>">

      <button
        type="submit"
        class="sidebar-link sidebar-logout"
        style="background: none; border: none; padding: 0; width: 100%; text-align: left;"
      >
        <span>Sign Out</span>
      </button>
    </form>
  </div>
</aside>









/* Informasi user pada sidebar */
.sidebar-user {
    padding: 12px;
    margin-bottom: 8px;
    border: 1px solid #334155;
    border-radius: 9px;
    background: #202c42;
}

.sidebar-user-label {
    margin-bottom: 7px;
    color: #94a3b8;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
}

.sidebar-user-info {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
}

.sidebar-user-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #334155;
    font-size: 14px;
}

.sidebar-user-name {
    min-width: 0;
    overflow-wrap: anywhere;
    color: #fff;
    font-size: 13px;
    font-weight: 600;
}
