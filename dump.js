Application error: ReferenceError: D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\update_data.ejs:62
    60|                         <div class="card-body px-4 pb-4 pt-0 upload-card-body">
    61|                             
 >> 62|                             <%- include('./partials/dropzone.ejs', {
    63|                                 dropzoneId: 'dropzone',
    64|                                 inputId: 'newInput'
    65|                             }) %>

D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\partials\dropzone.ejs:13
    11|     <div class="text-muted small my-2"> or click to select multiple files </div>
    12|     <span class="btn btn-outline-primary btn-sm"> Select Documents </span>
 >> 13|     <input type="file" id="<%= inputId %>" multiple accept="<%= allowedAccept %>" hidden >
    14| </div>
    15| 
    16| <div class="small text-muted mt-2">

allowedAccept is not defined
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:17:26)
    at dropzone (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at include (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:640:47)
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:36:17)
    at update_data (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at tryHandleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:247:42)
    at ejs.renderFile [as engine] (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:422:12)
    at View.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\view.js:139:8)
    at tryRender (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:627:10)
    at app.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:574:3) {
  path: 'D:\\17. Belajar Programming\\Latihan Programming\\Project Bulk Upload FIle\\views\\update_data.ejs'
}
