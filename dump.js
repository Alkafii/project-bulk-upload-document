git pull origin kanban-read-data-20261213

npm install

npm run build


Build check passed.
Application is ready for the next deployment preparation step.



PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> git pull origin kanban-read-data-20261213
>> 
remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Compressing objects: 100% (3/3), done.
remote: Total 3 (delta 2), reused 0 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (3/3), 938 bytes | 134.00 KiB/s, done.
From https://github.com/Alkafii/project-bulk-upload-document
 * branch            kanban-read-data-20261213 -> FETCH_HEAD
   9bbc2be..a91fbdd  kanban-read-data-20261213 -> origin/kanban-read-data-20261213
Updating 9bbc2be..a91fbdd
Fast-forward
 dump.js | 6 ------
 1 file changed, 6 deletions(-)
PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> npm install

up to date, audited 171 packages in 2s

45 packages are looking for funding
  run `npm fund` for details

4 moderate severity vulnerabilities

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.
npm warn install-scripts 2 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   bcrypt@6.0.0 (install: node-gyp rebuild)
npm warn install-scripts   better-sqlite3@13.2.0 (install: node-gyp rebuild)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> npm run build

> redesign_upload_bulk@1.0.0 build
> node scripts/build.js


Running deployment readiness checks...

JavaScript files checked: 27
EJS templates checked:   21

Build failed with 1 issue(s):

- JavaScript syntax error in dump.js:
D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\dump.js:1
git pull origin kanban-read-data-20261213
    ^^^^

SyntaxError: Unexpected identifier 'pull'
    at checkSyntax (node:internal/main/check_syntax:84:5)

Node.js v26.8.2
