PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> git diff --name-status origin/kanban-read-data-20261213 HEAD
>> 
>> git show --stat --oneline 81791a1
M       dump.js
M       views/upload_config.ejs
81791a1 (HEAD -> kanban-read-data-20261213) Merge branch 'kanban-read-data-20261213' of https://github.com/Alkafii/project-bulk-upload-document into kanban-read-data-20261213

 .gitignore                |  8 ++++-
 package.json              |  3 +-
 routes/dashboardRoutes.js |  6 ++--
 routes/documentRoutes.js  | 65 +++++++++++++++++++++++++++-------
 sea/README.md             | 90 +++++++++++++++++++++++++++++++++++++++++++++++
 sea/build-rhel8.sh        | 67 +++++++++++++++++++++++++++++++++++
 sea/sea-config.json       |  8 +++++
 7 files changed, 230 insertions(+), 17 deletions(-)
:
