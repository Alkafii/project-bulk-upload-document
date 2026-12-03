res.locals.csrfToken = req.session.csrfToken || null;



app.use((req, res, next) => {
    // Generate CSRF token jika belum tersedia
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    // Data untuk EJS
    res.locals.currentUserRole = req.session?.role || null;
    res.locals.currentUsername = req.session?.username || null;
    res.locals.csrfToken = req.session.csrfToken;
    res.locals.currentPath = req.path;

    next();
});
