PS D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle> git status
>> 
>> git fetch origin
>> 
>> git log --oneline --graph --decorate --all -15
>> 
>> git rev-list --left-right --count HEAD...origin/kanban-read-data-20261213
On branch kanban-read-data-20261213
Your branch and 'origin/kanban-read-data-20261213' have diverged,
and have 4 and 1 different commits each, respectively.
  (use "git pull" if you want to integrate the remote branch with yours)

nothing to commit, working tree clean
remote: Enumerating objects: 11, done.
remote: Counting objects: 100% (11/11), done.
remote: Compressing objects: 100% (8/8), done.
remote: Total 9 (delta 3), reused 1 (delta 0), pack-reused 0 (from 0)
Unpacking objects: 100% (9/9), 3.21 KiB | 137.00 KiB/s, done.
From https://github.com/Alkafii/project-bulk-upload-document
   233f3c0..cb3737d  kanban-read-data-20261213 -> origin/kanban-read-data-20261213
* cb3737d (origin/kanban-read-data-20261213) Update dump.js
* e34088c Update dump.js
* 8db93ed Update dump.js
* 233f3c0 Update upload_config.ejs
| *   81791a1 (HEAD -> kanban-read-data-20261213) Merge branch 'kanban-read-data-20261213' of https://github.com/Alkafii/project-bulk-upload-document into kanban-read-data-20261213
| |\  
| |/  
|/|   
* | 10fce78 Document RHEL 8 SEA deployment requirements
* | 75c73fc Add RHEL 8 x86_64 SEA build script
