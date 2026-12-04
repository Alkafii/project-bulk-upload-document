Application error: ReferenceError: D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\upload.ejs:132
    130|                         <div id="fileList" class="upload-file-list"></div>
    131| 
 >> 132|                         <%- include('./partials/document_list_item.ejs') %>
    133| 
    134|                     </section>
    135| 

D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\partials\document_list_item.ejs:22
    20|                     <option value="">-- Select Document Type --</option>
    21| 
 >> 22|                     <% workflowDocumentTypes.forEach(function(document) { %>
    23|                         <option value="<%= document.id %>">
    24|                             <%= document.name %>
    25|                         </option>

workflowDocumentTypes is not defined
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:12:8)
    at document_list_item (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at include (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:640:47)
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:52:17)
    at upload (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at tryHandleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:247:42)
    at ejs.renderFile [as engine] (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:422:12)
    at View.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\view.js:139:8)
    at tryRender (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:627:10)
    at app.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:574:3) {
  path: 'D:\\17. Belajar Programming\\Latihan Programming\\Project Bulk Upload FIle\\views\\upload.ejs'
}
