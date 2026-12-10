saat saya upload sukses, muncul message sukses upload juga, namun saat saya mau read_data muncul error seperti ini
[nodemon] starting `node --no-deprecation .\index.js\\`
Database menggunakan: POSTGRESQL
Server berjalan di http://localhost:3000
Application error: SyntaxError: Unexpected token 'catch' in D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\read_data.ejs while compiling ejs

If the above error is not helpful, you may want to try EJS-Lint:
https://github.com/RyanZim/EJS-Lint
Or, if you meant to create an async function, pass `async: true` as an option.
    at new Function (<anonymous>)
    at Template.compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18)
    at Object.compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:354:18)
    at handleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:210:16)
    at tryHandleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:247:22)
    at ejs.renderFile [as engine] (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:422:12)
    at View.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\view.js:139:8)
    at tryRender (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:627:10)
    at app.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:574:3)
    at ServerResponse.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\response.js:920:7)
