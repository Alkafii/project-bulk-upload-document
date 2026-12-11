git pull origin stability-security-audit-20261211

git fetch origin
git restore --source=origin/stability-security-audit-20261211 -- config/database.js
git add config/database.js
git status