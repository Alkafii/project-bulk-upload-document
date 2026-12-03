
<aside class="app-sidebar">

    <!-- Brand -->
    <a href="/" class="sidebar-brand">
        <span class="sidebar-brand-icon">D</span>

        <span class="sidebar-brand-info">
            <span class="sidebar-brand-title">Document Hub</span>
            <span class="sidebar-brand-subtitle">Document Management</span>
        </span>
    </a>

    <!-- Navigation -->
    <div class="sidebar-caption">MAIN MENU</div>

    <ul class="sidebar-nav">

        <li>
            <a href="/" class="sidebar-link <%= currentPath === '/' ? 'active' : '' %>">
                <span class="sidebar-link-icon">⌂</span>
                <span class="sidebar-link-text">Dashboard</span>
            </a>
        </li>

        <li>
            <a href="/upload" class="sidebar-link <%= currentPath === '/upload' ? 'active' : '' %>">
                <span class="sidebar-link-icon">＋</span>
                <span class="sidebar-link-text">Upload Documents</span>
            </a>
        </li>

    </ul>

    <% if (currentUserRole === "admin") { %>

        <div class="sidebar-caption">ADMINISTRATION</div>

        <ul class="sidebar-nav">

            <li>
                <a href="/add_api" class="sidebar-link <%= currentPath === '/add_api' ? 'active' : '' %>">
                    <span class="sidebar-link-icon">⌘</span>
                    <span class="sidebar-link-text">Manage API Name</span>
                </a>
            </li>

            <li>
                <a href="/upload_config" class="sidebar-link <%= currentPath === '/upload_config' ? 'active' : '' %>">
                    <span class="sidebar-link-icon">⚙</span>
                    <span class="sidebar-link-text">Upload Configuration</span>
                </a>
            </li>

        </ul>

    <% } %>

    <!-- Footer -->
    <div class="sidebar-footer">

        <% if (currentUsername) { %>

            <div class="sidebar-user">

                <div class="user-avatar-wrap">
                    <span class="user-avatar-icon">👤</span>
                </div>

                <div class="user-meta">
                    <div class="sidebar-user-label">SIGNED IN AS</div>

                    <div class="sidebar-user-name"
                         title="<%= currentUsername %>">
                        <%= currentUsername %>
                    </div>
                </div>

            </div>

        <% } %>

        <form action="/logout" method="POST" class="w-100 m-0">
            <input type="hidden" name="_csrf" value="<%= csrfToken %>">

            <button type="submit" class="sidebar-logout-btn">
                <span class="logout-icon">↪</span>
                <span>Sign Out</span>
            </button>
        </form>

    </div>

</aside>








/* ========================================
   MODERN LIGHT SIDEBAR
======================================== */

.app-sidebar {
    display: flex;
    flex: 0 0 260px;
    flex-direction: column;

    width: 260px;
    min-width: 260px;
    min-height: 100vh;

    padding: 24px 18px;

    background: #ffffff;
    color: #25364b;

    border-right: 1px solid #e8edf4;
}

/* Brand */

.sidebar-brand {
    display: flex;
    align-items: center;
    gap: 12px;

    margin: 0 0 34px;
    padding: 4px 5px;

    color: #172033;
    text-decoration: none;
}

.sidebar-brand:hover {
    color: #172033;
    text-decoration: none;
}

.sidebar-brand-icon {
    display: flex;
    align-items: center;
    justify-content: center;

    width: 42px;
    height: 42px;
    flex-shrink: 0;

    border-radius: 11px;

    background: #087bfa;
    color: #ffffff;

    font-size: 20px;
    font-weight: 700;
}

.sidebar-brand-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.sidebar-brand-title {
    color: #172033;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.4;
}

.sidebar-brand-subtitle {
    margin-top: 2px;
    color: #94a3b8;
    font-size: 10px;
    font-weight: 500;
}

/* Section heading */

.sidebar-caption {
    margin: 0 0 10px;
    padding: 0 12px;

    color: #94a3b8;

    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
}

/* Navigation */

.sidebar-nav {
    margin: 0 0 24px;
    padding: 0;
    list-style: none;
}

.sidebar-nav li {
    margin-bottom: 5px;
}

.sidebar-link {
    display: flex;
    align-items: center;
    gap: 12px;

    min-height: 44px;
    padding: 10px 13px;

    border-radius: 8px;

    color: #64748b;

    font-size: 13px;
    font-weight: 500;

    text-decoration: none;

    transition:
        background-color 0.18s ease,
        color 0.18s ease;
}

.sidebar-link:hover {
    background: #f5f8fc;
    color: #087bfa;
    text-decoration: none;
}

.sidebar-link.active {
    background: #edf5ff;
    color: #087bfa;
    font-weight: 600;
}

.sidebar-link-icon {
    display: flex;
    align-items: center;
    justify-content: center;

    width: 22px;
    flex-shrink: 0;

    color: #94a3b8;
    font-size: 18px;
    line-height: 1;
}

.sidebar-link.active .sidebar-link-icon {
    color: #087bfa;
}

.sidebar-link-text {
    min-width: 0;
}

/* Footer */

.sidebar-footer {
    display: flex;
    flex-direction: column;
    gap: 12px;

    margin-top: auto;
    padding-top: 18px;

    border-top: 1px solid #edf0f5;
}

/* User information */

.sidebar-user {
    display: flex;
    align-items: center;
    gap: 11px;

    padding: 11px;

    border: 1px solid #edf0f5;
    border-radius: 9px;

    background: #fafbfd;
}

.user-avatar-wrap {
    display: flex;
    align-items: center;
    justify-content: center;

    width: 36px;
    height: 36px;
    flex-shrink: 0;

    border-radius: 9px;

    background: #edf5ff;
    color: #087bfa;

    font-size: 15px;
}

.user-meta {
    flex: 1;
    min-width: 0;
    margin: 0;
}

.sidebar-user-label {
    margin-bottom: 4px;

    color: #94a3b8;

    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.7px;
}

.sidebar-user-name {
    overflow: hidden;

    color: #334155;

    font-size: 12px;
    font-weight: 600;

    text-overflow: ellipsis;
    white-space: nowrap;
}

/* Logout */

.sidebar-logout-btn {
    display: flex;
    align-items: center;
    gap: 11px;

    width: 100%;
    padding: 11px 13px;

    border: 1px solid #fee2e2;
    border-radius: 8px;

    background: #fffafa;
    color: #dc5252;

    cursor: pointer;

    font-size: 13px;
    font-weight: 600;

    transition: all 0.18s ease;
}

.sidebar-logout-btn:hover {
    border-color: #fecaca;
    background: #fff1f1;
    color: #dc2626;
}

.logout-icon {
    margin: 0;
    font-size: 17px;
}

/* Responsive */

@media (max-width: 768px) {
    .app-sidebar {
        flex-basis: 200px;
        width: 200px;
        min-width: 200px;
        padding: 20px 12px;
    }

    .sidebar-brand-title {
        font-size: 14px;
    }
}

@media (max-width: 576px) {
    .app-sidebar {
        flex-basis: 150px;
        width: 150px;
        min-width: 150px;
        padding: 14px 8px;
    }

    .sidebar-brand {
        gap: 8px;
    }

    .sidebar-brand-icon {
        width: 34px;
        height: 34px;
    }

    .sidebar-brand-title {
        font-size: 12px;
    }

    .sidebar-brand-subtitle {
        font-size: 8px;
    }

    .sidebar-link {
        gap: 7px;
        padding: 10px 7px;
        font-size: 11px;
    }

    .sidebar-link-icon {
        width: 18px;
        font-size: 15px;
    }

    .sidebar-user {
        padding: 8px 6px;
    }

    .sidebar-user-name {
        font-size: 10px;
    }
}

