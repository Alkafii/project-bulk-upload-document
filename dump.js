PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> npm ls better-sqlite3
redesign_upload_bulk@1.0.0 D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle
└── better-sqlite3@13.2.0

PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> git status
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> node -e "import Database from 'better-sqlite3'; const db = new Database(':memory:'); console.log(db.prepare('SELECT sqlite_version() AS version').get()); db.close();"
{ version: '3.54.1' }
