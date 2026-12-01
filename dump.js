Application error: ReferenceError: D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\update_data.ejs:18
    16|             <div class="container-fluid upload-container">
    17|                 <div class="sticky-top bg-light py-3 px-2 mb-2" style="z-index: 1020;">
 >> 18|                     <a href="/read_data?id=<%= integration.id %>" class="font-weight-bold">‹ Back</a>
    19|                     <h3 class="text-primary font-weight-bold mt-3 mb-4">Edit Integration Documents</h3>
    20|                 </div>
    21| 

integration is not defined
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:15:26)
    at update_data (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at tryHandleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:247:42)
    at ejs.renderFile [as engine] (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:422:12)
    at View.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\view.js:139:8)
    at tryRender (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:627:10)
    at app.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:574:3)
    at ServerResponse.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\response.js:920:7)
    at file:///D:/17.%20Belajar%20Programming/Latihan%20Programming/Project%20Bulk%20Upload%20FIle/routes/routes.js:1069:16
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5) {
  path: 'D:\\17. Belajar Programming\\Latihan Programming\\Project Bulk Upload FIle\\views\\update_data.ejs'
}
