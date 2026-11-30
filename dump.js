SELECT
    id,
    name,
    api_name,
    user_id
FROM upload_document
ORDER BY id DESC;



SELECT
    u.id AS user_id,
    u.username,
    u.role,
    COUNT(i.id) AS total_integrations
FROM users u
LEFT JOIN upload_document i
    ON i.user_id = u.id
GROUP BY u.id, u.username, u.role
ORDER BY u.id;




console.log("Dashboard session:", {
    userId: req.session.userId,
    role: req.session.role,
    username: req.session.username
});
